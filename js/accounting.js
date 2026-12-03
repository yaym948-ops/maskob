/* Maskob — ideas board batch 3: finance and accounting.
   - Chart of accounts (دليل الحسابات) on the usual standard: assets 1xxx, liabilities 2xxx, equity 3xxx, revenue 4xxx,
     expenses 5xxx (one account per expense type group). Finance may add its own accounts.
       config/coa: {accs:[{c:code, n:name, t:'asset'|'liab'|'equity'|'rev'|'exp'}]}
   - Double-entry journal (القيود): every entry is built automatically from what the app already records — daily sales,
     delivery-app commissions and transfers, expenses (and their later payment), supplier invoices and payments, payment
     vouchers, advances, the approved payroll, branch cash custody, fixed assets and their depreciation — plus manual entries.
     Automatic entries are worked out when shown (never stored), so a correction in a page corrects its entry.
       journal/{id}: {date, no, memo, branch, lines:[{a:code, dr, cr}], by, at}
     Views: trial balance, journal, account statement, chart of accounts; Excel export, and import of manual entries.
   - Delivery-app invoices (فواتير التطبيقات): finance uploads each app's monthly invoice with its photo; it is matched with
     the app sales of the daily closings and the transfers received, and the accountant approves it. An approved invoice's
     commission replaces the estimated one in the journal.
       appInv/{id}: {app, month, sales, fee, vat, ref, note, photos, status:'pending'|'approved'|'rejected', by, at, decidedBy, decidedAt, decNote}
   - Reports (التقارير): sales by branch, day, month or year; by payment method (cash, cards, each app); by item and by
     item category (the menu categories), from the monthly item sales.
   - Every table in the office pages can be exported to Excel. */
const GL_TYPES=['asset','liab','equity','rev','exp'];
const GL_DEF=[['1101','asset'],['1102','asset'],['1103','asset'],['1104','asset'],['1105','asset'],['1106','asset'],['1107','asset'],['1201','asset'],['1202','asset'],
  ['2101','liab'],['2102','liab'],['2103','liab'],['2104','liab'],['2105','liab'],['2106','liab'],['3101','equity'],['3201','equity'],['4101','rev'],['4201','rev']];
const GL_GROUP={cogs:'5100',staff:'5200',rentals:'5300',energy:'5400',tech:'5500',gov:'5600',clean:'5700',marketing:'5800',consult:'5900',admin:'5950'};
const GL_PAY={cash:'1101',bank:'1102',cheque:'1102'};
/* the account of a payment: the bank account chosen on the form for bank and cheque, else by method */
const glPayAcc=(m,b,def)=>(m==='bank'||m==='cheque')&&b&&(typeof gpBankOk!=='function'||gpBankOk(b))?b:(GL_PAY[m]||def);
const GL_SRC=['sales','apps','appPay','exp','sup','pay','adv','payroll','custody','asset','manual'];
const glCustom=()=>(((S.coa||{}).accs)||[]).filter(x=>x&&x.c);
function glAccs(){const out=GL_DEF.map(([c,ty])=>({c,t:ty,n:t('gl_a'+c)}));
  Object.entries(GL_GROUP).forEach(([g,c])=>out.push({c,t:'exp',n:t('eg_'+g)}));
  out.push({c:'5960',t:'exp',n:t('gl_a5960')},{c:'5970',t:'exp',n:t('gl_a5970')});
  glCustom().forEach(x=>{const o=out.find(y=>y.c===x.c);if(o){o.n=x.n||o.n;o.custom=true}else out.push({c:x.c,t:GL_TYPES.includes(x.t)?x.t:'exp',n:x.n||x.c,custom:true})});
  return out.sort((a,b)=>a.c.localeCompare(b.c))}
const glName=c=>{const a=glAccs().find(x=>x.c===c);return a?a.n:c};
const glExpAcc=cat=>GL_GROUP[typeof expGroup==='function'?expGroup(cat):'admin']||'5950';
const glMonthEnd=mk=>mk+'-'+String(daysInMonth(mk)).padStart(2,'0');
const glBr=p=>(S.branches||[]).includes(p)||(S.allBranches||[]).includes(p)?p:'';
/* one balanced entry; cents lost to rounding go to the last line on the short side */
function glE(out,date,src,ref,memo,branch,lines){
  const L=lines.filter(l=>Math.abs(+l[1]||0)>0.004||Math.abs(+l[2]||0)>0.004).map(([a,dr,cr])=>({a,dr:r2p(dr),cr:r2p(cr)}));if(!L.length||!isDay(date))return;
  const d=r2p(L.reduce((s0,l)=>s0+l.dr-l.cr,0));
  if(d){const side=d>0?'cr':'dr',x=[...L].reverse().find(l=>l[side]>0)||L[L.length-1];x[side]=r2p(x[side]+Math.abs(d))}
  out.push({date,src,ref,memo,branch:branch||'',lines:L})}
/* approved invoices of one app for one month */
function aiApproved(app,mk){const L=(S.appInv||[]).filter(x=>x.app===app&&x.month===mk&&x.status==='approved');if(!L.length)return null;
  return L.reduce((o,x)=>({sales:o.sales+(+x.sales||0),fee:o.fee+(+x.fee||0),vat:o.vat+(+x.vat||0)}),{sales:0,fee:0,vat:0})}
/* ---------- the automatic entries ---------- */
function glAuto(){const out=[],cfg=finCfg(),vr=VAT_RATE/100;
  // daily sales: cash into the branch custody, cards to the bank, app sales owed by the apps; VAT apart
  (S.sales||[]).forEach(r=>{const T=+r.sales||0;if(!(T>0))return;const net=cfg.salesVat?T/(1+vr):T,vat=T-net;
    let cash=0,apps=0,card=0,rest=T;
    if(r.dsr&&typeof dsrTotals==='function'){const x=dsrTotals(r.dsr);cash=x.cashA||x.cashF||0;apps=typeof appAmt==='function'?DSR_APPS.reduce((s0,k)=>s0+appAmt(r,k),0):0;
      cash=Math.min(Math.max(cash,0),T);apps=Math.min(Math.max(apps,0),T-cash);card=T-cash-apps;rest=0}
    glE(out,r.date,'sales',r.id,t('gl_m_sales',{b:r.branch}),r.branch,[['1103',cash,0],[GL_PAY.bank,card,0],['1104',apps,0],['1107',rest,0],['4101',0,net],['2103',0,vat]])});
  // delivery-app commission per app per month: the approved invoice, else the rate in the delivery apps page
  if(typeof appStats==='function'){const months=new Set([...(S.sales||[]).map(r=>String(r.date||'').slice(0,7)),...(S.appInv||[]).filter(x=>x.status==='approved').map(x=>x.month)].filter(m=>/^\d{4}-\d{2}$/.test(m)));
    months.forEach(mk=>{const st=appStats((S.sales||[]).filter(r=>String(r.date||'').startsWith(mk)));
      DSR_APPS.forEach(k=>{const inv=aiApproved(k,mk),fee=inv?inv.fee:st[k].fee,vat=inv?Math.min(inv.vat,inv.fee):0;
        glE(out,glMonthEnd(mk),'apps',k+'_'+mk,t('gl_m_fee',{a:t('dsr_'+k),m:mk})+(inv?' · '+t('ai_inv'):''),'',[['5960',fee-vat,0],['1106',vat,0],['1104',0,fee]])})})}
  (S.appPays||[]).forEach(p=>glE(out,p.date,'appPay',p.id,t('gl_m_appPay',{a:t('dsr_'+p.app)}),'',[[glPayAcc('bank',p.bankAcc,GL_PAY.bank),+p.amount||0,0],['1104',0,+p.amount||0]]));
  // expenses and other income; one paid from a branch custody comes out of it
  const fromCustody=new Set((S.bcash||[]).filter(x=>x.expense).map(x=>x.expense));
  (S.expenses||[]).forEach(e=>{const A=+e.amount||0;if(!(A>0))return;const vat=Math.min(+e.vat||0,A),net=A-vat,pay=fromCustody.has(e.id)?'1103':(glPayAcc(e.method,e.bankAcc,'1101'));
    const memo=(typeof expLabel==='function'?expLabel(e):e.cat||'')+(e.payee?' — '+e.payee:''),br=glBr(e.place);
    if(e.kind==='income'){glE(out,e.date,'exp',e.id,memo,br,[[pay,A,0],['4201',0,net],['2103',0,vat]]);return}
    const credit=e.terms==='credit';glE(out,e.date,'exp',e.id,memo,br,[[glExpAcc(e.cat),net,0],['1106',vat,0],[credit?'2102':pay,0,A]]);
    if(credit&&e.paid)glE(out,isDay(e.paidDate)?e.paidDate:e.date,'exp',e.id,t('gl_m_paid',{x:memo}),br,[['2102',A,0],[glPayAcc(e.method,e.bankAcc,GL_PAY.bank),0,A]])});
  // supplier invoices and their payments
  (S.supInv||[]).forEach(i=>{const A=+i.amount||0;if(!(A>0))return;const vat=Math.min(+i.vat||0,A),memo=t('gl_m_sup',{s:i.supplier||'',n:i.number||''});
    glE(out,i.date,'sup',i.id,memo,'',[['5100',A-vat,0],['1106',vat,0],['2101',0,A]]);
    (i.payments||[]).forEach(p=>glE(out,p.date,'sup',i.id,t('gl_m_paid',{x:memo}),'',[['2101',+p.amount||0,0],[glPayAcc(p.method,p.bankAcc,GL_PAY.bank),0,+p.amount||0]]))});
  // payment vouchers (supplier and advance vouchers are entered from their own pages)
  (S.vouchers||[]).forEach(v=>{if(v.cat==='supplier'||v.cat==='advance')return;const A=+v.amount||0;
    glE(out,v.date,'pay',v.id,t('gl_m_vc',{n:v.no||'',p:v.payee||''}),'',[[v.cat==='salary'?'2104':'5200',A,0],[glPayAcc(v.method,v.bankAcc,'1101'),0,A]])});
  // advances given, and repaid outside the payroll
  (S.advances||[]).forEach(a=>{const A=+a.amount||0;glE(out,a.date,'adv',a.id,t('gl_m_adv',{e:a.empName||a.emp||''}),'',[['1105',A,0],['1101',0,A]]);
    (a.payments||[]).filter(p=>!p.payroll).forEach(p=>glE(out,p.date,'adv',a.id,t('gl_m_advBack',{e:a.empName||a.emp||''}),'',[['1101',+p.amount||0,0],['1105',0,+p.amount||0]]))});
  // the approved payroll of each month
  (S.payroll||[]).filter(p=>p.status==='approved'&&/^\d{4}-\d{2}$/.test(p.id)).forEach(p=>{const G={};Object.values(p.rows||{}).forEach(r=>{const k=glBr(r.branch);(G[k]||(G[k]=[])).push(r)});
    Object.entries(G).forEach(([br,R])=>{const sum=f=>R.reduce((s0,r)=>s0+(+r[f]||0),0),net=sum('net'),adv=sum('adv'),gosi=sum('gosi'),er=sum('gosiEr');
      glE(out,glMonthEnd(p.id),'payroll',p.id+(br?'_'+br:''),t('gl_m_payroll',{m:p.id})+(br?' — '+br:''),br,[['5200',net+adv+gosi,0],['2104',0,net],['1105',0,adv],['2105',0,gosi]]);
      if(er>0)glE(out,glMonthEnd(p.id),'payroll',p.id+'_er'+(br?'_'+br:''),t('gl_m_gosiEr',{m:p.id})+(br?' — '+br:''),br,[['5200',er,0],['2105',0,er]])})});
  if(typeof eosGl==='function')eosGl(out);
  // branch cash custody cleared by handing over or transferring
  (S.bcash||[]).filter(x=>x.status==='approved'&&(x.kind==='handover'||x.kind==='transfer')).forEach(x=>glE(out,x.day,'custody',x.id,t('gl_m_cust',{k:t('bc_k_'+x.kind),b:x.branch}),x.branch,[[x.kind==='handover'?'1101':GL_PAY.bank,+x.amount||0,0],['1103',0,+x.amount||0]]));
  // fixed assets and their straight-line depreciation up to this month
  const nowM=monthKey(Date.now());
  (S.assets||[]).forEach(a=>{const C=+a.cost||0;if(!(C>0)||!isDay(a.date))return;const br=glBr(a.place);glE(out,a.date,'asset',a.id,t('gl_m_asset',{n:a.name||''}),br,[['1201',C,0],[GL_PAY.bank,0,C]]);
    const life=+a.life||0;if(!(life>0))return;const n=Math.round(life*12),m0=a.date.slice(0,7);
    monthsBetween(m0,nowM).slice(0,n).forEach(mk=>glE(out,glMonthEnd(mk),'asset',a.id+'_'+mk,t('gl_m_dep',{n:a.name||''}),br,[['5970',C/n,0],['1202',0,C/n]]))});
  return out}
function glAll(){const man=(S.journal||[]).map(j=>({date:j.date,src:'manual',ref:j.id,no:j.no,memo:j.memo||'',branch:j.branch||'',lines:(j.lines||[]).map(l=>({a:l.a,dr:r2p(l.dr),cr:r2p(l.cr)}))}));
  return[...glAuto(),...man].sort((a,b)=>String(a.date).localeCompare(String(b.date))||GL_SRC.indexOf(a.src)-GL_SRC.indexOf(b.src))}
function glTB(from,to,br){const M={},acc=a=>M[a]||(M[a]={a,op:0,dr:0,cr:0});glAccs().forEach(x=>acc(x.c));
  glAll().forEach(e=>{if(e.date>to||(br&&e.branch!==br))return;e.lines.forEach(l=>{const x=acc(l.a);if(e.date<from)x.op+=l.dr-l.cr;else{x.dr+=l.dr;x.cr+=l.cr}})});
  return Object.values(M).map(x=>Object.assign(x,{op:r2p(x.op),dr:r2p(x.dr),cr:r2p(x.cr),cl:r2p(x.op+x.dr-x.cr)})).sort((a,b)=>a.a.localeCompare(b.a))}
function glStmt(a,from,to,br){let run=0;const rows=[];
  glAll().forEach(e=>{if(e.date>to||(br&&e.branch!==br))return;e.lines.filter(l=>l.a===a).forEach(l=>{run+=l.dr-l.cr;if(e.date>=from)rows.push({e,l,bal:r2p(run)})})});
  const op=r2p(run-rows.reduce((s0,x)=>s0+x.l.dr-x.l.cr,0));return{op,rows,cl:r2p(run)}}
const glPeriod=()=>{const today=dayKey(Date.now());const from=isDay(S.glFrom)?S.glFrom:today.slice(0,8)+'01',to=isDay(S.glTo)?S.glTo:today;return from<=to?[from,to]:[to,from]};
const glBal=v=>Math.abs(v)<0.005?'—':sar2(Math.abs(v))+' '+t(v>0?'gl_dr':'gl_cr');

/* ---------- views ---------- */
function glFilters(withSrc){const[from,to]=glPeriod();
  return`<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:end">
    <label><span class="hint">${t('gl_from')}</span><input class="field" type="date" id="glFrom" value="${esc(from)}" style="width:auto"></label>
    <label><span class="hint">${t('gl_to')}</span><input class="field" type="date" id="glTo" value="${esc(to)}" style="width:auto"></label>
    <label><span class="hint">${t('r_branch')}</span><select class="field" id="glBrSel" style="width:auto"><option value="">${t('f_all')}</option>${(S.allBranches||S.branches||[]).map(b=>`<option ${S.glBranch===b?'selected':''}>${esc(b)}</option>`).join('')}</select></label>
    ${withSrc?`<label><span class="hint">${t('gl_src')}</span><select class="field" id="glSrcSel" style="width:auto"><option value="">${t('f_all')}</option>${GL_SRC.map(s=>`<option value="${s}" ${S.glSrc===s?'selected':''}>${esc(t('gl_s_'+s))}</option>`).join('')}</select></label>`:''}</div>`}
function ledgerView(){const tab=S.glTab||'tb';
  const head=`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_ledger')}</h2><div class="row" style="gap:8px;flex-wrap:wrap">
    <button class="btn btn-ghost rp-btn" data-act="glXls">${t('xlsExport')}</button>
    <details class="io-menu"><summary class="btn btn-ghost rp-btn">${t('gl_import')}</summary><div class="io-pop" role="menu"><button class="io-item" data-act="glTpl">${t('gl_tpl')}</button><label class="io-item io-imp">${t('io_import')}<input type="file" class="gl-imp" accept=".xlsx,.xls,.csv"></label><button class="io-item" data-act="glTbTpl">${t('gl_tbTpl')}</button><label class="io-item io-imp">${t('gl_tbImp')}<input type="file" class="gl-tb-imp" accept=".xlsx,.xls,.csv"></label></div></details>
    <button class="btn btn-sun" data-act="glNew">+ ${t('gl_new')}</button></div></div>
    <p class="hint">${esc(t('gl_hint'))}</p>${typeof dataNote==='function'?dataNote():''}
    <div class="filters">${['tb','jr','st','coa'].map(k=>`<button class="chip" aria-pressed="${tab===k}" data-act="glTab" data-k="${k}">${esc(t('gl_t_'+k))}</button>`).join('')}</div>`;
  return head+(tab==='jr'?glJournalView():tab==='st'?glStmtView():tab==='coa'?glCoaView():glTBView())}
function glTBView(){const[from,to]=glPeriod(),R=glTB(from,to,S.glBranch||'').filter(x=>x.op||x.dr||x.cr);
  const tot=R.reduce((o,x)=>({od:o.od+Math.max(x.op,0),oc:o.oc+Math.max(-x.op,0),dr:o.dr+x.dr,cr:o.cr+x.cr,cd:o.cd+Math.max(x.cl,0),cc:o.cc+Math.max(-x.cl,0)}),{od:0,oc:0,dr:0,cr:0,cd:0,cc:0});
  const ok=Math.abs(tot.cd-tot.cc)<0.05;const n=v=>Math.abs(v)<0.005?'':sar2(v);
  return glFilters()+`<div class="stats">${kpi(t('gl_totDr'),sar2(tot.cd))}${kpi(t('gl_totCr'),sar2(tot.cc))}${kpi(t('gl_check'),ok?t('gl_balanced'):t('gl_unbalanced'),ok?'':'warn')}</div>
  <div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('gl_code')}</th><th>${t('gl_acc')}</th><th>${t('gl_opDr')}</th><th>${t('gl_opCr')}</th><th>${t('gl_pDr')}</th><th>${t('gl_pCr')}</th><th>${t('gl_clDr')}</th><th>${t('gl_clCr')}</th></tr></thead><tbody>
  ${R.map(x=>`<tr><td class="num">${esc(x.a)}</td><td><button class="link" data-act="glAccOpen" data-a="${esc(x.a)}">${esc(glName(x.a))}</button></td><td class="n">${n(Math.max(x.op,0))}</td><td class="n">${n(Math.max(-x.op,0))}</td><td class="n">${n(x.dr)}</td><td class="n">${n(x.cr)}</td><td class="n"><b>${n(Math.max(x.cl,0))}</b></td><td class="n"><b>${n(Math.max(-x.cl,0))}</b></td></tr>`).join('')||`<tr><td colspan="8" class="hint">${esc(t('gl_none'))}</td></tr>`}
  <tr class="tot"><td></td><td><b>${t('pr_total')}</b></td><td class="n">${sar2(tot.od)}</td><td class="n">${sar2(tot.oc)}</td><td class="n">${sar2(tot.dr)}</td><td class="n">${sar2(tot.cr)}</td><td class="n"><b>${sar2(tot.cd)}</b></td><td class="n"><b>${sar2(tot.cc)}</b></td></tr></tbody></table></div>`}
function glJournalView(){const[from,to]=glPeriod(),br=S.glBranch||'',src=S.glSrc||'';
  const L=glAll().filter(e=>e.date>=from&&e.date<=to&&(!br||e.branch===br)&&(!src||e.src===src)).reverse();
  return glFilters(true)+`<p class="hint">${esc(t('gl_count',{n:L.length}))}</p><div class="list">${L.slice(0,200).map(e=>{const man=e.src==='manual';
    return`<div class="box gl-e"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><span><b>${esc(dateLabel(e.date))}</b> <span class="tag">${esc(t('gl_s_'+e.src))}${man&&e.no?' #'+esc(e.no):''}</span>${e.branch?' <span class="tag">'+esc(e.branch)+'</span>':''} · ${esc(e.memo)}</span>
      ${man?`<button class="btn btn-ghost rp-btn" data-act="glEdit" data-id="${esc(e.ref)}">${t('edit')}</button>`:''}</div>
      <table class="tbl gl-lines"><tbody>${e.lines.map(l=>`<tr><td class="num">${esc(l.a)}</td><td>${esc(glName(l.a))}</td><td class="n">${l.dr?sar2(l.dr):''}</td><td class="n">${l.cr?sar2(l.cr):''}</td></tr>`).join('')}</tbody></table></div>`}).join('')||`<div class="empty">${esc(t('gl_none'))}</div>`}</div>`}
function glStmtView(){const[from,to]=glPeriod(),accs=glAccs(),a=S.glAcc||accs[0].c,St=glStmt(a,from,to,S.glBranch||'');
  return glFilters()+`<label style="display:block;margin-bottom:10px"><span class="hint">${t('gl_acc')}</span><select class="field" id="glAccSel">${accs.map(x=>`<option value="${esc(x.c)}" ${x.c===a?'selected':''}>${esc(x.c+' — '+x.n)}</option>`).join('')}</select></label>
  <div class="stats">${kpi(t('gl_op'),glBal(St.op))}${kpi(t('gl_cl'),glBal(St.cl))}</div>
  <div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('sl_day')}</th><th>${t('gl_src')}</th><th>${t('ss_desc')}</th><th>${t('r_branch')}</th><th>${t('gl_dr')}</th><th>${t('gl_cr')}</th><th>${t('ss_bal')}</th></tr></thead><tbody>
  <tr><td></td><td></td><td><b>${t('gl_op')}</b></td><td></td><td></td><td></td><td class="n">${esc(glBal(St.op))}</td></tr>
  ${St.rows.map(x=>`<tr><td>${esc(x.e.date)}</td><td>${esc(t('gl_s_'+x.e.src))}</td><td>${esc(x.e.memo)}</td><td>${esc(x.e.branch||'')}</td><td class="n">${x.l.dr?sar2(x.l.dr):''}</td><td class="n">${x.l.cr?sar2(x.l.cr):''}</td><td class="n">${esc(glBal(x.bal))}</td></tr>`).join('')}</tbody></table></div>`}
function glCoaView(){const A=glAccs();
  return`<div class="row" style="justify-content:flex-end;margin-bottom:8px"><button class="btn btn-navy rp-btn" data-act="coaNew">+ ${t('gl_accNew')}</button></div>
  ${GL_TYPES.map(ty=>`<div class="rp-sec"><h3>${esc(t('gl_ty_'+ty))}</h3><div class="scroll"><table class="tbl fn-tbl"><tbody>${A.filter(x=>x.t===ty).map(x=>`<tr><td class="num" style="width:80px">${esc(x.c)}</td><td>${esc(x.n)}${x.custom?' <span class="tag">'+esc(t('gl_custom'))+'</span>':''}</td><td style="width:90px">${x.custom?`<button class="btn btn-ghost rp-btn" data-act="coaEdit" data-c="${esc(x.c)}">${t('edit')}</button>`:''}</td></tr>`).join('')}</tbody></table></div></div>`).join('')}`}
function glSheet(){
  if(S.coaOpen){const d=S.hrDraft||{},isNew=S.coaOpen==='new';
    const body=`<div class="sl-grid hr-grid">${hrIn('c',t('gl_code'),'text','dir="ltr" '+(isNew?'':'disabled'))}${hrIn('n',t('gl_acc'))}${hrSel('t',t('gl_type'),GL_TYPES.map(x=>[x,t('gl_ty_'+x)]))}</div><p class="hint">${esc(t('gl_accHint'))}</p>`;
    return hrSheetWrap(t(isNew?'gl_accNew':'gl_accEdit'),body,`${!isNew?`<button class="btn btn-bad" data-act="coaDel">${S.confirm==='coaDel'?t('gl_sure'):t('del')}</button>`:''}<span class="spacer"></span><button class="btn btn-sun" data-act="coaSave" ${S.busy?'disabled':''}>${t('waSave')}</button>`)}
  const d=S.glDraft;if(!d)return'';const accs=glAccs(),isNew=S.glOpen==='new',tot=glDraftTot(d);
  const body=`<div class="sl-grid hr-grid">${hrIn('date',t('sl_day'),'date')}${hrSel('branch',t('r_branch'),[['',t('gl_noBranch')],...(S.allBranches||S.branches||[]).map(b=>[b,b])])}</div>
    <label style="display:block;margin-top:8px"><span class="hint">${t('ss_desc')}</span><input class="field" id="hr-memo" data-in="hrF" data-f="memo" dir="auto" value="${esc(d.memo||'')}"></label>
    <div class="scroll" style="margin-top:10px"><table class="tbl"><thead><tr><th>${t('gl_acc')}</th><th>${t('gl_dr')}</th><th>${t('gl_cr')}</th><th></th></tr></thead><tbody>
    ${d.lines.map((l,i)=>`<tr><td><select class="field" id="glA${i}" data-in="glL" data-i="${i}" data-f="a"><option value="">—</option>${accs.map(x=>`<option value="${esc(x.c)}" ${x.c===l.a?'selected':''}>${esc(x.c+' — '+x.n)}</option>`).join('')}</select></td>
      <td><input class="field num" id="glD${i}" data-in="glL" data-i="${i}" data-f="dr" inputmode="decimal" dir="ltr" value="${esc(l.dr??'')}" style="width:110px"></td><td><input class="field num" id="glC${i}" data-in="glL" data-i="${i}" data-f="cr" inputmode="decimal" dir="ltr" value="${esc(l.cr??'')}" style="width:110px"></td>
      <td>${d.lines.length>2?`<button class="btn btn-ghost rp-btn" data-act="glLineDel" data-i="${i}" aria-label="${esc(t('del'))}">✕</button>`:''}</td></tr>`).join('')}
    <tr class="tot"><td><button class="btn btn-ghost rp-btn" data-act="glLineAdd">+ ${t('gl_line')}</button></td><td class="n" id="glTotD">${sar2(tot.dr)}</td><td class="n" id="glTotC">${sar2(tot.cr)}</td><td></td></tr></tbody></table></div>
    <p class="hint" id="glTotMsg">${esc(Math.abs(tot.dr-tot.cr)<0.005&&tot.dr>0?t('gl_balanced'):t('gl_needBal'))}</p>`;
  return hrSheetWrap(t(isNew?'gl_new':'gl_editT'),body,`${!isNew?`<button class="btn btn-bad" data-act="glDel">${S.confirm==='glDel'?t('gl_sure'):t('del')}</button>`:''}<span class="spacer"></span><button class="btn btn-sun" data-act="glSave" ${S.busy?'disabled':''}>${t('waSave')}</button>`)}
const glDraftTot=d=>(d.lines||[]).reduce((o,l)=>({dr:r2p(o.dr+num(l.dr)),cr:r2p(o.cr+num(l.cr))}),{dr:0,cr:0});

/* ---------- delivery-app invoices ---------- */
function appInvView(){const mk=S.aiMonth||monthKey(Date.now()),rows=(S.sales||[]).filter(r=>String(r.date||'').startsWith(mk)),st=typeof appStats==='function'?appStats(rows):{};
  const inv=(S.appInv||[]).filter(x=>x.month===mk).sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  const paid=k=>r2p((S.appPays||[]).filter(p=>p.app===k&&(p.from||String(p.date||'').slice(0,7))<=mk&&mk<=(p.to||p.from||String(p.date||'').slice(0,7))).reduce((s0,p)=>s0+(+p.amount||0),0));
  const d=v=>Math.abs(v)<0.5?`<span class="pill ms-done">${t('mc_match')}</span>`:`<b class="num mis">${esc(sar2(v))}</b>`;
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_appInv')}</h2><div class="row" style="gap:8px">${typeof ioBtns==='function'?ioBtns('appInv'):''}<input class="field" type="month" id="aiMonth" value="${esc(mk)}" style="width:auto"><button class="btn btn-sun" data-act="aiNew">+ ${t('ai_new')}</button></div></div>
  <p class="hint">${esc(t('ai_hint'))}</p>
  <div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('ap_app')}</th><th>${t('ai_sysSales')}</th><th>${t('ai_invSales')}</th><th>${t('ai_diff')}</th><th>${t('ai_sysFee')}</th><th>${t('ai_invFee')}</th><th>${t('ai_diff')}</th><th>${t('ai_paid')}</th><th>${t('ai_st')}</th></tr></thead><tbody>
  ${DSR_APPS.map(k=>{const s=st[k]||{sales:0,fee:0},L=inv.filter(x=>x.app===k&&x.status!=='rejected');if(!s.sales&&!L.length)return'';
    const is=r2p(L.reduce((a,x)=>a+(+x.sales||0),0)),fe=r2p(L.reduce((a,x)=>a+(+x.fee||0),0)),ap=L.length&&L.every(x=>x.status==='approved');
    return`<tr><td><b>${esc(t('dsr_'+k))}</b></td><td class="n">${sar2(s.sales)}</td><td class="n">${L.length?sar2(is):'—'}</td><td>${L.length?d(is-s.sales):''}</td><td class="n">${sar2(s.fee)}</td><td class="n">${L.length?sar2(fe):'—'}</td><td>${L.length?d(fe-s.fee):''}</td><td class="n">${sar2(paid(k))}</td>
      <td>${!L.length?`<span class="hint">${t('ai_missing')}</span>`:`<span class="pill ${ap?'ms-done':'ms-progress'}">${t(ap?'ai_s_approved':'ai_s_pending')}</span>`}</td></tr>`}).join('')||`<tr><td colspan="9" class="hint">${esc(t('gl_none'))}</td></tr>`}</tbody></table></div>
  <div class="list" style="margin-top:12px">${inv.map(x=>`<button class="oc" data-act="aiOpen" data-id="${esc(x.id)}"><span style="flex:1;min-width:0"><span class="t">${esc(t('dsr_'+x.app))} · ${esc(x.month)}${x.ref?' · '+esc(x.ref):''}</span><span class="s">${esc(t('ap_sales'))}: ${esc(sar2(x.sales))} · ${esc(t('ap_fee'))}: ${esc(sar2(x.fee))}${x.by?' · '+esc(x.by):''}</span></span>
    <span class="side"><span class="pill ${x.status==='approved'?'ms-done':x.status==='rejected'?'li-expired':'ms-progress'}">${esc(t('ai_s_'+x.status))}</span></span></button>`).join('')}</div>`}
function aiSheet(){const isNew=S.aiOpen==='new',x=isNew?null:(S.appInv||[]).find(y=>y.id===S.aiOpen);if(!isNew&&!x)return'';
  if(isNew){const body=`<div class="sl-grid hr-grid">${hrSel('app',t('ap_app'),DSR_APPS.map(k=>[k,t('dsr_'+k)]))}${hrIn('month',t('ai_month'),'month')}${hrIn('sales',t('ai_invSales'),'number')}${hrIn('fee',t('ai_invFee'),'number')}${hrIn('vat',t('ai_vat'),'number')}${hrIn('ref',t('ai_ref'),'text','dir="ltr"')}</div>
      <label style="display:block;margin-top:8px"><span class="hint">${t('pm_note')}</span><input class="field" id="hr-note" data-in="hrF" data-f="note" dir="auto" value="${esc((S.hrDraft||{}).note||'')}"></label>
      ${typeof phBlock==='function'?phBlock('appInv',null,{title:'ai_photo',required:'ai_photoNeed'}):''}`;
    return hrSheetWrap(t('ai_new'),body,`<span class="spacer"></span><button class="btn btn-sun" data-act="aiSave" ${S.busy?'disabled':''}>${t('waSave')}</button>`)}
  const pend=x.status==='pending';
  const body=`<div class="box"><div><b>${esc(t('dsr_'+x.app))}</b> · ${esc(x.month)}${x.ref?' · <span dir="ltr">'+esc(x.ref)+'</span>':''}</div>
    <div class="hint">${esc(t('ap_sales'))}: <b class="num">${esc(sar2(x.sales))}</b> · ${esc(t('ap_fee'))}: <b class="num">${esc(sar2(x.fee))}</b> · ${esc(t('ai_vat'))}: ${esc(sar2(x.vat))}${x.note?' · '+esc(x.note):''}</div>
    <div class="hint">${esc(x.by||'')} · ${esc(when(x.at))}${x.decidedAt?' · '+esc(t('bc_decided',{b:x.decidedBy||'',d:when(x.decidedAt)})):''}${x.decNote?' · '+esc(x.decNote):''}</div></div>
    ${typeof phBlock==='function'&&x.photos?phBlock('appInv',x.id,{readOnly:true,title:'ai_photo'}):''}
    ${pend?`<input class="field" id="aiDec" data-in="aiDec" dir="auto" placeholder="${esc(t('bc_decNote'))}" value="${esc(S.aiDec||'')}" style="margin-top:8px">`:''}`;
  return hrSheetWrap(t('tab_appInv'),body,pend?`<button class="btn btn-bad" data-act="aiDecide" data-k="rejected">${t('xf_reject')}</button><span class="spacer"></span><button class="btn btn-sun" data-act="aiDecide" data-k="approved" ${S.busy?'disabled':''}>${t('lv_approve')}</button>`:'')}

/* ---------- reports ---------- */
const RP_BY=['branch','day','month','year','pay','item','icat'];
function rpPeriod(){const today=dayKey(Date.now());const from=isDay(S.rpFrom)?S.rpFrom:today.slice(0,8)+'01',to=isDay(S.rpTo)?S.rpTo:today;return from<=to?[from,to]:[to,from]}
function rpProd(r){const P=S.products||[];let p=r.pid?P.find(x=>x.id===r.pid):null;if(!p&&typeof meMatch==='function'){const id=meMatch(r.name);p=id?P.find(x=>x.id===id):null}return p||null}
function rpCalc(){const by=S.rpBy||'branch',[from,to]=rpPeriod(),br=S.rpBranch||'',cfg=finCfg();
  const M={},add=(k,label,o)=>{const x=M[k]||(M[k]={k,label,sales:0,inv:0,qty:0,cat:''});for(const f in o)if(typeof o[f]==='number')x[f]+=o[f];else x[f]=o[f]};
  if(by==='item'||by==='icat'){const m0=from.slice(0,7),m1=to.slice(0,7);
    (S.psales||[]).filter(d=>d.month>=m0&&d.month<=m1&&(!br||d.branch===br)).forEach(d=>(d.rows||[]).forEach(r=>{const p=rpProd(r),cat=(p&&p.cat)||'';
      if(by==='item')add(p?'p:'+p.id:'n:'+r.name,p?p.name:r.name,{sales:+r.sales||0,qty:+r.qty||0,cat:cat||t('rp_noCat')});else add('c:'+cat,cat||t('rp_noCat'),{sales:+r.sales||0,qty:+r.qty||0})}));}
  else{const R=(S.sales||[]).filter(r=>r.date>=from&&r.date<=to&&(!br||r.branch===br));
    if(by==='pay')R.forEach(r=>{const T=+r.sales||0;if(!(T>0))return;if(!r.dsr){add('none',t('rp_noSplit'),{sales:T,cat:t('rp_k_other')});return}
      const D=r.dsr,v=k=>{const a=(D.a||{})[k],f=(D.f||{})[k];return dsrNum(a!=null&&a!==''?a:f)};
      [['cash',['cash_am','cash_pm']],['mada',['mada_am','mada_pm']],['apple',['apple_am','apple_pm']]].forEach(([k,keys])=>{const s0=keys.reduce((s1,x)=>s1+v(x),0);if(s0)add(k,t('dsr_'+k),{sales:s0,cat:t(k==='cash'?'rp_k_cash':'rp_k_card')})});
      DSR_APPS.forEach(k=>{const s0=v(k);if(s0)add('app:'+k,t('dsr_'+k),{sales:s0,cat:t('rp_k_app')})})});
    else R.forEach(r=>{const k=by==='day'?r.date:by==='month'?String(r.date).slice(0,7):by==='year'?String(r.date).slice(0,4):r.branch;add(k,by==='day'?dateLabel(r.date):k,{sales:+r.sales||0,inv:+r.invoices||0})})}
  const L=Object.values(M),tot=L.reduce((s0,x)=>s0+x.sales,0);
  L.forEach(x=>{x.sales=r2p(x.sales);x.net=r2p(cfg.salesVat?x.sales/(1+VAT_RATE/100):x.sales);x.share=tot?Math.round(x.sales/tot*1000)/10:0;x.avg=x.inv?r2p(x.sales/x.inv):0});
  L.sort(['day','month','year'].includes(by)?(a,b)=>a.k.localeCompare(b.k):(a,b)=>b.sales-a.sales);return{by,L,tot:r2p(tot)}}
function reportsView(){const[from,to]=rpPeriod(),R=rpCalc(),by=R.by,it=by==='item'||by==='icat',pay=by==='pay';
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_reports')}</h2><button class="btn btn-ghost rp-btn" data-act="rpXls">${t('xlsExport')}</button></div>
  ${typeof dataNote==='function'?dataNote():''}
  <div class="filters">${RP_BY.map(k=>`<button class="chip" aria-pressed="${by===k}" data-act="rpBy" data-k="${k}">${esc(t('rp_by_'+k))}</button>`).join('')}</div>
  <div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0;align-items:end"><label><span class="hint">${t('gl_from')}</span><input class="field" type="date" id="rpFrom" value="${esc(from)}" style="width:auto"></label>
    <label><span class="hint">${t('gl_to')}</span><input class="field" type="date" id="rpTo" value="${esc(to)}" style="width:auto"></label>
    <label><span class="hint">${t('r_branch')}</span><select class="field" id="rpBrSel" style="width:auto"><option value="">${t('f_all')}</option>${(S.branches||[]).map(b=>`<option ${S.rpBranch===b?'selected':''}>${esc(b)}</option>`).join('')}</select></label></div>
  ${it?`<p class="hint">${esc(t('rp_itemHint'))}</p>`:''}
  <div class="stats">${kpi(t('rp_total'),sar2(R.tot)+' '+t('sar'))}${kpi(t('rp_rows'),R.L.length)}</div>
  <div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${esc(t('rp_by_'+by))}</th>${by==='item'||pay?`<th>${t('rp_cat')}</th>`:''}${it?`<th>${t('rp_qty')}</th>`:''}<th>${t('rp_sales')}</th><th>${t('rp_net')}</th>${!it&&!pay?`<th>${t('sl_inv')}</th><th>${t('rp_avg')}</th>`:''}<th>%</th></tr></thead><tbody>
  ${R.L.map(x=>`<tr><td><b>${esc(x.label)}</b></td>${by==='item'||pay?`<td>${esc(x.cat||'')}</td>`:''}${it?`<td class="n">${sar2(x.qty)}</td>`:''}<td class="n">${sar2(x.sales)}</td><td class="n">${sar2(x.net)}</td>${!it&&!pay?`<td class="n">${x.inv||''}</td><td class="n">${x.avg?sar2(x.avg):''}</td>`:''}<td class="n">${x.share}%</td></tr>`).join('')||`<tr><td colspan="7" class="hint">${esc(t('gl_none'))}</td></tr>`}</tbody></table></div>`}

/* ---------- any table to Excel ---------- */
const TBX_ROLES=['finance','manager','hr','warehouse','admin','dash','branch','marketing','purchasing','central'];
function tblCell(c){const s=String(c.textContent||'').replace(/\s+/g,' ').trim();const a=s.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٬\s]/g,'').replace('−','-');return /^-?\d+(\.\d+)?%?$/.test(a)&&!/%$/.test(a)&&a.length<16?+a:s}
{const _r=render;render=function(){_r.apply(this,arguments);try{if(!S.role||!TBX_ROLES.includes(S.role))return;const m=document.getElementById('main');if(!m)return;
  if(m.querySelector('[data-act="kpXls"]'))return;   // the indicators page has its own Excel export: no second button
  m.querySelectorAll('table.tbl').forEach((tb,i)=>{if(tb.closest('.gl-e')||tb.dataset.tbx||tb.rows.length<2||tb.querySelector('input,select,textarea'))return;tb.dataset.tbx='1';const host=tb.closest('.scroll')||tb;
    const b=document.createElement('div');b.className='tbx-bar';b.innerHTML=`<button class="btn btn-ghost rp-btn tbx-btn" data-act="tblXls" data-i="${i}">⬇ ${esc(t('tbx_xls'))}</button>`;host.parentNode.insertBefore(b,host)})}catch(e){}}}

/* ---------- actions ---------- */
const glNewDraft=()=>({date:dayKey(Date.now()),memo:'',branch:'',lines:[{a:'',dr:'',cr:''},{a:'',dr:'',cr:''}]});
async function glPutCoa(accs){if(S.fb)await db.doc('config/coa').set({accs,updatedAt:nowIso()});else{MEMSET('coa',{accs});glLoadDemo()}}
Object.assign(A,{
  glTab(el){S.glTab=el.dataset.k;render()},
  glAccOpen(el){S.glTab='st';S.glAcc=el.dataset.a;render()},
  glNew(){S.glOpen='new';S.glDraft=glNewDraft();S.hrDraft=S.glDraft;S.confirm=null;render()},
  glEdit(el){const j=(S.journal||[]).find(x=>x.id===el.dataset.id);if(!j)return;S.glOpen=j.id;S.glDraft={date:j.date,memo:j.memo||'',branch:j.branch||'',no:j.no,lines:(j.lines||[]).map(l=>({a:l.a,dr:l.dr||'',cr:l.cr||''}))};S.hrDraft=S.glDraft;S.confirm=null;render()},
  glLineAdd(){if(S.glDraft){S.glDraft.lines.push({a:'',dr:'',cr:''});render()}},
  glLineDel(el){if(S.glDraft&&S.glDraft.lines.length>2){S.glDraft.lines.splice(+el.dataset.i,1);render()}},
  glSave(){const d=S.glDraft;if(!d)return;const lines=d.lines.map(l=>({a:l.a,dr:r2p(num(l.dr)),cr:r2p(num(l.cr))})).filter(l=>l.a&&(l.dr||l.cr));
    if(!isDay(d.date)){toast(t('gl_needDate'));return}if(lines.length<2||lines.some(l=>l.dr&&l.cr)){toast(t('gl_needLines'));return}
    const T=glDraftTot({lines});if(!(T.dr>0)||Math.abs(T.dr-T.cr)>=0.005){toast(t('gl_needBal'));return}
    const isNew=S.glOpen==='new',id=isNew?hrId('J'):S.glOpen,no=isNew?(Math.max(0,...(S.journal||[]).map(j=>+j.no||0))+1):d.no;
    guard(async()=>{await X.put('journal',id,{date:d.date,no,memo:String(d.memo||'').trim(),branch:d.branch||'',lines,by:S.userName||roleL(S.realRole||S.role),at:nowIso()});S.glOpen=null;S.glDraft=null;S.hrDraft=null},()=>t('st_saved'))},
  glDel(){if(S.confirm!=='glDel'){S.confirm='glDel';render();return}const id=S.glOpen;guard(async()=>{await X.del('journal',id);S.glOpen=null;S.glDraft=null;S.confirm=null},()=>t('st_saved'))},
  glXls(){const[from,to]=glPeriod(),br=S.glBranch||'',R=glTB(from,to,br).filter(x=>x.op||x.dr||x.cr);
    const J=glAll().filter(e=>e.date>=from&&e.date<=to&&(!br||e.branch===br));
    saveXlsx('maskob-ledger-'+from+'_'+to+'.xlsx',[{name:t('gl_t_tb'),headers:[t('gl_code'),t('gl_acc'),t('gl_opDr'),t('gl_opCr'),t('gl_pDr'),t('gl_pCr'),t('gl_clDr'),t('gl_clCr')],
      rows:R.map(x=>[x.a,glName(x.a),Math.max(x.op,0),Math.max(-x.op,0),x.dr,x.cr,Math.max(x.cl,0),Math.max(-x.cl,0)])},
      {name:t('gl_t_jr'),headers:GL_IMP_H.map(k=>t(k)).concat([t('gl_src')]),rows:J.flatMap((e,i)=>e.lines.map(l=>[e.date,e.src==='manual'?'M'+(e.no||i):'A'+(i+1),l.a,glName(l.a),l.dr||'',l.cr||'',e.memo,e.branch,t('gl_s_'+e.src)]))},
      {name:t('gl_t_coa'),headers:[t('gl_code'),t('gl_acc'),t('gl_type')],rows:glAccs().map(x=>[x.c,x.n,t('gl_ty_'+x.t)])}])},
  glTpl(){saveXlsx('maskob-journal-template.xlsx',[{name:t('gl_t_jr'),headers:GL_IMP_H.map(k=>t(k)),rows:[[dayKey(Date.now()),'1','1101',glName('1101'),1000,'',t('gl_tplMemo'),''],[dayKey(Date.now()),'1','3101',glName('3101'),'',1000,t('gl_tplMemo'),'']]}])},
  coaNew(){S.coaOpen='new';S.hrDraft={c:'',n:'',t:'exp'};S.confirm=null;render()},
  coaEdit(el){const x=glAccs().find(y=>y.c===el.dataset.c);if(!x)return;S.coaOpen=x.c;S.hrDraft={c:x.c,n:x.n,t:x.t};S.confirm=null;render()},
  coaSave(){const d=S.hrDraft||{},c=String(d.c||'').trim(),n=String(d.n||'').trim();if(!/^\d{3,8}$/.test(c)){toast(t('gl_badCode'));return}if(!n){toast(t('gl_needName'));return}
    if(S.coaOpen==='new'&&glAccs().some(x=>x.c===c)){toast(t('gl_dupCode'));return}
    const accs=glCustom().filter(x=>x.c!==c).concat([{c,n,t:GL_TYPES.includes(d.t)?d.t:'exp'}]);guard(async()=>{await glPutCoa(accs);S.coaOpen=null;S.hrDraft=null},()=>t('st_saved'))},
  coaDel(){if(S.confirm!=='coaDel'){S.confirm='coaDel';render();return}const c=S.coaOpen;
    if(glAll().some(e=>e.lines.some(l=>l.a===c))&&!GL_DEF.some(x=>x[0]===c)&&!Object.values(GL_GROUP).includes(c)){toast(t('gl_inUse'));S.confirm=null;render();return}
    guard(async()=>{await glPutCoa(glCustom().filter(x=>x.c!==c));S.coaOpen=null;S.hrDraft=null;S.confirm=null},()=>t('st_saved'))},
  aiNew(){S.aiOpen='new';S.hrDraft={app:DSR_APPS[0],month:S.aiMonth||monthKey(Date.now()),sales:'',fee:'',vat:'',ref:'',note:''};render()},
  aiOpen(el){S.aiOpen=el.dataset.id;S.aiDec='';render()},
  aiSave(){const d=S.hrDraft||{},sales=r2p(num(d.sales)),fee=r2p(num(d.fee)),vat=r2p(num(d.vat));
    if(!/^\d{4}-\d{2}$/.test(d.month||'')){toast(t('ai_needMonth'));return}if(!(sales>0)&&!(fee>0)){toast(t('vh_needAmount'));return}
    const ph=typeof phCount==='function'?phCount('appInv',null):null;if(ph!=null&&!(ph>0)){toast(t('ai_photoNeed'));return}
    const id=hrId('AI'),data={app:DSR_APPS.includes(d.app)?d.app:'other',month:d.month,sales,fee,vat,ref:String(d.ref||'').trim(),note:String(d.note||'').trim(),status:'pending',by:S.userName||roleL(S.realRole||S.role),at:nowIso()};if(ph!=null)data.photos=ph;
    guard(async()=>{await X.put('appInv',id,data);if(typeof phCommit==='function')await phCommit('appInv',null,id,'');S.aiOpen=null;S.hrDraft=null;S.aiMonth=d.month},()=>t('st_saved'))},
  aiDecide(el){const x=(S.appInv||[]).find(y=>y.id===S.aiOpen);if(!x)return;const st=el.dataset.k,by=S.userName||roleL(S.realRole||S.role);
    guard(async()=>{await X.upd('appInv',x.id,{status:st,decidedAt:nowIso(),decidedBy:by,decNote:String(S.aiDec||'').trim()});
      if(st==='approved')try{const P=typeof PH_STORE!=='undefined'?await PH_STORE.list('appInv',x.id):[];for(const p of P)await ARC.add({dept:'fin',sec:'invoices',title:t('ai_arcTitle',{a:t('dsr_'+x.app),m:x.month}),ref:x.ref||'',branch:'',expiry:'',note:sar2(x.fee)+' '+t('sar'),name:'invoice.jpg',type:'image/jpeg',size:p.data.length,by},p.data)}catch(e){}
      S.aiOpen=null},()=>t(st==='approved'?'fm_approved':'lr_rejected'))},
  rpBy(el){S.rpBy=el.dataset.k;render()},
  rpXls(){const R=rpCalc(),by=R.by,it=by==='item'||by==='icat',pay=by==='pay',[from,to]=rpPeriod();
    saveXlsx('maskob-report-'+by+'-'+from+'_'+to+'.xlsx',[{name:t('rp_by_'+by),headers:[t('rp_by_'+by),...(by==='item'||pay?[t('rp_cat')]:[]),...(it?[t('rp_qty')]:[]),t('rp_sales'),t('rp_net'),...(!it&&!pay?[t('sl_inv'),t('rp_avg')]:[]),'%'],
      rows:R.L.map(x=>[x.label,...(by==='item'||pay?[x.cat||'']:[]),...(it?[x.qty]:[]),x.sales,x.net,...(!it&&!pay?[x.inv,x.avg]:[]),x.share])}])},
  tblXls(el){const tb=document.querySelectorAll('#main table.tbl')[+el.dataset.i];if(!tb)return;const R=[...tb.rows].map(tr=>[...tr.cells].map(tblCell));if(R.length<2)return;
    const nm=String(t('tab_'+S.tab)||S.tab).replace(/[\\/?*[\]:]/g,' ').slice(0,28);saveXlsx('maskob-'+S.tab+'-'+dayKey(Date.now())+'.xlsx',[{name:nm,headers:R[0].map(String),rows:R.slice(1)}])}
});
const GL_IMP_H=['sl_day','gl_no','gl_code','gl_acc','gl_dr','gl_cr','ss_desc','r_branch'];
/* manual entries from Excel: the template's columns; rows with the same entry number make one entry */
async function glImport(file){await ensureXlsx();const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});const aoa=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:''});
  const codes=new Set(glAccs().map(x=>x.c)),G={},bad=[];
  aoa.slice(1).forEach((r,i)=>{if(!r.some(v=>String(v).trim()))return;let d=r[0];if(typeof d==='number'){d=new Date(Math.round((d-25569)*864e5)).toISOString().slice(0,10)}d=typeof ioDate==='function'?(ioDate(d)||String(d).trim()):String(d).trim();
    const no=String(r[1]).trim()||'_'+i,a=String(r[2]).trim(),dr=r2p(num(r[4])),cr=r2p(num(r[5]));
    if(!isDay(d)||!codes.has(a)||(!dr&&!cr)){bad.push(i+2);return}(G[no]||(G[no]={date:d,memo:String(r[6]||'').trim(),branch:String(r[7]||'').trim(),lines:[]})).lines.push({a,dr,cr})});
  const E=Object.values(G).filter(e=>{const T=glDraftTot(e);const ok=e.lines.length>=2&&T.dr>0&&Math.abs(T.dr-T.cr)<0.005;if(!ok)bad.push(e.memo||'?');return ok});
  if(!E.length){toast(t('gl_impNone'));return}
  let no=Math.max(0,...(S.journal||[]).map(j=>+j.no||0));
  await guard(async()=>{for(const e of E){no++;await X.put('journal',hrId('J'),{date:e.date,no,memo:e.memo,branch:(S.allBranches||S.branches||[]).includes(e.branch)?e.branch:'',lines:e.lines,by:S.userName||roleL(S.realRole||S.role),at:nowIso()})}},
    ()=>t('gl_impDone',{n:E.length})+(bad.length?' · '+t('gl_impBad',{r:bad.slice(0,6).join(', ')}):''))}
document.addEventListener('change',ev=>{const el=ev.target;if(!el)return;
  if(el.id==='glFrom'||el.id==='glTo'){if(isDay(el.value)){S[el.id]=el.value;render()}return}
  if(el.id==='glBrSel'){S.glBranch=el.value;render();return}if(el.id==='glSrcSel'){S.glSrc=el.value;render();return}if(el.id==='glAccSel'){S.glAcc=el.value;render();return}
  if(el.id==='aiMonth'&&/^\d{4}-\d{2}$/.test(el.value)){S.aiMonth=el.value;render();return}
  if(el.id==='rpFrom'||el.id==='rpTo'){if(isDay(el.value)){S[el.id]=el.value;render()}return}if(el.id==='rpBrSel'){S.rpBranch=el.value;render();return}
  if(el.classList&&el.classList.contains('gl-tb-imp')&&el.files&&el.files[0]){const f=el.files[0];el.value='';glTbImport(f).catch(()=>toast(t('saveFail')));return}
  if(el.classList&&el.classList.contains('gl-imp')&&el.files&&el.files[0]){const f=el.files[0];el.value='';glImport(f).catch(()=>toast(t('saveFail')))}});
function glLineIn(ev){const el=ev.target;if(!el||!el.dataset)return;
  if(el.dataset.in==='aiDec'){S.aiDec=el.value;return}
  if(el.dataset.in!=='glL'||!S.glDraft)return;const l=S.glDraft.lines[+el.dataset.i];if(!l)return;l[el.dataset.f]=el.value;
  const T=glDraftTot(S.glDraft),a=document.getElementById('glTotD'),b=document.getElementById('glTotC'),m=document.getElementById('glTotMsg');
  if(a)a.textContent=sar2(T.dr);if(b)b.textContent=sar2(T.cr);if(m)m.textContent=Math.abs(T.dr-T.cr)<0.005&&T.dr>0?t('gl_balanced'):t('gl_needBal')}
document.addEventListener('input',glLineIn);document.addEventListener('change',glLineIn);

/* ---------- data ---------- */
function glLoadDemo(){const fin=S.role==='finance';const c=MEM('coa');S.coa=fin&&c&&!Array.isArray(c)?c:{};S.journal=fin?MEM('journal'):[];S.appInv=fin?MEM('appInv'):[]}
function glStart(u,onErr){if(S.role!=='finance')return;
  u.push(db.doc('config/coa').onSnapshot(s=>{S.coa=s.exists?s.data():{};render()},onErr));
  u.push(db.collection('journal').onSnapshot(s=>{S.journal=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  u.push(db.collection('appInv').onSnapshot(s=>{S.appInv=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr))}

EXT.tabs.push({k:'ledger',l:'tab_ledger',roles:['finance'],view:ledgerView},
  {k:'reports',l:'tab_reports',roles:['finance','manager'],view:reportsView});
EXT.sheets.push(()=>S.glOpen||S.coaOpen?glSheet():'',()=>S.aiOpen?aiSheet():'');
EXT.close.push(()=>{S.glOpen=null;S.glDraft=null;S.coaOpen=null;S.aiOpen=null});

/* ---------- imports: opening trial balance, delivery-app transfers and invoices ---------- */
/* an opening trial balance (account code, name, debit, credit) becomes one manual entry on the first day of the period;
   an unknown code with a name becomes a new account of the type its first digit gives */
async function glTbImport(file){await ensureXlsx();const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});const aoa=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:''});
  const known=new Set(glAccs().map(x=>x.c)),add=[],lines=[],bad=[];const TY={'1':'asset','2':'liab','3':'equity','4':'rev','5':'exp'};
  aoa.forEach((r,i)=>{const c=String(r[0]).trim().replace(/\.0$/,''),dr=r2p(num(r[2])),cr=r2p(num(r[3]));if(!/^\d{3,8}$/.test(c))return;if(!dr&&!cr)return;
    if(!known.has(c)){const n=String(r[1]||'').trim();if(!n||!TY[c[0]]){bad.push(i+1);return}add.push({c,n,t:TY[c[0]]});known.add(c)}
    const net=r2p(dr-cr);lines.push(net>0?{a:c,dr:net,cr:0}:{a:c,dr:0,cr:-net})});
  const T=glDraftTot({lines});if(lines.length<2||!(T.dr>0)){toast(t('gl_impNone'));return}
  if(Math.abs(T.dr-T.cr)>=0.05){toast(t('gl_tbUnbal',{d:sar2(T.dr),c:sar2(T.cr)}));return}
  const date=glPeriod()[0],no=Math.max(0,...(S.journal||[]).map(j=>+j.no||0))+1;
  await guard(async()=>{if(add.length)await glPutCoa(glCustom().concat(add));
    await X.put('journal',hrId('J'),{date,no,memo:t('gl_openMemo'),branch:'',lines,by:S.userName||roleL(S.realRole||S.role),at:nowIso()})},
    ()=>t('gl_tbDone',{n:lines.length,d:date})+(add.length?' · '+t('gl_tbNew',{n:add.length}):'')+(bad.length?' · '+t('gl_impBad',{r:bad.slice(0,6).join(', ')}):''))}
A.glTbTpl=function(){saveXlsx('maskob-opening-balance.xlsx',[{name:t('gl_t_tb'),headers:[t('gl_code'),t('gl_acc'),t('gl_dr'),t('gl_cr')],rows:glAccs().filter(x=>x.t!=='rev'&&x.t!=='exp').map(x=>[x.c,x.n,'',''])}])};
const AP_MAP=()=>Object.fromEntries(DSR_APPS.map(k=>[k,'dsr_'+k]));
IO.appPays={name:()=>t('ap_pays'),col:'appPays',idp:'AP',list:()=>S.appPays||[],
  cols:[['app','ap_app',AP_MAP(),1],['date','ap_date','date',1],['amount','ap_amount','num',1],['from','ap_from','month'],['to','ap_to','month'],['ref','ex_ref'],['note','hr_note']],
  match:(r,L)=>L.find(p=>p.app===r.app&&p.date===r.date&&+p.amount===+r.amount&&String(p.ref||'')===String(r.ref||'')),
  build:(r,o)=>{const tm=nowIso(),d=Object.assign({},o||{},r);if(!d.from)d.from=String(d.date).slice(0,7);if(!d.to)d.to=d.from;d.createdAt=d.createdAt||tm;d.updatedAt=tm;return d}};
IO.appInv={name:()=>t('tab_appInv'),col:'appInv',idp:'AI',list:()=>S.appInv||[],
  cols:[['app','ap_app',AP_MAP(),1],['month','ai_month','month',1],['sales','ai_invSales','num'],['fee','ai_invFee','num'],['vat','ai_vat','num'],['ref','ai_ref'],['note','pm_note']],
  match:(r,L)=>L.find(x=>x.app===r.app&&x.month===r.month&&String(x.ref||'')===String(r.ref||'')),
  build:(r,o)=>Object.assign({status:'pending',by:S.userName||roleL(S.realRole||S.role),at:nowIso()},o||{},r,o&&o.status==='approved'?{}:{status:'pending'})};
EXT.tabs.push({k:'ckItems',l:'ck_items',roles:['manager'],view:()=>checklistEditView()});

/* the delivery apps page holds the app invoices as its second tab */
{const _ap=appsView;appsView=function(){const tb=S.apTab||'apps',n=(S.appInv||[]).filter(x=>x.status==='pending').length;
  return`<div class="filters" style="margin-bottom:6px"><button class="chip" aria-pressed="${tb==='apps'}" data-act="apTab" data-k="apps">${esc(t('tab_apps'))}</button><button class="chip" aria-pressed="${tb==='inv'}" data-act="apTab" data-k="inv">${esc(t('tab_appInv'))}${n?' <span class="badge num">'+n+'</span>':''}</button></div>`+(tb==='inv'?appInvView():_ap())}}
A.apTab=function(el){S.apTab=el.dataset.k;render()};
{const _t=tabsFor;tabsFor=function(){const L=_t();if(S.role!=='finance')return L;const n=(S.appInv||[]).filter(x=>x.status==='pending').length;return n?L.map(x=>x.k==='apps'?Object.assign({},x,{b:(+x.b||0)+n}):x):L}}

/* ---------- end of service: what each employee has earned so far, the monthly provision, the settlement ---------- */
/* the full award (article 84) earned up to a day, at the current wage; nothing after the last working day */
function eosAccrued(e,day){if(!e||!isDay(e.hire))return 0;let end=day;if(e.status==='left'&&isDay(e.endDate)&&e.endDate<end)end=e.endDate;if(e.hire>end)return 0;
  const years=(dayDiff(e.hire,end)+1)/365,w=payTotal(e);return r2p(years<=5?years*w/2:2.5*w+(years-5)*w)}
const eosResignFactor=years=>years<2?0:years<5?1/3:years<10?2/3:1;
/* the provision of each approved payroll month: the change in what each employee in it has earned (their first month
   catches up on all the years before), by branch; a settlement turns the provision into the amount owed */
function eosGl(out){const P=(S.payroll||[]).filter(p=>p.status==='approved'&&/^\d{4}-\d{2}$/.test(p.id)).sort((a,c)=>a.id.localeCompare(c.id)),seen=new Set();
  P.forEach(p=>{const G={};Object.entries(p.rows||{}).forEach(([id,r])=>{const e=empById(id);if(!e)return;const end=glMonthEnd(p.id),pm=addDays(p.id+'-01',-1);
      const d=r2p(eosAccrued(e,end)-(seen.has(id)?eosAccrued(e,pm):0));seen.add(id);if(!d)return;const k=glBr(r.branch);G[k]=(G[k]||0)+d});
    Object.entries(G).forEach(([br,v])=>{v=r2p(v);if(!v)return;glE(out,glMonthEnd(p.id),'payroll',p.id+'_eos'+(br?'_'+br:''),t('gl_m_eos',{m:p.id})+(br?' — '+br:''),br,v>0?[['5200',v,0],['2106',0,v]]:[['2106',-v,0],['5200',0,-v]])})});
  (S.emps||[]).filter(e=>e.status==='left'&&e.settlement&&isDay(e.endDate)&&seen.has(e.id)).forEach(e=>{const acc=eosAccrued(e,e.endDate),aw=r2p(+e.settlement.award||0),diff=r2p(aw-acc),br=glBr(e.branch);if(!acc&&!aw)return;
    const L=[['2106',acc,0],['2104',0,aw]];if(diff>0)L.push(['5200',diff,0]);if(diff<0)L.push(['5200',0,-diff]);glE(out,e.endDate,'payroll','eos_'+e.id,t('gl_m_eosPay',{e:e.name}),br,L)})}
function eosProvView(){const today=dayKey(Date.now()),L=(S.emps||[]).filter(e=>e.status!=='left'&&isDay(e.hire)).map(e=>{const years=(dayDiff(e.hire,today)+1)/365,acc=eosAccrued(e,today);
    return{e,years,wage:payTotal(e),acc,res:r2p(acc*eosResignFactor(years))}}).sort((a,c)=>c.acc-a.acc),tot=L.reduce((s0,x)=>s0+x.acc,0),totR=L.reduce((s0,x)=>s0+x.res,0);
  const miss=(S.emps||[]).filter(e=>e.status!=='left'&&!isDay(e.hire)).length;
  return`<h2>${t('tab_eosProv')}</h2><p class="hint">${esc(t('eos_provHint'))}</p>
  <div class="stats">${kpi(t('eos_provTot'),sar2(tot)+' '+t('sar'))}${kpi(t('eos_provRes'),sar2(totR)+' '+t('sar'))}${kpi(t('tab_emps'),L.length)}</div>
  ${miss?`<div class="note-bar" style="margin-bottom:8px">${esc(t('eos_provMiss',{n:miss}))}</div>`:''}
  ${L.length?`<div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('lv_emp')}</th><th>${t('hr_branch')}</th><th>${t('hr_hire')}</th><th>${t('eos_provYears')}</th><th>${t('eos_wage')}</th><th>${t('eos_provAcc')}</th><th>${t('eos_provIfRes')}</th></tr></thead><tbody>
    ${L.map(x=>`<tr><td><b>${esc(x.e.name)}</b></td><td>${esc(placeL(x.e.branch))}</td><td>${esc(dateLabel(x.e.hire))}</td><td class="n">${sar2(x.years)}</td><td class="n">${sar2(x.wage)}</td><td class="n">${sar2(x.acc)}</td><td class="n">${sar2(x.res)}</td></tr>`).join('')}
    <tr class="tot"><td><b>${t('pr_total')}</b></td><td></td><td></td><td></td><td></td><td class="n"><b>${sar2(tot)}</b></td><td class="n"><b>${sar2(totR)}</b></td></tr></tbody></table></div>`:`<div class="empty">${esc(t('hr_none'))}</div>`}`}
/* shown inside the payroll page (fin2.js) */
if(typeof NAV_MAP!=='undefined')NAV_MAP.finance.eosProv='rep';
if(typeof NAV_ICON!=='undefined')NAV_ICON.eosProv='coins';

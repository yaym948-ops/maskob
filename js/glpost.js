/* Maskob — accounting made binding (تثبيت المحاسبة).
   - Posting and month lock: the accountant reviews a month and presses «ترحيل وإقفال الشهر»; its entries (automatic and
     manual) are saved as they are, and the month is locked: records dated in it can no longer be added, changed or
     deleted, so its figures stay put. Only the general manager reopens a month, with a reason that is kept.
       periods/{YYYY-MM}: {status:'posted'|'open', n, dr, cr, postedAt, postedBy, chunks, log:[{act, at, by, reason}]}
       glp/{YYYY-MM}_{i}: {mk, i, entries:[{date, src, ref, no, memo, branch, lines:[{a, dr, cr}]}]}   (400 entries a piece)
   - Year close: once December is posted, revenue and expense accounts are closed into retained earnings (3201).
       yclose/{YYYY}: {date, lines, at, by}
   - Cost centres: each branch is a cost centre (and the head office the rest); an income statement per centre from the
     journal. The payroll is entered per branch.
   - Bank accounts and reconciliation: finance adds its bank accounts (accounts flagged bank) and picks the default one
     that bank payments go to; each account's statement (Excel) is matched with the journal by amount and date.
       bankSt/{id}: {acc, date, desc, ref, amt (+ in, − out), match, at}
   - The VAT return from the journal: output VAT (2103), input VAT (1106) and the sales base, by quarter or month. */
const GP_CHUNK=400;
const gpPeriod=mk=>(S.periods||[]).find(p=>p.id===mk)||null;
const gpLocked=mk=>{const p=gpPeriod(String(mk||'').slice(0,7));return!!(p&&p.status==='posted')};
const gpMonths=()=>{const s=new Set();(S.sales||[]).forEach(r=>s.add(String(r.date).slice(0,7)));(S.expenses||[]).forEach(e=>s.add(String(e.date).slice(0,7)));(S.journal||[]).forEach(j=>s.add(String(j.date).slice(0,7)));
  (S.periods||[]).forEach(p=>s.add(p.id));return[...s].filter(m=>/^\d{4}-\d{2}$/.test(m)&&m<=monthKey(Date.now())).sort().reverse()};

/* ---------- bank accounts ---------- */
const gpBanks=()=>[{c:'1102',n:t('gl_a1102')},...glCustom().filter(x=>x.bank).map(x=>({c:x.c,n:x.n}))].map(x=>Object.assign(x,{n:glName(x.c)}));
const gpDefBank=()=>{const d=(S.coa||{}).defBank;return gpBanks().some(b=>b.c===d)?d:'1102'};

/* ---------- the journal: posted months as saved, open months worked out ---------- */
{const _auto=glAuto;glAuto=function(){const b=gpDefBank();GL_PAY.bank=b;GL_PAY.cheque=b;return _auto()}}
let glAll0=glAll;
glAll=function(){const P={};(S.glp||[]).forEach(d=>{const m=d.mk;if(gpLocked(m))(P[m]||(P[m]=[])).push(...(d.entries||[]))});
  const live=glAll0().filter(e=>!gpLocked(e.date));
  const yc=(S.yclose||[]).map(y=>({date:y.date,src:'yclose',ref:y.id,memo:t('gp_ycMemo',{y:y.id}),branch:'',lines:y.lines||[]}));
  return[...Object.values(P).flat(),...live,...yc].sort((a,b)=>String(a.date).localeCompare(String(b.date))||GL_SRC.indexOf(a.src)-GL_SRC.indexOf(b.src))};
GL_SRC.push('yclose');

/* ---------- the lock on records dated in a posted month ---------- */
const GP_LOCK={sales:['date',['sales','invoices','dsr','branch']],expenses:['date',['amount','vat','cat','place','method','date','kind','paid','paidDate','terms']],
  supInvoices:['date',['amount','vat','date','supplier','payments']],vouchers:['date',['amount','date','cat','method','payee']],advances:['date',['amount','date','payments']],
  appPays:['date',['amount','date','app']],assets:['date',['cost','date','life','place']],journal:['date',['date','lines','branch','memo']]};
const GP_LIST={sales:'sales',expenses:'expenses',supInvoices:'supInv',vouchers:'vouchers',advances:'advances',appPays:'appPays',assets:'assets',journal:'journal',payroll:'payroll'};
function gpLockedPart(v){if(Array.isArray(v))return v.filter(x=>x&&gpLocked(x.date)).map(x=>JSON.stringify(x)).sort().join('|');return null}
function gpCheck(col,id,next,del){if(!(S.periods||[]).some(p=>p.status==='posted'))return;
  if(col==='payroll'){if(gpLocked(id))throw gpErr();return}
  const L=GP_LOCK[col];if(!L)return;const old=((S[GP_LIST[col]]||[]).find(x=>x.id===id))||null,[df,keys]=L;
  const dOld=old&&old[df],dNew=next&&next[df]!==undefined?next[df]:dOld;
  if(del){if(old&&gpLocked(dOld))throw gpErr();return}
  if(!old){if(gpLocked(dNew))throw gpErr();return}
  const changed=keys.filter(k=>next[k]!==undefined&&JSON.stringify(next[k])!==JSON.stringify(old[k]));if(!changed.length)return;
  if(gpLocked(dOld)||gpLocked(dNew)){
    /* a payment added today to an older invoice is fine; a change to anything dated in a locked month is not */
    const onlyArr=changed.every(k=>Array.isArray(next[k])&&gpLockedPart(next[k])===gpLockedPart(old[k]||[]));
    if(!(onlyArr&&changed.every(k=>Array.isArray(next[k]))))throw gpErr()}
  else changed.forEach(k=>{if(Array.isArray(next[k])&&gpLockedPart(next[k])!==gpLockedPart(old[k]||[]))throw gpErr()})}
function gpErr(){const e=new Error('locked');e.msgKey='gp_locked';return e}
{const p=X.put,u=X.upd,d=X.del;
  X.put=async function(col,id,data){gpCheck(col,id,data,false);return p.apply(this,arguments)};
  X.upd=async function(col,id,data){gpCheck(col,id,data,false);return u.apply(this,arguments)};
  X.del=async function(col,id){gpCheck(col,id,null,true);return d.apply(this,arguments)}}

/* ---------- views ---------- */
function gpPostView(){const M=gpMonths(),own=S.realRole==='owner',years=[...new Set(M.map(m=>m.slice(0,4)))];
  return`<p class="hint">${esc(t('gp_hint'))}</p>
  <div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('rp_by_month')}</th><th>${t('ai_st')}</th><th>${t('gl_count',{n:''}).trim()}</th><th>${t('gl_dr')}</th><th>${t('gl_cr')}</th><th></th></tr></thead><tbody>
  ${M.map(mk=>{const p=gpPeriod(mk),posted=p&&p.status==='posted',E=posted?null:glAll0().filter(e=>String(e.date).startsWith(mk)),T=posted?{dr:p.dr,cr:p.cr}:E.reduce((o,e)=>{e.lines.forEach(l=>{o.dr+=l.dr;o.cr+=l.cr});return o},{dr:0,cr:0});
    return`<tr><td><b>${esc(mk)}</b>${p&&(p.log||[]).length?`<div class="hint">${esc((p.log||[]).slice(-1).map(x=>t('gp_log_'+x.act)+' · '+(x.by||'')+(x.reason?' · '+x.reason:'')).join(''))}</div>`:''}</td>
      <td><span class="pill ${posted?'ms-done':'ms-progress'}">${esc(t(posted?'gp_posted':'gp_open'))}</span></td><td class="n">${posted?p.n:E.length}</td><td class="n">${sar2(T.dr)}</td><td class="n">${sar2(T.cr)}</td>
      <td>${posted?(own?`<button class="btn btn-ghost rp-btn" data-act="gpReopen" data-m="${mk}">${t('gp_reopen')}</button>`:''):`<button class="btn btn-sun rp-btn" data-act="gpPost" data-m="${mk}" ${S.busy?'disabled':''}>${S.confirm==='gpPost'+mk?t('gl_sure'):t('gp_post')}</button>`}</td></tr>`}).join('')||`<tr><td colspan="6" class="hint">${esc(t('gl_none'))}</td></tr>`}</tbody></table></div>
  ${own&&S.gpReopen?`<div class="box" style="margin-top:8px"><b>${esc(t('gp_reopenT',{m:S.gpReopen}))}</b><input class="field" id="gpWhy" data-in="gpWhy" dir="auto" placeholder="${esc(t('gp_why'))}" value="${esc(S.gpWhy||'')}" style="margin:6px 0"><div class="row" style="gap:6px"><button class="btn btn-ghost" data-act="gpReopenNo">${t('io_cancel')}</button><button class="btn btn-bad" data-act="gpReopenGo">${t('gp_reopen')}</button></div></div>`:''}
  <div class="rp-sec"><h3>${t('gp_ycT')}</h3><p class="hint">${esc(t('gp_ycHint'))}</p><div class="row" style="gap:8px;flex-wrap:wrap">${years.map(y=>{const done=(S.yclose||[]).some(x=>x.id===y),ok=gpLocked(y+'-12');
    return done?`<span class="pill ms-done">${esc(t('gp_ycDone',{y}))}</span>`:`<button class="btn btn-navy rp-btn" data-act="gpYear" data-y="${y}" ${ok?'':'disabled'} title="${esc(ok?'':t('gp_ycNeed'))}">${esc(t('gp_ycBtn',{y}))}</button>`}).join('')}</div></div>`}
function gpCcView(){const[from,to]=glPeriod(),A=glAccs().filter(x=>x.t==='rev'||x.t==='exp'),C=[...(S.allBranches||S.branches||[]),''],M={};
  glAll().forEach(e=>{if(e.date<from||e.date>to||e.src==='yclose')return;const c=(S.allBranches||S.branches||[]).includes(e.branch)?e.branch:'';e.lines.forEach(l=>{const k=l.a+'|'+c;M[k]=(M[k]||0)+(l.cr-l.dr)})});
  const v=(a,c)=>M[a+'|'+c]||0,ty=c=>A.filter(a=>a.t==='rev').reduce((s0,a)=>s0+v(a.c,c),0),ex=c=>A.filter(a=>a.t==='exp').reduce((s0,a)=>s0-v(a.c,c),0);
  const rows=A.filter(a=>C.some(c=>Math.abs(v(a.c,c))>0.004));const n=x=>Math.abs(x)<0.005?'':sar2(x);
  return glFilters()+`<p class="hint">${esc(t('gp_ccHint'))}</p><div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('gl_acc')}</th>${C.map(c=>`<th>${esc(c||t('gp_office'))}</th>`).join('')}<th>${t('pr_total')}</th></tr></thead><tbody>
  ${rows.map(a=>{const sign=a.t==='exp'?-1:1;return`<tr><td>${esc(a.c+' — '+a.n)}</td>${C.map(c=>`<td class="n">${n(v(a.c,c)*sign)}</td>`).join('')}<td class="n"><b>${n(C.reduce((s0,c)=>s0+v(a.c,c),0)*sign)}</b></td></tr>`}).join('')||`<tr><td colspan="${C.length+2}" class="hint">${esc(t('gl_none'))}</td></tr>`}
  <tr class="tot"><td><b>${t('gp_ccNet')}</b></td>${C.map(c=>`<td class="n ${ty(c)-ex(c)<0?'mis':''}"><b>${n(ty(c)-ex(c))}</b></td>`).join('')}<td class="n"><b>${n(C.reduce((s0,c)=>s0+ty(c)-ex(c),0))}</b></td></tr></tbody></table></div>`}
function gpVatView(){const q=S.gpQ||(()=>{const d=new Date();return d.getFullYear()+'-Q'+(Math.floor(d.getMonth()/3)+1)})(),[y,qq]=q.split('-Q').map(Number),from=y+'-'+String((qq-1)*3+1).padStart(2,'0')+'-01',toM=y+'-'+String(qq*3).padStart(2,'0'),to=glMonthEnd(toM);
  const s={out:0,inp:0,base:0};glAll().forEach(e=>{if(e.date<from||e.date>to||e.src==='yclose')return;e.lines.forEach(l=>{if(l.a==='2103')s.out+=l.cr-l.dr;if(l.a==='1106')s.inp+=l.dr-l.cr;if(l.a==='4101'||l.a==='4201')s.base+=l.cr-l.dr})});
  const qs=[];for(let k=0;k<8;k++){const d=new Date();d.setMonth(d.getMonth()-k*3);const v=d.getFullYear()+'-Q'+(Math.floor(d.getMonth()/3)+1);if(!qs.includes(v))qs.push(v)}
  const locked=[0,1,2].every(i=>gpLocked(y+'-'+String((qq-1)*3+1+i).padStart(2,'0')));
  return`<div class="row" style="gap:8px;margin-bottom:8px"><select class="field" id="gpQ" style="width:auto">${qs.map(v=>`<option ${v===q?'selected':''}>${v}</option>`).join('')}</select><span class="pill ${locked?'ms-done':'ms-progress'}">${esc(t(locked?'gp_vatLocked':'gp_vatOpen'))}</span></div>
  <p class="hint">${esc(t('gp_vatHint',{a:from,b:to}))}</p>
  <div class="scroll"><table class="tbl fn-tbl"><thead><tr><th></th><th>${t('gp_vatAmt')}</th><th>${t('gp_vatTax')}</th></tr></thead><tbody>
  <tr><td>${t('gp_vat1')}</td><td class="n">${sar2(s.base)}</td><td class="n">${sar2(s.out)}</td></tr>
  <tr><td>${t('gp_vat2')}</td><td class="n">${sar2(s.inp/(VAT_RATE/100))}</td><td class="n">${sar2(s.inp)}</td></tr>
  <tr class="tot"><td><b>${t('gp_vatNet')}</b></td><td></td><td class="n ${s.out-s.inp<0?'':'mis'}"><b>${sar2(s.out-s.inp)}</b></td></tr></tbody></table></div>`}

/* ---------- bank reconciliation ---------- */
const gpKey=(e,l,i)=>[e.src,e.ref,e.date,i,l.a,l.dr,l.cr].join('|');
function gpBookLines(acc){const out=[];glAll().forEach(e=>e.lines.forEach((l,i)=>{if(l.a===acc)out.push({key:gpKey(e,l,i),date:e.date,amt:r2p(l.dr-l.cr),memo:e.memo,src:e.src})}));return out}
function gpBankView(){const B=gpBanks(),acc=B.some(b=>b.c===S.gpAcc)?S.gpAcc:B[0].c,St=(S.bankSt||[]).filter(x=>x.acc===acc).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const used=new Set(St.map(x=>x.match).filter(Boolean)),book=gpBookLines(acc),bookOpen=book.filter(x=>!used.has(x.key)&&(!St.length||x.date>=St[St.length-1].date));
  const stOpen=St.filter(x=>!x.match),sum=L=>r2p(L.reduce((s0,x)=>s0+x.amt,0));
  return`<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px;align-items:end"><label><span class="hint">${t('gp_bankAcc')}</span><select class="field" id="gpAcc" style="width:auto">${B.map(b=>`<option value="${b.c}" ${b.c===acc?'selected':''}>${esc(b.c+' — '+b.n)}${b.c===gpDefBank()?' ★':''}</option>`).join('')}</select></label>
    <button class="btn btn-ghost rp-btn" data-act="gpDefBank" data-c="${acc}" ${acc===gpDefBank()?'disabled':''}>${t('gp_setDef')}</button><button class="btn btn-ghost rp-btn" data-act="gpBankNew">+ ${t('gp_bankNew')}</button>
    <label class="btn btn-sun rp-btn" style="cursor:pointer">${t('gp_stImp')}<input type="file" class="gp-st-imp" accept=".xlsx,.xls,.csv" hidden></label>${stOpen.length&&bookOpen.length?`<button class="btn btn-navy rp-btn" data-act="gpAuto">${t('gp_auto')}</button>`:''}</div>
  ${S.gpBankNew?`<div class="box" style="margin-bottom:8px"><div class="sl-grid hr-grid">${hrIn('n',t('gp_bankName'))}${hrIn('iban',t('bk_iban'),'text','dir="ltr"')}</div><div class="row" style="gap:6px;margin-top:6px"><button class="btn btn-ghost" data-act="gpBankNo">${t('io_cancel')}</button><button class="btn btn-sun" data-act="gpBankSave">${t('waSave')}</button></div></div>`:''}
  <p class="hint">${esc(t('gp_bankHint'))}</p>
  <div class="stats">${kpi(t('gp_book'),sar2(glStmt(acc,'0000-01-01',dayKey(Date.now()),'').cl))}${kpi(t('gp_stOpen'),stOpen.length+' · '+sar2(sum(stOpen)),stOpen.length?'warn':'')}${kpi(t('gp_bookOpen'),bookOpen.length+' · '+sar2(sum(bookOpen)))}${kpi(t('gp_matched'),St.length-stOpen.length)}</div>
  <div class="rp-sec"><h3>${t('gp_stT')}</h3><div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('sl_day')}</th><th>${t('ss_desc')}</th><th>${t('gp_in')}</th><th>${t('gp_out')}</th><th>${t('ai_st')}</th></tr></thead><tbody>
  ${St.slice(0,200).map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(x.desc||'')}${x.ref?' <span class="hint" dir="ltr">'+esc(x.ref)+'</span>':''}</td><td class="n">${x.amt>0?sar2(x.amt):''}</td><td class="n">${x.amt<0?sar2(-x.amt):''}</td>
    <td>${x.match?`<span class="pill ms-done">${t('gp_isMatched')}</span> <button class="btn btn-ghost rp-btn" data-act="gpUnmatch" data-id="${esc(x.id)}">✕</button>`:`<button class="btn btn-ghost rp-btn" data-act="gpPick" data-id="${esc(x.id)}">${t('gp_pick')}</button>`}</td></tr>
    ${S.gpPick===x.id?`<tr><td colspan="5">${gpCands(x,bookOpen)}</td></tr>`:''}`).join('')||`<tr><td colspan="5" class="hint">${esc(t('gp_noSt'))}</td></tr>`}</tbody></table></div></div>
  ${bookOpen.length?`<div class="rp-sec"><h3>${t('gp_bookOpen')}</h3><div class="scroll"><table class="tbl fn-tbl"><tbody>${bookOpen.slice(0,100).map(x=>`<tr><td>${esc(x.date)}</td><td>${esc(x.memo)}</td><td class="n">${sar2(x.amt)}</td></tr>`).join('')}</tbody></table></div></div>`:''}`}
function gpCands(x,open){const C=open.filter(b=>Math.abs(b.amt-x.amt)<0.01).sort((a,b)=>Math.abs(dayDiff(a.date,x.date))-Math.abs(dayDiff(b.date,x.date))).slice(0,8);
  return`<div class="box">${C.length?C.map(b=>`<div class="row" style="justify-content:space-between;gap:6px"><span>${esc(b.date)} · ${esc(b.memo)}</span><button class="btn btn-sun rp-btn" data-act="gpMatch" data-id="${esc(x.id)}" data-k="${esc(b.key)}">${t('gp_matchIt')}</button></div>`).join(''):`<span class="hint">${esc(t('gp_noCand'))}</span>`}
    <div style="margin-top:6px"><button class="btn btn-ghost rp-btn" data-act="gpToEntry" data-id="${esc(x.id)}">${t('gp_toEntry')}</button></div></div>`}
const GP_SH={date:/^date|التاريخ|تاريخ العملية|value date|posting/i,desc:/desc|details|narrat|البيان|الوصف|التفاصيل|particulars/i,ref:/^ref|reference|المرجع|رقم العملية/i,
  out:/debit|withdraw|مدين|سحب|مدفوعات|خصم/i,inn:/credit|deposit|دائن|إيداع|ايداع|مقبوضات/i,amt:/^amount$|^المبلغ$/i};
function gpParseSt(aoa){let hi=-1,C={};for(let r=0;r<Math.min(25,aoa.length);r++){const H=(aoa[r]||[]).map(v=>String(v||'').trim()),c={};
    H.forEach((h,i)=>{if(!h)return;for(const k of ['date','desc','ref','out','inn','amt'])if(c[k]==null&&GP_SH[k].test(h)){c[k]=i;break}});
    if(c.date!=null&&(c.amt!=null||c.out!=null||c.inn!=null)){hi=r;C=c;break}}
  if(hi<0)return null;return aoa.slice(hi+1).map(r=>{const d=typeof atDT==='function'?atDT(r[C.date]).date:'';const nn=v=>r2p(num(String(v??'').replace(/[^\d.,\-٠-٩]/g,'')));
    const amt=C.amt!=null?nn(r[C.amt]):r2p(nn(C.inn!=null?r[C.inn]:0)-Math.abs(nn(C.out!=null?r[C.out]:0)));return{date:d,desc:C.desc!=null?String(r[C.desc]).trim():'',ref:C.ref!=null?String(r[C.ref]).trim():'',amt}}).filter(x=>isDay(x.date)&&x.amt)}
async function gpStImport(file,acc){await ensureXlsx();const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});const L=gpParseSt(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:''}));
  if(!L||!L.length){toast(t('gp_stNone'));return}const have=new Set((S.bankSt||[]).map(x=>x.acc+'|'+x.date+'|'+x.amt+'|'+x.desc));let n=0;
  await guard(async()=>{for(const x of L){if(have.has(acc+'|'+x.date+'|'+x.amt+'|'+x.desc))continue;await X.put('bankSt',hrId('BS'),Object.assign({acc,match:null,at:nowIso()},x));n++}},()=>t('gp_stDone',{n}))}

/* ---------- actions ---------- */
async function gpPutPeriod(mk,data){if(S.fb)await db.doc('periods/'+mk).set(data);else{MEMSET('periods',MEM('periods').filter(x=>x.id!==mk).concat([Object.assign({id:mk},data)]));gpLoadDemo()}}
Object.assign(A,{
  gpPost(el){const mk=el.dataset.m;if(S.confirm!=='gpPost'+mk){S.confirm='gpPost'+mk;render();return}S.confirm=null;
    const E=glAll0().filter(e=>String(e.date).startsWith(mk)).map(e=>({date:e.date,src:e.src,ref:e.ref||'',no:e.no||'',memo:e.memo||'',branch:e.branch||'',lines:e.lines.map(l=>({a:l.a,dr:l.dr,cr:l.cr}))}));
    const T=E.reduce((o,e)=>{e.lines.forEach(l=>{o.dr+=l.dr;o.cr+=l.cr});return o},{dr:0,cr:0});if(Math.abs(T.dr-T.cr)>0.05){toast(t('gl_unbalanced'));return}
    const old=gpPeriod(mk)||{},by=S.userName||roleL(S.realRole||S.role),tm=nowIso(),chunks=Math.max(1,Math.ceil(E.length/GP_CHUNK));
    guard(async()=>{for(let i=0;i<chunks;i++){const d={mk,i,entries:E.slice(i*GP_CHUNK,(i+1)*GP_CHUNK)};if(S.fb)await db.doc('glp/'+mk+'_'+i).set(d);else MEMSET('glp',MEM('glp').filter(x=>x.id!==mk+'_'+i).concat([Object.assign({id:mk+'_'+i},d)]))}
      await gpPutPeriod(mk,{status:'posted',n:E.length,dr:r2p(T.dr),cr:r2p(T.cr),chunks,postedAt:tm,postedBy:by,log:[...(old.log||[]),{act:'post',at:tm,by}]})},()=>t('gp_postedMsg',{m:mk}))},
  gpReopen(el){if(S.realRole!=='owner')return;S.gpReopen=el.dataset.m;S.gpWhy='';render()},
  gpReopenNo(){S.gpReopen=null;render()},
  gpReopenGo(){const mk=S.gpReopen,why=String(S.gpWhy||'').trim();if(!why){toast(t('gp_needWhy'));return}const p=gpPeriod(mk)||{},by=S.userName||roleL('owner'),tm=nowIso(),y=mk.slice(0,4);
    guard(async()=>{for(let i=0;i<(p.chunks||1);i++){if(S.fb)await db.doc('glp/'+mk+'_'+i).delete().catch(()=>{});else MEMSET('glp',MEM('glp').filter(x=>x.id!==mk+'_'+i))}
      if((S.yclose||[]).some(x=>x.id===y)){if(S.fb)await db.doc('yclose/'+y).delete();else MEMSET('yclose',MEM('yclose').filter(x=>x.id!==y))}
      const q=Object.assign({},p,{status:'open',log:[...(p.log||[]),{act:'reopen',at:tm,by,reason:why}]});delete q.id;await gpPutPeriod(mk,q);S.gpReopen=null},()=>t('gp_reopened',{m:mk}))},
  gpYear(el){const y=el.dataset.y;if(!gpLocked(y+'-12')){toast(t('gp_ycNeed'));return}if(S.confirm!=='gpYear'+y){S.confirm='gpYear'+y;toast(t('gl_sure'));return}S.confirm=null;
    const R=glTB(y+'-01-01',y+'-12-31','').filter(x=>{const a=glAccs().find(z=>z.c===x.a);return a&&(a.t==='rev'||a.t==='exp')});
    const lines=R.map(x=>{const bal=r2p(x.op+x.dr-x.cr);return bal>0?{a:x.a,dr:0,cr:bal}:{a:x.a,dr:-bal,cr:0}}).filter(l=>l.dr||l.cr),T=glDraftTot({lines}),re=r2p(T.dr-T.cr);
    if(re)lines.push(re>0?{a:'3201',dr:0,cr:re}:{a:'3201',dr:-re,cr:0});
    const d={date:y+'-12-31',lines,at:nowIso(),by:S.userName||roleL(S.realRole||S.role)};
    guard(async()=>{if(S.fb)await db.doc('yclose/'+y).set(d);else{MEMSET('yclose',MEM('yclose').filter(x=>x.id!==y).concat([Object.assign({id:y},d)]));gpLoadDemo()}},()=>t('gp_ycDone',{y}))},
  gpDefBank(el){const c=el.dataset.c;guard(async()=>{await glPutCoaAll({defBank:c})},()=>t('st_saved'))},
  gpBankNew(){S.gpBankNew=true;S.hrDraft={n:'',iban:''};render()},gpBankNo(){S.gpBankNew=false;render()},
  gpBankSave(){const d=S.hrDraft||{},n=String(d.n||'').trim();if(!n){toast(t('gl_needName'));return}const used=new Set(glAccs().map(x=>x.c));let c=1111;while(used.has(String(c)))c++;
    guard(async()=>{await glPutCoa(glCustom().concat([{c:String(c),n,t:'asset',bank:true,iban:String(d.iban||'').trim()}]));S.gpBankNew=false;S.gpAcc=String(c)},()=>t('st_saved'))},
  gpAuto(){const acc=gpBanks().some(b=>b.c===S.gpAcc)?S.gpAcc:'1102',St=(S.bankSt||[]).filter(x=>x.acc===acc),used=new Set(St.map(x=>x.match).filter(Boolean)),book=gpBookLines(acc).filter(x=>!used.has(x.key)),todo=[];
    St.filter(x=>!x.match).forEach(x=>{const c=book.filter(b=>!used.has(b.key)&&Math.abs(b.amt-x.amt)<0.01&&Math.abs(dayDiff(b.date,x.date))<=3).sort((a,b)=>Math.abs(dayDiff(a.date,x.date))-Math.abs(dayDiff(b.date,x.date)))[0];if(c){used.add(c.key);todo.push([x.id,c.key])}});
    if(!todo.length){toast(t('gp_noAuto'));return}guard(async()=>{for(const[id,k]of todo)await X.upd('bankSt',id,{match:k})},()=>t('gp_autoDone',{n:todo.length}))},
  gpPick(el){S.gpPick=S.gpPick===el.dataset.id?null:el.dataset.id;render()},
  gpMatch(el){guard(async()=>{await X.upd('bankSt',el.dataset.id,{match:el.dataset.k});S.gpPick=null},()=>t('st_saved'))},
  gpUnmatch(el){guard(async()=>{await X.upd('bankSt',el.dataset.id,{match:null})},()=>t('st_saved'))},
  gpToEntry(el){const x=(S.bankSt||[]).find(y=>y.id===el.dataset.id);if(!x)return;const acc=x.acc,a=Math.abs(x.amt);S.gpPick=null;S.glTab='jr';
    S.glOpen='new';S.glDraft={date:x.date,memo:x.desc||'',branch:'',lines:x.amt<0?[{a:'5950',dr:String(a),cr:''},{a:acc,dr:'',cr:String(a)}]:[{a:acc,dr:String(a),cr:''},{a:'4201',dr:'',cr:String(a)}]};S.hrDraft=S.glDraft;render()}
});
async function glPutCoaAll(patch){const data=Object.assign({accs:glCustom()},S.coa||{},patch,{updatedAt:nowIso()});delete data.id;if(S.fb)await db.doc('config/coa').set(data);else{MEMSET('coa',data);glLoadDemo()}}
/* keep the default bank when the account list is saved */
{const _p=glPutCoa;glPutCoa=async function(accs){if(S.coa&&S.coa.defBank)return glPutCoaAll({accs});return _p(accs)}}
document.addEventListener('input',ev=>{const el=ev.target;if(el&&el.dataset&&el.dataset.in==='gpWhy')S.gpWhy=el.value});
document.addEventListener('change',ev=>{const el=ev.target;if(!el)return;if(el.id==='gpAcc'){S.gpAcc=el.value;render()}if(el.id==='gpQ'){S.gpQ=el.value;render()}
  if(el.classList&&el.classList.contains('gp-st-imp')&&el.files&&el.files[0]){const f=el.files[0];el.value='';gpStImport(f,gpBanks().some(b=>b.c===S.gpAcc)?S.gpAcc:'1102').catch(()=>toast(t('gp_stNone')))}});

/* the ledger page gets the new tabs */
{const _lv=ledgerView;ledgerView=function(){const tab=S.glTab||'tb',add=h=>h.replace(/(data-k="coa">[^<]*<\/button>)/,'$1'+gpChips(tab));if(!['post','cc','bank','vat'].includes(tab))return add(_lv());
    S.glTab='coa';let h;try{h=_lv()}finally{S.glTab=tab}h=add(h).replace('data-k="coa" aria-pressed="true"','data-k="coa" aria-pressed="false"');const cut=h.indexOf('</div>',h.indexOf('<div class="filters">'))+6;
    return h.slice(0,cut).replace(/aria-pressed="true" data-act="glTab" data-k="coa"/,'aria-pressed="false" data-act="glTab" data-k="coa"')+(tab==='post'?gpPostView():tab==='cc'?gpCcView():tab==='bank'?gpBankView():gpVatView())}}
const gpChips=tab=>['post','cc','bank','vat'].map(k=>`<button class="chip" aria-pressed="${tab===k}" data-act="glTab" data-k="${k}">${esc(t('gp_t_'+k))}</button>`).join('');

/* ---------- data ---------- */
function gpLoadDemo(){S.periods=MEM('periods');const fin=S.role==='finance';S.glp=fin?MEM('glp'):[];S.yclose=fin?MEM('yclose'):[];S.bankSt=fin?MEM('bankSt'):[]}
function gpStart(u,onErr){u.push(db.collection('periods').onSnapshot(s=>{S.periods=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  if(S.role!=='finance')return;const list=(c,k)=>u.push(db.collection(c).onSnapshot(s=>{S[k]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  list('glp','glp');list('yclose','yclose');list('bankSt','bankSt')}
EXT.tabs.forEach(x=>{if(x.k==='ledger')x.view=()=>ledgerView()});

/* ---------- the bank account on payment forms (shown once there is more than one) ---------- */
const gpBankOk=c=>gpBanks().some(b=>b.c===c);
const gpBankOf=d=>{const m=d&&d.method;if(m&&m!=='bank'&&m!=='cheque')return'';return d&&gpBankOk(d.bankAcc)?d.bankAcc:gpDefBank()};
function bankPick(src,val){const B=gpBanks();if(B.length<2)return'';const def=gpDefBank(),L=[...B.filter(b=>b.c===def),...B.filter(b=>b.c!==def)];
  if(!src)return hrSel('bankAcc',t('gp_bankAcc'),L.map(b=>[b.c,b.n]));
  const cur=gpBankOk(val)?val:def,attr=src==='pqBank'?'data-in="pqBank" id="pqBank"':'data-in="'+src+'" data-f="bankAcc" id="'+src+'-bankAcc"';
  return`<label><span class="hint">${t('gp_bankAcc')}</span><select class="field" ${attr}>${L.map(b=>`<option value="${esc(b.c)}" ${b.c===cur?'selected':''}>${esc(b.n)}</option>`).join('')}</select></label>`}
document.addEventListener('change',ev=>{const el=ev.target;if(el&&el.dataset&&el.dataset.in==='pqBank')S.prBank=el.value});

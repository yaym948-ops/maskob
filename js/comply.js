/* Maskob — the yearly obligations calendar (تقويم الالتزامات) and the VAT return helper (مساعد إقرار الضريبة) for finance.
   obligations/{id}: {title, type, due 'YYYY-MM-DD', repeat (months, 0 = once), note, closed, done:[{date, by}], updatedAt}
   The VAT figures are an estimate from what is recorded in the app; the accountant checks them before filing. */
const OB_TYPES=['vat','zakat','cr','municipal','civil','insurance','chamber','contract','other'];
const obOpen=()=>(S.obligations||[]).filter(o=>!o.closed&&isDay(o.due));
const obDue=()=>obOpen().filter(o=>dayDiff(dayKey(Date.now()),o.due)<=30);
const obName=o=>o.title||t('ob_t_'+o.type);
function addMonthsKey(day,n){const [y,m,d]=day.split('-').map(Number),last=new Date(Date.UTC(y,m-1+n+1,0)).getUTCDate();return new Date(Date.UTC(y,m-1+n,Math.min(d,last))).toISOString().slice(0,10)}
/* a quarter 'YYYY-Qn' → its months and the usual filing deadline (end of the following month) */
function quarterOf(q){const [y,n]=q.split('-Q').map(Number),m0=(n-1)*3+1,pad=v=>String(v).padStart(2,'0');
  const from=y+'-'+pad(m0)+'-01',months=[0,1,2].map(i=>y+'-'+pad(m0+i)),to=months[2]+'-31';
  const due=new Date(Date.UTC(y,m0+3,0)).toISOString().slice(0,10);return{y,n,from,to,months,due}}
const quarterNow=d=>{const k=d||dayKey(Date.now());return k.slice(0,4)+'-Q'+(Math.floor((+k.slice(5,7)-1)/3)+1)};
const quarterPrev=q=>{const [y,n]=q.split('-Q').map(Number);return n>1?y+'-Q'+(n-1):(y-1)+'-Q4'};
function vatCalc(q){const Q=quarterOf(q),inQ=d=>String(d||'')>=Q.from&&String(d||'')<=Q.to,rate=VAT_RATE,incl=v=>v*rate/(100+rate);
  const salesGross=(S.sales||[]).filter(r=>inQ(r.date)).reduce((s0,r)=>s0+(+r.sales||0),0);
  const cfg=typeof finCfg==='function'?finCfg():{salesVat:true};
  const outSales=cfg.salesVat?incl(salesGross):salesGross*rate/100;
  const outOther=(S.expenses||[]).filter(e=>e.kind==='income'&&inQ(e.date)).reduce((s0,e)=>s0+(+e.vat||0),0);
  const inv=(S.supInv||[]).filter(i=>inQ(i.date)),inSup=inv.reduce((s0,i)=>s0+(+i.vat||0),0),noNo=inv.filter(i=>+i.vat>0&&!i.vatNo).length;
  const inExp=(S.expenses||[]).filter(e=>e.kind!=='income'&&inQ(e.date)).reduce((s0,e)=>s0+(+e.vat||0),0);
  const out=outSales+outOther,input=inSup+inExp;return{Q,salesGross,outSales,outOther,out,inSup,inExp,input,net:out-input,noNo}}
function complyView(){const tb=S.obTab||'cal';
  const head=`<h2>${t('tab_comply')}</h2><div class="kind" style="margin-bottom:10px">${[['cal','ob_tCal'],['vat','ob_tVat']].map(([k,l])=>`<button aria-pressed="${tb===k}" data-act="obTab" data-k="${k}">${esc(t(l))}</button>`).join('')}</div>`;
  if(tb==='vat'){const q=S.vatQ||quarterPrev(quarterNow()),R=vatCalc(q),cur=quarterNow(),qs=[cur,quarterPrev(cur),quarterPrev(quarterPrev(cur)),quarterPrev(quarterPrev(quarterPrev(cur)))];
    const partial=typeof dataLimited==='function'&&dataLimited()&&R.Q.from<dataFrom();
    const row=(l,v,b)=>`<tr${b?' class="pc-sum"':''}><td>${esc(t(l))}</td><td class="n">${esc(sar2(v))}</td></tr>`;
    return head+`<div class="filters">${qs.map(x=>`<button class="chip" aria-pressed="${q===x}" data-act="vatQ" data-k="${x}">${esc(x)}</button>`).join('')}</div>
    <p class="hint">${esc(t('ob_vatPeriod',{a:R.Q.from,b:R.Q.months[2],d:R.Q.due}))}</p>
    ${partial?`<div class="box" style="border-color:var(--late)">${esc(t('ob_partial'))} <button class="btn btn-ghost rp-btn" data-act="dataLoad" data-k="${esc(R.Q.months[0])}">${t('dw_loadPeriod')}</button></div>`:''}
    <table class="tbl fn-tbl"><tbody>${row('ob_sales',R.salesGross)}${row('ob_outSales',R.outSales)}${row('ob_outOther',R.outOther)}${row('ob_out',R.out,true)}${row('ob_inSup',R.inSup)}${row('ob_inExp',R.inExp)}${row('ob_in',R.input,true)}${row(R.net>=0?'ob_pay':'ob_refund',Math.abs(R.net),true)}</tbody></table>
    ${R.noNo?`<p class="hint" style="color:var(--late)">${esc(t('ob_noVatNo',{n:R.noNo}))}</p>`:''}<p class="hint">${esc(t('ob_vatNote'))}</p>
    <button class="btn btn-ghost rp-btn" data-act="vatXls">${t('xlsExport')}</button>`}
  const L=[...(S.obligations||[])].sort((a,c)=>(+!!a.closed-+!!c.closed)||String(a.due).localeCompare(String(c.due))),today=dayKey(Date.now());
  return head+`<div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><p class="hint">${esc(t('ob_hint'))}</p><div class="row" style="gap:6px"><button class="btn btn-ghost rp-btn" data-act="obVatAdd">${t('ob_addVat')}</button><button class="btn btn-sun" data-act="obNew">+ ${t('ob_new')}</button></div></div>
  <div class="list">${L.map(o=>{const n=isDay(o.due)?dayDiff(today,o.due):null;return`<button class="oc" data-act="obOpen" data-id="${esc(o.id)}"><span style="min-width:0;flex:1"><span class="t">${esc(obName(o))}</span><span class="s">${isDay(o.due)?esc(dateLabel(o.due)):''}${o.repeat?' · '+esc(t('ob_every',{n:o.repeat})):''}${o.note?' · '+esc(o.note):''}</span></span>
    <span class="side"><span class="pill ${o.closed?'ms-done':n!=null&&n<0?'li-expired':n!=null&&n<=30?'ms-progress':''}">${esc(o.closed?t('ob_done'):n==null?'—':leftLabel(n))}</span></span></button>`}).join('')||`<div class="empty">${esc(t('ob_none'))}</div>`}</div>`}
function obligationSheet(){const isNew=S.openOb==='new',o=isNew?null:(S.obligations||[]).find(x=>x.id===S.openOb);if(!isNew&&!o)return'';
  const body=`<div class="sl-grid hr-grid">${hrSel('type',t('ob_type'),OB_TYPES.map(k=>[k,t('ob_t_'+k)]))}${hrIn('title',t('ob_title'))}${hrIn('due',t('ob_dueDate'),'date')}${hrSel('repeat',t('ob_repeat'),[['0',t('ob_once')],['1',t('ob_monthly')],['3',t('ob_quarterly')],['12',t('ob_yearly')]])}</div>
  <label style="display:block;margin-top:8px"><span class="hint">${t('pm_note')}</span><input class="field" id="hr-note" data-in="hrF" data-f="note" dir="auto" value="${esc((S.hrDraft||{}).note||'')}"></label>
  ${o&&(o.done||[]).length?`<h4 class="hr-sub">${t('pm_log')}</h4>${o.done.map(x=>`<div class="hint">${esc(dateLabel(x.date))}${x.by?' · '+esc(x.by):''}</div>`).join('')}`:''}`;
  const foot=`${isNew?'':`<button class="btn btn-bad" data-act="obDel">${S.confirm==='obDel'?t('li_delConfirm'):t('del')}</button>`}<span class="spacer"></span>${!isNew&&!o.closed?`<button class="btn btn-ok" data-act="obDoneNow">${t('pm_markDone')}</button>`:''}<button class="btn btn-sun" data-act="obSave" ${S.busy?'disabled':''}>${t('waSave')}</button>`;
  return hrSheetWrap(isNew?t('ob_new'):obName(o),body,foot)}
function obLoadDemo(){if(S.role==='finance')S.obligations=MEM('obligations')}
function obStart(u,onErr){if(S.role!=='finance')return;u.push(db.collection('obligations').onSnapshot(s=>{S.obligations=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr))}
Object.assign(A,{
  obTab(el){S.obTab=el.dataset.k;render()},
  vatQ(el){S.vatQ=el.dataset.k;render()},
  vatXls(){const q=S.vatQ||quarterPrev(quarterNow()),R=vatCalc(q),f=v=>+(+v).toFixed(2);
    saveXlsx('maskob-vat-'+q+'.xlsx',[{name:'VAT '+q,headers:[t('ob_item'),t('pos_amount')],rows:[['ob_sales',R.salesGross],['ob_outSales',R.outSales],['ob_outOther',R.outOther],['ob_out',R.out],['ob_inSup',R.inSup],['ob_inExp',R.inExp],['ob_in',R.input],[R.net>=0?'ob_pay':'ob_refund',Math.abs(R.net)]].map(([k,v])=>[t(k),f(v)])}])},
  obNew(){S.openOb='new';S.confirm=null;S.hrDraft={type:'other',title:'',due:'',repeat:'12',note:''};render()},
  obOpen(el){const o=(S.obligations||[]).find(x=>x.id===el.dataset.id);if(!o)return;S.openOb=o.id;S.confirm=null;S.hrDraft=Object.assign({},o,{repeat:String(o.repeat||0)});render()},
  obSave(){const d=S.hrDraft||{};if(!isDay(d.due)){toast(t('ob_needDate'));return}
    const isNew=S.openOb==='new',id=isNew?hrId('OB'):S.openOb,old=isNew?{}:((S.obligations||[]).find(x=>x.id===id)||{});
    const data={type:OB_TYPES.includes(d.type)?d.type:'other',title:String(d.title||'').trim(),due:d.due,repeat:Math.max(0,+d.repeat||0),note:String(d.note||'').trim(),closed:!!old.closed,done:old.done||[],updatedAt:nowIso()};
    guard(async()=>{await X.put('obligations',id,data);S.openOb=null;S.hrDraft=null},()=>t('st_saved'))},
  obDoneNow(){const o=(S.obligations||[]).find(x=>x.id===S.openOb);if(!o)return;
    const done=[...(o.done||[]),{date:dayKey(Date.now()),by:S.userName||roleL(S.realRole||S.role)}];
    const patch=o.repeat?{done,due:addMonthsKey(o.due,o.repeat),updatedAt:nowIso()}:{done,closed:true,updatedAt:nowIso()};
    guard(async()=>{await X.upd('obligations',o.id,patch);S.openOb=null},()=>t('ob_doneOk'))},
  obDel(){const id=S.openOb;if(!id||id==='new')return;if(S.confirm!=='obDel'){S.confirm='obDel';render();return}guard(async()=>{await X.del('obligations',id);S.openOb=null;S.confirm=null},()=>t('li_deleted'))},
  obVatAdd(){if((S.obligations||[]).some(o=>o.type==='vat'&&!o.closed)){toast(t('ob_vatExists'));return}
    const Q=quarterOf(quarterNow());guard(async()=>{await X.put('obligations',hrId('OB'),{type:'vat',title:'',due:Q.due,repeat:3,note:t('ob_vatAuto'),closed:false,done:[],updatedAt:nowIso()})},()=>t('st_saved'))}
});
EXT.tabs.push({k:'comply',l:'tab_comply',roles:['finance'],view:complyView,badge:()=>({b:obDue().length,late:obOpen().some(o=>o.due<dayKey(Date.now()))})});
EXT.sheets.push(()=>S.openOb?obligationSheet():'');
EXT.close.push(()=>{S.openOb=null});

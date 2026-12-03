/* Maskob — approval limits (حدود الاعتماد) on money going out: payment vouchers (supplier payments included), expenses
   and employee advances.
     up to t1 (2,000)           → approved as it is recorded
     above t1 up to t2 (20,000) → level 1: the finance lead (the department's own code or an account marked lead)
     above t2                   → level 2: the general manager
   Whoever records it never approves it: an amount the finance lead records goes to the general manager. A level-1 item
   still waiting after two days rises to the general manager as well. The general manager's own entries need nothing.
   Until approved, an item is kept out of everything else — the journal, the income statement, the cash and bank, the
   supplier balance (a supplier payment waits on its voucher), advances deducted in payroll. A rejected supplier payment
   is taken off its invoice.
     on the record:  ap: {st:'pending'|'ok'|'rej', lvl:1|2, by, byName, at, amt, okBy, okName, okAt, note}
     config/approvals: {t1, t2}   — the general manager sets them
   firestore.rules checks the same: who may approve which level, never one's own, and that a new amount above t1
   arrives as pending. Loaded after finance.js, hr.js and payroll-forms.js. */
const AP_COLS=['vouchers','expenses','advances'];
const apCfg=()=>{const c=S.apCfg&&!Array.isArray(S.apCfg)?S.apCfg:{};return{t1:+c.t1>0?+c.t1:2000,t2:+c.t2>0?+c.t2:20000}};
const apMe=()=>S.userId||('@'+(S.realRole==='owner'?'owner':S.role));
const apIsGM=()=>S.realRole==='owner';
const apIsFinLead=()=>S.role==='finance'&&(apIsGM()||!S.userId||!!S.myLead);
const apSt=x=>x&&x.ap&&x.ap.st?x.ap.st:'ok';
const apOk=x=>apSt(x)==='ok';
const apAgeDays=a=>a&&a.at?(Date.now()-new Date(a.at).getTime())/864e5:0;
const apEscalated=x=>apSt(x)==='pending'&&x.ap.lvl===1&&apAgeDays(x.ap)>=2;
/* does this record go out of the company's money? (income, advance vouchers and drafts do not) */
const apGated=(col,d)=>!(col==='expenses'&&d.kind==='income')&&!(col==='vouchers'&&d.cat==='advance');
function apCanDo(x){if(apSt(x)!=='pending')return false;if(x.ap.by===apMe()&&!apIsGM())return false;
  if(apIsGM())return true;return x.ap.lvl===1&&apIsFinLead()}

/* ---------- writing: a new amount above t1 goes out as pending ---------- */
function apStamp(col,id,data,old){if(!AP_COLS.includes(col)||!data||apIsGM())return data;const d=Object.assign({},old||{},data);if(!apGated(col,d))return data;
  const {t1,t2}=apCfg(),amt=+d.amount||0;
  if(old&&old.ap&&!('ap' in data)){   // an edit: approved and not raised keeps its approval; a raise above t1 asks again
    if(apSt(old)==='ok'&&!(amt>(+old.amount||0)&&amt>t1))return data;
    if(apSt(old)!=='ok'&&amt<=t1&&apSt(old)==='pending')return data}
  else if(old&&!old.ap&&!('ap' in data)){if(!(amt>(+old.amount||0)&&amt>t1))return data}
  if('ap' in data)return data;
  if(!(amt>t1))return data;
  const lvl=amt>t2||apIsFinLead()?2:1;S._apSent=(S._apSent||0)+1;
  return Object.assign({},data,{ap:{st:'pending',lvl,by:apMe(),byName:S.userName||roleL(S.realRole||S.role),at:nowIso(),amt}})}
const apFind=(col,id)=>[...(S[col]||[]),...((S.apHold||{})[col]||[])].find(x=>x.id===id)||null;
{const p=X.put,u=X.upd;
  X.put=async function(col,id,data){if(AP_COLS.includes(col))data=apStamp(col,id,data,apFind(col,id));const r=await p.call(this,col,id,data);apToast();return r};
  X.upd=async function(col,id,data){if(AP_COLS.includes(col)&&data&&'amount' in data)data=apStamp(col,id,data,apFind(col,id));const r=await u.call(this,col,id,data);apToast();return r}}
function apToast(){if(!S._apSent)return;S._apSent=0;setTimeout(()=>toast(t('ap_sent')),700)}

/* ---------- keeping what waits out of the books ---------- */
function apSplit(){S.apHold=S.apHold||{};S._apSeen=S._apSeen||{};
  for(const col of AP_COLS){const L=S[col];if(!L||L===S._apSeen[col])continue;
    S.apHold[col]=L.filter(x=>!apOk(x));if(S.apHold[col].length)S[col]=L.filter(apOk);S._apSeen[col]=S[col]}
  /* supplier payments wait on their voucher */
  const held=new Set([...(S.apHold.vouchers||[]),...((S.apPend||{}).vouchers||[])].map(v=>v.id)),hk=[...held].sort().join();
  if(S.supInv&&S.supInv!==S._apSeen.supInv)S._apSupRaw=S.supInv;else if(hk===S._apHeldKey)return;
  S._apHeldKey=hk;const L=S._apSupRaw;if(!L)return;
  S.supInv=!(held.size&&L.some(i=>(i.payments||[]).some(p=>held.has(p.voucher))))?L:L.map(i=>{if(!(i.payments||[]).some(p=>held.has(p.voucher)))return i;const pay=i.payments.filter(p=>!held.has(p.voucher));
      const rem=(+i.amount||0)-pay.reduce((s0,p)=>s0+(+p.amount||0),0);return Object.assign({},i,{payments:pay,status:rem>0.001?'open':'paid'})});
  S._apSeen.supInv=S.supInv}
{const _r=render;render=function(){try{apSplit()}catch(e){}return _r.apply(this,arguments)}}
const apAll=col=>{const seen=new Set(),out=[];for(const x of [...((S.apHold||{})[col]||[]),...((S.apPend||{})[col]||[]),...(S[col]||[])])if(x&&!seen.has(x.id)){seen.add(x.id);out.push(x)}return out};
const apWaiting=()=>AP_COLS.flatMap(col=>apAll(col).filter(x=>apSt(x)==='pending').map(x=>({col,x})));
function apBadge(){const L=apWaiting().filter(({x})=>apCanDo(x)&&(!apIsGM()||S.role!=='dash'||x.ap.lvl===2||apEscalated(x)));
  return L.length?{b:L.length,late:L.some(({x})=>apAgeDays(x.ap)>=2)}:0}

/* ---------- the page ---------- */
const apDesc=(col,x)=>col==='vouchers'?(x.payee||x.purpose||'')+(x.no?' · #'+x.no:''):col==='expenses'?t('ec_'+(x.cat||'other'))+(x.payee?' · '+x.payee:'')+(x.place?' · '+placeL(x.place):''):((typeof empById==='function'&&(empById(x.emp)||{}).name)||x.empName||x.emp||'');
function approvalsView(){const f=S.apF||'wait',{t1,t2}=apCfg();
  const all=AP_COLS.flatMap(col=>apAll(col).filter(x=>x.ap).map(x=>({col,x})));
  const L=all.filter(({x})=>f==='wait'?apSt(x)==='pending':f==='mine'?x.ap.by===apMe():f==='rej'?apSt(x)==='rej':apSt(x)==='ok').sort((a,b)=>String(b.x.ap.at).localeCompare(String(a.x.ap.at)));
  const n=k=>all.filter(({x})=>k==='wait'?apSt(x)==='pending':k==='mine'?x.ap.by===apMe()&&apSt(x)==='pending':false).length;
  return`<h2>${t('tab_approvals')}</h2><p class="hint">${esc(t('ap_hint',{a:sar(t1),b:sar(t2)}))}</p>
  ${apIsGM()?`<div class="box" style="margin-bottom:10px"><b>${t('ap_limits')}</b><div class="row" style="gap:10px;flex-wrap:wrap;margin-top:8px">
    <label class="hint">${t('ap_t1')} <input class="field num" id="apT1" inputmode="decimal" dir="ltr" style="width:110px" value="${t1}"></label>
    <label class="hint">${t('ap_t2')} <input class="field num" id="apT2" inputmode="decimal" dir="ltr" style="width:110px" value="${t2}"></label>
    <button class="btn btn-ghost rp-btn" data-act="apCfgSave">${t('waSave')}</button></div></div>`:''}
  <div class="filters">${[['wait','ap_f_wait'],['mine','ap_f_mine'],['ok','ap_f_ok'],['rej','ap_f_rej']].map(([k,l])=>`<button class="chip" aria-pressed="${f===k}" data-act="apF" data-k="${k}">${esc(t(l))}${n(k)?` <span class="c num">(${n(k)})</span>`:''}</button>`).join('')}</div>
  <div class="list">${L.length?L.map(({col,x})=>{const a=x.ap,can=apCanDo(x),esc8=apEscalated(x);
    return`<div class="oc ap-row"><span style="flex:1;min-width:0"><span class="t">${esc(t('ap_k_'+col))} — <b class="num">${esc(sar(+x.amount||0))}</b> ${t('sar')}</span>
      <span class="s">${esc(apDesc(col,x))} · ${esc(x.date||'')}</span>
      <span class="s">${esc(t('ap_by',{n:a.byName||a.by||''}))} · ${esc(when(a.at))} · ${esc(t(a.lvl===2?'ap_lvl2':'ap_lvl1'))}${esc8?` <span class="tag">${esc(t('ap_up'))}</span>`:''}</span>
      ${a.okBy?`<span class="s">${esc(t(a.st==='rej'?'ap_rejBy':'ap_okBy',{n:a.okName||a.okBy}))} · ${esc(when(a.okAt))}${a.note?' — '+esc(a.note):''}</span>`:''}</span>
      <span class="side" style="gap:6px;flex-wrap:wrap">${can?`<button class="btn btn-sun rp-btn" data-act="apOk" data-col="${col}" data-id="${esc(x.id)}">${t('ap_approve')}</button><button class="btn btn-ghost rp-btn" data-act="apRej" data-col="${col}" data-id="${esc(x.id)}">${t('ap_reject')}</button>`
        :`<span class="pill ${a.st==='ok'?'ms-done':a.st==='rej'?'ms-open':'ms-progress'}">${esc(t('ap_st_'+a.st))}</span>`}</span></div>`}).join('')
    :`<div class="empty">${esc(t('ap_none'))}</div>`}</div>`}
Object.assign(A,{
  apF(el){S.apF=el.dataset.k;render()},
  apOk(el){apDecide(el.dataset.col,el.dataset.id,'ok','')},
  apRej(el){const note=(window.prompt?window.prompt(t('ap_why'))||'':'').trim();if(!note){toast(t('ap_whyNeed'));return}apDecide(el.dataset.col,el.dataset.id,'rej',note)},
  apCfgSave(){if(!apIsGM())return;const t1=num((document.getElementById('apT1')||{}).value),t2=num((document.getElementById('apT2')||{}).value);
    if(!(t1>0)||!(t2>t1)){toast(t('ap_limitsBad'));return}
    guard(async()=>{const v={t1,t2,by:S.userName||roleL('owner'),at:nowIso()};if(S.fb)await db.doc('config/approvals').set(v);else{MEMSET('apcfg',v);S.apCfg=v;render()}},()=>t('st_saved'))}
});
function apDecide(col,id,st,note){const x=apFind(col,id)||((S.apPend||{})[col]||[]).find(y=>y.id===id);if(!x||!apCanDo(x))return;
  const ap=Object.assign({},x.ap,{st,okBy:apMe(),okName:S.userName||roleL(S.realRole||S.role),okAt:nowIso()},note?{note}:{});
  guard(async()=>{await X.upd(col,id,{ap,updatedAt:nowIso()});
    if(st==='rej'&&col==='vouchers'){const inv=(S._apSupRaw||S.supInv||[]).find(i=>(i.payments||[]).some(p=>p.voucher===id));
      if(inv){const raw=inv,pay=(raw.payments||[]).filter(p=>p.voucher!==id),rem=(+raw.amount||0)-pay.reduce((s0,p)=>s0+(+p.amount||0),0);
        await X.upd('supInvoices',inv.id,{payments:pay,status:rem>0.001?'open':'paid',updatedAt:nowIso()})}}},()=>t(st==='ok'?'ap_done':'ap_rejDone'))}
/* ---------- loading the limits, and what waits for the general manager ---------- */
function apLoadDemo(){const c=MEM('apcfg');S.apCfg=c&&!Array.isArray(c)?c:{};S.apPend={};
  if(S.role==='dash'&&apIsGM())AP_COLS.forEach(col=>S.apPend[col]=MEM(col).filter(x=>apSt(x)==='pending'))}
function apStart(u,onErr){S.apPend={};if(!['finance','hr','dash'].includes(S.role)&&!apIsGM())return;
  u.push(db.doc('config/approvals').onSnapshot(s=>{S.apCfg=s.exists?s.data():{};render()},()=>{}));
  if(S.role==='dash'&&apIsGM())AP_COLS.forEach(col=>u.push(db.collection(col).where('ap.st','==','pending').onSnapshot(s=>{S.apPend[col]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr)))}
EXT.tabs.push({k:'approvals',l:'tab_approvals',roles:['finance','dash','hr'],view:approvalsView,badge:apBadge});
if(typeof NAV_ICON!=='undefined')NAV_ICON.approvals='listCheck';

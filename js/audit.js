/* Maskob — financial audit trail (سجل التدقيق المالي).
   Every add, change and delete of financial data (sales, expenses, supplier invoices, vouchers, advances, delivery-app
   transfers, fixed assets, journal entries, payroll, employees' pay and the item costs) is written in the same batch as
   an audit entry: who (account, role, branch), when (server time), what (collection, record) and each changed field
   before and after. firestore.rules refuses such a write unless its audit entry is created in the same batch, and the
   entries can never be changed or deleted. The record carries the id of its latest entry (_aud).
     audit/{id}: {col, doc, op:'add'|'upd'|'del', at (server time), uid, user, name, role, branch, ch:[{f, from, to}]}
   A delete's entry has the id d~{collection}~{record}. Finance and the general manager read the trail. */
const AUD_COLS=['sales','expenses','supInvoices','vouchers','advances','appPays','assets','journal','payroll','employees'];
const audOn=col=>AUD_COLS.includes(col);
const AUD_SKIP=['_aud','updatedAt','at'];
const audShort=v=>{if(v===undefined)return null;let s;try{s=typeof v==='string'?v:JSON.stringify(v)}catch(e){s=String(v)}return s.length>300?s.slice(0,297)+'…':s};
function audDiff(old,next){const o=old||{},n=next||{},ks=[...new Set([...Object.keys(o),...Object.keys(n)])].filter(k=>!AUD_SKIP.includes(k)&&k!=='id');
  const out=[];for(const k of ks){const a=audShort(o[k]),b=audShort(n[k]);if(a!==b)out.push({f:k,from:a,to:b})}return out.slice(0,40)}
function audMerge(old,data){const r=Object.assign({},old);for(const k in data){const a=old[k],b=data[k];r[k]=a&&b&&typeof a==='object'&&typeof b==='object'&&!Array.isArray(a)&&!Array.isArray(b)?Object.assign({},a,b):b}return r}
const audNewId=()=>'A'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function audEntry(col,id,op,ch){return{col,doc:id,op,uid:S.uid||(window.firebase&&firebase.auth&&firebase.auth().currentUser?firebase.auth().currentUser.uid:''),user:S.userId||'',name:S.userName||'',role:S.realRole||S.role||'',branch:S.role==='branch'?(S.branch||''):'',ch}}
/* the write and its audit entry, together (mode: set | update | del) */
async function audWrite(col,id,mode,data,merge){
  const del=mode==='del';
  if(!S.fb){const L=col==='config'?null:MEM(col),old=L?(L.find(x=>x.id===id)||null):null,next=del?null:mode==='update'?Object.assign({},old||{},data):data;
    MEMSET('audit',[Object.assign({id:del?'d~'+col+'~'+id:audNewId(),at:nowIso()},audEntry(col,id,del?'del':old?'upd':'add',audDiff(old,next))),...MEM('audit')].slice(0,3000));return}
  const ref=db.doc(col+'/'+id);let old=null;try{const s=await ref.get();old=s.exists?s.data():null}catch(e){}
  const aid=del?'d~'+col+'~'+id:audNewId(),next=del?null:mode==='update'?Object.assign({},old||{},data):merge?audMerge(old||{},data):data;
  const e=Object.assign(audEntry(col,id,del?'del':old?'upd':'add',audDiff(old,next)),{at:firebase.firestore.FieldValue.serverTimestamp()});
  const bt=db.batch();
  if(del)bt.delete(ref);else{const d2=Object.assign({},data,{_aud:aid});if(mode==='update')bt.update(ref,d2);else if(merge)bt.set(ref,d2,{merge:true});else bt.set(ref,d2)}
  bt.set(db.doc('audit/'+aid),e);await bt.commit()}
/* the store: audited collections go through the audit (the month lock is checked first) */
{const p=X.put,u=X.upd,d=X.del;
  X.put=async function(col,id,data){if(!audOn(col))return p.apply(this,arguments);if(typeof gpCheck==='function')gpCheck(col,id,data,false);
    if(!S.fb){await audWrite(col,id,'set',data);return p.apply(this,arguments)}window.logAct&&logAct('add',col,id);return queue(col+'/'+id,()=>audWrite(col,id,'set',data))};
  X.upd=async function(col,id,data){if(!audOn(col))return u.apply(this,arguments);if(typeof gpCheck==='function')gpCheck(col,id,data,false);
    if(!S.fb){await audWrite(col,id,'update',data);return u.apply(this,arguments)}window.logAct&&logAct('upd',col,id);return queue(col+'/'+id,()=>audWrite(col,id,'update',data))};
  X.del=async function(col,id){if(!audOn(col))return d.apply(this,arguments);if(typeof gpCheck==='function')gpCheck(col,id,null,true);
    if(!S.fb){await audWrite(col,id,'del');return d.apply(this,arguments)}window.logAct&&logAct('del',col,id);return queue(col+'/'+id,()=>audWrite(col,id,'del'))}}

/* ---------- the trail ---------- */
const audAt=x=>x.at&&typeof x.at.toDate==='function'?x.at.toDate().toISOString():String(x.at||'');
const AUD_COL_L={sales:'tab_sales',expenses:'tab_exp',supInvoices:'tab_supinv',vouchers:'tab_vc',advances:'tab_adv',appPays:'tab_apps',assets:'tab_assets',journal:'gl_jr',payroll:'tab_pr',employees:'tab_emps',config:'tab_costs'};
const audColL=c=>{const k=AUD_COL_L[c];const v=k?t(k):c;return v===k?c:v};
function auditView(){const f=S.audF||{},q=String(f.q||'').trim().toLowerCase(),from=f.from||addDays(dayKey(Date.now()),-30),to=f.to||dayKey(Date.now());
  const L=[...(S.audit||[])].map(x=>Object.assign({},x,{when:audAt(x)})).filter(x=>(!f.col||x.col===f.col)&&(!f.op||x.op===f.op)&&x.when.slice(0,10)>=from&&x.when.slice(0,10)<=to
    &&(!q||[x.doc,x.name,x.user,x.role,x.branch,...(x.ch||[]).map(c=>c.f+' '+c.from+' '+c.to)].some(v=>String(v||'').toLowerCase().includes(q)))).sort((a,c)=>c.when.localeCompare(a.when));
  const cols=[...new Set((S.audit||[]).map(x=>x.col))];
  return`<h2>${t('tab_audit')}</h2><p class="hint">${esc(t('au_hint'))}</p>
  <div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:8px"><input class="field" type="date" id="au-from" data-in="auF" data-f="from" value="${esc(from)}" style="width:auto"><input class="field" type="date" id="au-to" data-in="auF" data-f="to" value="${esc(to)}" style="width:auto">
    <select class="field" id="au-col" data-in="auF" data-f="col" style="width:auto"><option value="">${esc(t('au_allCols'))}</option>${cols.map(c=>`<option value="${esc(c)}" ${f.col===c?'selected':''}>${esc(audColL(c))}</option>`).join('')}</select>
    <select class="field" id="au-op" data-in="auF" data-f="op" style="width:auto"><option value="">${esc(t('au_allOps'))}</option>${['add','upd','del'].map(o=>`<option value="${o}" ${f.op===o?'selected':''}>${esc(t('au_op_'+o))}</option>`).join('')}</select>
    <input class="field" id="au-q" data-in="auF" data-f="q" placeholder="${esc(t('au_search'))}" value="${esc(f.q||'')}" style="flex:1;min-width:160px"></div>
  <div class="stats">${kpi(t('au_n'),L.length)}${kpi(t('au_op_del'),L.filter(x=>x.op==='del').length,L.some(x=>x.op==='del')?'warn':'')}${kpi(t('au_people'),new Set(L.map(x=>x.user||x.role+x.branch)).size)}</div>
  ${L.length?`<div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('lg_when')}</th><th>${t('lg_who')}</th><th>${t('au_rec')}</th><th>${t('au_what')}</th><th>${t('au_changes')}</th></tr></thead><tbody>
    ${L.slice(0,300).map(x=>`<tr><td class="num" style="white-space:nowrap">${esc(when(x.when))}</td><td><b>${esc(x.name||roleL(x.role==='dash'?'owner':x.role))}</b><div class="hint">${esc(roleL(x.role==='dash'?'owner':x.role))}${x.branch?' · '+esc(x.branch):''}</div></td>
      <td>${esc(audColL(x.col))}<div class="hint num" dir="ltr">${esc(x.doc)}</div></td><td><span class="pill ${x.op==='del'?'li-expired':x.op==='add'?'ms-done':'ms-progress'}">${esc(t('au_op_'+x.op))}</span></td>
      <td>${(x.ch||[]).slice(0,8).map(c=>`<div class="hint"><b>${esc(c.f)}</b>: <span class="mis">${esc(c.from==null?'—':c.from)}</span> ← <span>${esc(c.to==null?'—':c.to)}</span></div>`).join('')}${(x.ch||[]).length>8?`<div class="hint">+${(x.ch||[]).length-8}</div>`:''}</td></tr>`).join('')}</tbody></table></div>${L.length>300?`<p class="hint">${esc(t('au_more',{n:L.length-300}))}</p>`:''}`:`<div class="empty">${esc(t('au_none'))}</div>`}`}
document.addEventListener('change',ev=>{const el=ev.target;if(el&&el.dataset&&el.dataset.in==='auF'){(S.audF||(S.audF={}))[el.dataset.f]=el.value;render()}});
document.addEventListener('input',ev=>{const el=ev.target;if(el&&el.id==='au-q'){(S.audF||(S.audF={})).q=el.value;clearTimeout(S._auT);S._auT=setTimeout(()=>{render();const f=document.getElementById('au-q');if(f){f.focus();f.setSelectionRange(f.value.length,f.value.length)}},300)}});
function auLoadDemo(){S.audit=['finance','dash'].includes(S.role)?MEM('audit'):[]}
function auStart(u,onErr){if(!['finance','dash'].includes(S.role))return;const since=new Date();since.setMonth(since.getMonth()-3);
  u.push(db.collection('audit').where('at','>=',since).orderBy('at','desc').limit(3000).onSnapshot(s=>{S.audit=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr))}
EXT.tabs.push({k:'audit',l:'tab_audit',roles:['finance','dash'],g:'money',view:auditView});
if(typeof NAV_MAP!=='undefined')NAV_MAP.finance.audit='money';
if(typeof NAV_ICON!=='undefined')NAV_ICON.audit='shield';

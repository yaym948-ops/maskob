/* Maskob — what each employee may use, set by the branch (صلاحيات الموظفين).
   The branch chooses, for each of its employees with a self-service sign-in, which of their own pages they see
   (payslips, leave, advances, attendance, reviews) and which branch tasks they may do from their own sign-in: the daily
   checklist, recording waste, the stock count and production. firestore.rules lets an employee touch the branch's data
   only for the tasks granted.
     empPerm/{emp}: {branch, self:[keys], tasks:[keys], at, by}   (no record: every own page, no task) */
const EP_SELF=['mySlips','myLeave','myAdv','myAtt','myRev'];
const EP_TASKS=['checks','waste','count','prod'];
const EP_TAB={checks:'eChecks',waste:'eWaste',count:'eCount',prod:'eProd'};
const epOf=id=>(S.empPerms||[]).find(x=>x.id===id)||null;
const epMine=()=>S.myPerm||null;
const epSelfOk=k=>{const p=epMine();return!p||!Array.isArray(p.self)||p.self.includes(k)};
const epTaskOk=k=>{const p=epMine();return!!(p&&Array.isArray(p.tasks)&&p.tasks.includes(k)&&p.branch)};
const epTaskL={checks:'tab_checks',waste:'wz_add',count:'tab_count',prod:'tab_prod'};
/* ---------- the branch page ---------- */
function epView(){const P=typeof atPeople==='function'?atPeople(S.branch):[];
  return`<h2>${t('tab_empPerm')}</h2><p class="hint">${esc(t('ep_hint'))}</p>
  <div class="list">${P.length?P.map(p=>{const x=epOf(p.id),self=x&&Array.isArray(x.self)?x.self:EP_SELF,tasks=x&&Array.isArray(x.tasks)?x.tasks:[];
    return`<div class="box" style="margin-bottom:8px"><b>${esc(p.name)}</b>
      <div class="hint" style="margin-top:6px">${esc(t('ep_self'))}</div><div class="mg-chips">${EP_SELF.map(k=>`<button class="chip" aria-pressed="${self.includes(k)}" data-act="epTog" data-id="${esc(p.id)}" data-g="self" data-k="${k}">${esc(t('tab_'+k))}</button>`).join('')}</div>
      <div class="hint" style="margin-top:6px">${esc(t('ep_tasks'))}</div><div class="mg-chips">${EP_TASKS.map(k=>`<button class="chip" aria-pressed="${tasks.includes(k)}" data-act="epTog" data-id="${esc(p.id)}" data-g="tasks" data-k="${k}">${esc(t(epTaskL[k]))}</button>`).join('')}</div></div>`}).join(''):`<div class="empty">${esc(t('rv_noStaff'))}</div>`}</div>`}
A.epTog=function(el){const id=el.dataset.id,g=el.dataset.g,k=el.dataset.k,x=epOf(id)||{},self=Array.isArray(x.self)?x.self:EP_SELF.slice(),tasks=Array.isArray(x.tasks)?x.tasks:[];
  const L=g==='self'?self:tasks,nx=L.includes(k)?L.filter(v=>v!==k):[...L,k];
  const data={branch:S.branch,self:g==='self'?nx:self,tasks:g==='tasks'?nx:tasks,at:nowIso(),by:S.userName||roleL(S.realRole||S.role)};
  guard(async()=>{await X.put('empPerm',id,data);if(!S.fb)epLoadDemo()},()=>t('st_saved'))};
/* ---------- the employee: own pages as allowed, and the granted tasks ---------- */
{const _t=tabsFor;tabsFor=function(){const L=_t();if(S.role!=='emp')return L;return L.filter(x=>!EP_SELF.includes(x.k)||epSelfOk(x.k))}}
function epWasteView(){return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('wz_add')}</h2><button class="btn btn-sun" data-act="invWaste">+ ${t('wz_add')}</button></div>${typeof wzRecent==='function'?wzRecent():''}`}
EXT.tabs.push({k:'empPerm',l:'tab_empPerm',roles:['branch'],g:'fol',view:epView},
  {k:'eChecks',l:'tab_checks',roles:['emp'],view:()=>checksView(),when:()=>epTaskOk('checks')},
  {k:'eWaste',l:'wz_add',roles:['emp'],view:epWasteView,when:()=>epTaskOk('waste')},
  {k:'eCount',l:'tab_count',roles:['emp'],view:()=>invCountView(),when:()=>epTaskOk('count')},
  {k:'eProd',l:'tab_prod',roles:['emp'],view:()=>invProdView(),when:()=>epTaskOk('prod')});
if(typeof NAV_ICON!=='undefined')Object.assign(NAV_ICON,{empPerm:'userCheck',eChecks:'listCheck',eWaste:'trash',eCount:'listCheck',eProd:'flask'});
/* ---------- data ---------- */
function epLoadDemo(){const r=S.role;
  if(r==='branch'){S.empPerms=MEM('empPerm').filter(x=>x.branch===S.branch);return}
  if(r!=='emp')return;const p=MEM('empPerm').find(x=>x.id===S.myEmpId)||null;S.myPerm=p;
  if(p&&p.branch&&(p.tasks||[]).length){const b=p.branch,mine=c=>MEM(c).filter(x=>x.branch===b);S.branch=b;
    const bs=MEM('bstock');S.bstock=bs&&!Array.isArray(bs)?{[b]:bs[b]||{}}:{};S.bmoves=mine('bmoves');S.prods=mine('prods');S.bcounts=mine('bcounts');S.checks=mine('checks');
    S.recipes=MEM('recipes');S.invItems=MEM('invItems');const u=MEM('invUnits');S.invUnits=u&&!Array.isArray(u)?u:{};S.checklist=MEM('checklist')}}
function epStart(u,onErr){const r=S.role,list=(q,key,uu)=>(uu||u).push(q.onSnapshot(s=>{S[key]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  if(r==='branch'){list(db.collection('empPerm').where('branch','==',S.branch),'empPerms');return}
  if(r!=='emp')return;S._epU=[];u.push(()=>{(S._epU||[]).forEach(f=>{try{f()}catch(e){}});S._epU=[];S._epFor=''});
  const watch=()=>{const id=S.myEmpId;if(!id||S._epWatch===id)return;S._epWatch=id;
    u.push(db.doc('empPerm/'+id).onSnapshot(s=>{S.myPerm=s.exists?s.data():null;const p=S.myPerm,key=p&&p.branch&&(p.tasks||[]).length?p.branch+'|'+p.tasks.join(','):'';
      if(key!==S._epFor){(S._epU||[]).forEach(f=>{try{f()}catch(e){}});S._epU=[];S._epFor=key;
        if(key){const b=p.branch,T=p.tasks;S.branch=b;
          if(T.some(k=>k!=='checks')){S._epU.push(db.doc('bstock/'+b).onSnapshot(x=>{S.bstock={[b]:x.exists?(x.data().items||{}):{}};render()},onErr));
            list(db.collection('bmoves').where('branch','==',b),'bmoves',S._epU);list(db.collection('recipes'),'recipes',S._epU);list(db.collection('invItems'),'invItems',S._epU);
            S._epU.push(db.doc('config/invUnits').onSnapshot(x=>{S.invUnits=x.exists?x.data():{};render()},onErr))}
          if(T.includes('prod'))list(db.collection('prods').where('branch','==',b),'prods',S._epU);
          if(T.includes('count'))list(db.collection('bcounts').where('branch','==',b),'bcounts',S._epU);
          if(T.includes('checks')){list(db.collection('checks').where('branch','==',b),'checks',S._epU);S._epU.push(db.doc('config/checklist').onSnapshot(x=>{S.checklist=x.exists?(x.data().items||[]):[];render()},onErr))}}}
      render()},onErr))};
  watch();const iv=setInterval(watch,1500);u.push(()=>clearInterval(iv))}

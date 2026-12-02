/* Maskob — each department's sub-users (مستخدمو القسم).
   The system admin sees each department in its own settings tab (its shared code, its personal accounts, add one and
   mark a department lead). A department's lead — whoever signs in with the department's shared code, or an account
   the admin marked as lead — keeps the department's other accounts from a page of its own: name, a generated code
   shown once, the pages each one sees, on or off. firestore.rules lets a lead touch only non-lead accounts of its own
   department. */
const DU_DEPTS=['manager','warehouse','hr','finance','marketing','purchasing','central'];
const duCanLead=()=>DU_DEPTS.includes(S.role)&&(S.realRole==='owner'||!S.userId||!!S.myLead);
const duList=role=>(S.role==='admin'?(S.users||[]):(S.deptUsers||[])).filter(u=>u.role===role).sort((a,c)=>(+(c.active!==false)-+(a.active!==false))||String(a.name).localeCompare(String(c.name),'ar'));
const duPages=u=>u.pages&&u.pages.length?t('du_pages',{n:u.pages.length}):t('du_allPages');
/* the list inside a department's settings tab (admin) or its own page (lead) */
function deptUsersBlock(role){const L=duList(role),adm=S.role==='admin';
  return`<div class="row" style="justify-content:space-between;margin-top:14px"><h3 style="margin:0">${esc(role==='branch'?t('set_brUsers'):t('du_title'))}</h3><button class="btn btn-sun" data-act="${adm?'usNewRole':'duNew'}" data-k="${esc(role)}">+ ${t('du_add')}</button></div>
  <p class="hint">${esc(t('du_hint'))}</p>
  <div class="list">${L.length?L.map(u=>`<button class="oc ${u.active===false?'cat-off':''}" data-act="${adm?'usOpen':'duOpen'}" data-id="${esc(u.id)}"><span style="flex:1;min-width:0"><span class="t">${esc(u.name)}${u.lead?` <span class="tag">${esc(t('du_lead'))}</span>`:''}</span><span class="s">${esc(u.role==='branch'?(u.branch||''):duPages(u))}</span></span>
    <span class="side">${u.active===false?`<span class="pill ms-open">${t('cat_off')}</span>`:`<span class="pill ms-done">${t('es_active')}</span>`}</span></button>`).join(''):`<div class="empty">${esc(t('du_none'))}</div>`}</div>`}
function duView(){return`<h2>${t('du_title')} — ${esc(roleL(S.role))}</h2>`+deptUsersBlock(S.role)}
function duSheet(){const d=S.hrDraft||{},isNew=S.duOpen==='new',code=S.duCode;
  const body=`<div class="sl-grid hr-grid">${hrIn('name',t('us_name'))}</div>
    ${code?`<div class="note-bar" style="margin:8px 0">${esc(t('du_codeIs'))} <b class="num" dir="ltr" style="letter-spacing:.3em;font-size:1.2em">${esc(code)}</b></div>`:''}
    ${isNew?'':`<div class="row" style="gap:6px;margin:8px 0"><button class="btn btn-ghost rp-btn" data-act="duCode">${t('du_newCode')}</button></div><div class="kind" style="margin-top:8px">${[['on','es_active'],['off','cat_off']].map(([k,l])=>`<button aria-pressed="${(d.active===false?'off':'on')===k}" data-act="duActive" data-k="${k}">${esc(t(l))}</button>`).join('')}</div>`}
    ${typeof aclBlock==='function'?aclBlock(d):''}`;
  return hrSheetWrap(isNew?t('du_add'):(d.name||''),body,`${isNew?'':`<button class="btn btn-bad" data-act="duDel">${S.confirm==='duDel'?t('li_delConfirm'):t('del')}</button>`}<span class="spacer"></span><button class="btn btn-sun" data-act="duSave" ${S.busy?'disabled':''}>${t('waSave')}</button>`)}
async function duCodeFree(v){if(await findLocal(v))return false;if(!S.fb)return true;try{const s=await db.doc('codes/'+await hashPin('u',v)).get();return!s.exists}catch(e){return false}}
async function duNewCode(){for(let i=0;i<30;i++){const v=genDigits(Math.min(6,codeLenSet()||6));if(v[0]==='0'||genWeak(v))continue;if(await duCodeFree(v))return v}return null}
Object.assign(A,{
  setTab(el){S.setTab=el.dataset.k;render()},
  usNewRole(el){A.usNew();if(S.hrDraft){S.hrDraft.role=el.dataset.k;if(el.dataset.k!=='branch')S.hrDraft.branch=''}render()},
  usLead(){const d=S.hrDraft;if(!d)return;d.lead=!d.lead;render()},
  duNew(){S.duOpen='new';S.confirm=null;S.duCode='';S.hrDraft={name:'',role:S.role,active:true,pages:[],branches:[]};render()},
  duOpen(el){const u=(S.deptUsers||[]).find(x=>x.id===el.dataset.id);if(!u)return;S.duOpen=u.id;S.confirm=null;S.duCode='';S.hrDraft=Object.assign({},u);render()},
  duActive(el){if(S.hrDraft){S.hrDraft.active=el.dataset.k!=='off';render()}},
  async duCode(){const v=await duNewCode();if(!v){toast(t('gen_fail'));return}S.duCode=v;S.duPin=v;render()},
  async duSave(){const d=S.hrDraft||{},name=String(d.name||'').trim();if(!name){toast(t('hr_needName'));return}
    const isNew=S.duOpen==='new',id=isNew?'U-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6):S.duOpen,old=(S.deptUsers||[]).find(x=>x.id===id)||{};
    let pin=S.duPin||'';if(isNew&&!pin){pin=await duNewCode();if(!pin){toast(t('gen_fail'));return}S.duCode=pin}
    const h=pin?await hashPin('u',pin):old.h,active=d.active!==false,tm=nowIso();
    const data={name,role:S.role,branch:'',h,active,lead:false,pages:Array.isArray(d.pages)?d.pages:[],branches:Array.isArray(d.branches)?d.branches:[],createdAt:old.createdAt||tm,updatedAt:tm};
    guard(async()=>{await X.put('users',id,data);
      if(S.fb){if(old.h&&(old.h!==h||!active))await db.doc('codes/'+old.h).delete().catch(()=>{});if(active)await db.doc('codes/'+h).set({role:S.role,branch:'',user:id,name,pages:data.pages,branches:data.branches})}
      S.duPin='';if(isNew){S.duOpen=id;S.hrDraft=Object.assign({},data,{id})}if(!S.fb)duLoadDemo()},()=>t('du_saved'))},
  duDel(){const id=S.duOpen,u=(S.deptUsers||[]).find(x=>x.id===id);if(!u)return;if(S.confirm!=='duDel'){S.confirm='duDel';render();return}
    guard(async()=>{await X.del('users',id);if(S.fb&&u.h)await db.doc('codes/'+u.h).delete().catch(()=>{});S.duOpen=null;S.confirm=null;S.hrDraft=null;if(!S.fb)duLoadDemo()},()=>t('li_deleted'))}
});
/* the admin's account sheet: mark a department lead */
if(typeof userSheet==='function'){const _us=userSheet;userSheet=function(){const h=_us(),d=S.hrDraft||{};if(!DU_DEPTS.includes(d.role))return h;
  const blk=`<div class="box" style="margin-top:10px"><label class="row" style="gap:8px"><input type="checkbox" ${d.lead?'checked':''} data-act="usLead" style="width:20px;height:20px"><b>${esc(t('du_lead'))}</b></label><p class="hint">${esc(t('du_leadHint'))}</p></div>`;
  const i=h.lastIndexOf('<div class="sh-foot">');return i<0?h:h.slice(0,i).replace(/<\/div>$/,'')+blk+'</div>'+h.slice(i)}}
/* data */
function duLoadDemo(){if(DU_DEPTS.includes(S.role)){S.deptUsers=MEM('users').filter(u=>u.role===S.role&&!u.lead);const me=MEM('users').find(u=>u.id===S.userId);S.myLead=!!(me&&me.lead)}else S.deptUsers=[]}
function duStart(u,onErr){if(!DU_DEPTS.includes(S.role))return;
  if(S.userId&&S.realRole!=='owner')u.push(db.doc('users/'+S.userId).onSnapshot(s=>{const was=S.myLead;S.myLead=!!(s.exists&&s.data().lead);if(S.myLead&&!was)duListen(u,onErr);render()},()=>{}));
  else duListen(u,onErr)}
function duListen(u,onErr){if(S._duOn===S.role)return;S._duOn=S.role;u.push(()=>{S._duOn=null});u.push(db.collection('users').where('role','==',S.role).where('lead','==',false).onSnapshot(s=>{S.deptUsers=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr))}
EXT.tabs.push({k:'deptUsers',l:'du_title',roles:DU_DEPTS,view:duView,when:duCanLead});
EXT.sheets.push(()=>S.duOpen?duSheet():'');
EXT.close.push(()=>{S.duOpen=null;S.duCode='';S.duPin=''});
if(typeof NAV_ICON!=='undefined')NAV_ICON.deptUsers='users';
if(typeof NAV_MAP!=='undefined'){NAV_MAP.finance.deptUsers='money';NAV_MAP.manager.deptUsers='fol'}

/* the users page (system admin): all accounts, or one department / the branches with its accounts, lead and add */
if(typeof usersView==='function'){const _uv=usersView;usersView=function(){const tb=S.usTab||'',roles=[...DEPTS.filter(k=>k!=='admin'),'branch','owner','admin'];
  const bar=`<div class="filters set-tabs" style="margin-bottom:12px"><button class="chip" aria-pressed="${!tb}" data-act="usTab" data-k="">${esc(t('f_all'))}</button>${roles.map(k=>`<button class="chip" aria-pressed="${tb===k}" data-act="usTab" data-k="${k}">${esc(k==='branch'?t('set_brUsers'):roleL(k))} <span class="hint num">${(S.users||[]).filter(u=>u.role===k).length}</span></button>`).join('')}</div>`;
  return bar+(tb?`<h2>${esc(tb==='branch'?t('set_brUsers'):roleL(tb))}</h2>`+deptUsersBlock(tb):_uv())}}
A.usTab=el=>{S.usTab=el.dataset.k;render()};

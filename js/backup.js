/* Maskob — weekly backup of all the records, for the general manager (the only account allowed to read everything;
   the system admin has no access to money or staff data, and that was not widened). On the free plan nothing runs on a
   server, so the copy downloads when the general manager opens the app and the last one is 7 days old or more.
   Photos and attached files are not in it. Sign-in codes and accounts are never included.
   config/backup: {at, by, docs} */
const BK_DAYS=7;
const BK_COLS=['orders','sales','targets','maintenance','checks','stock','stockMoves','employees','leaves','custody','advances','licenses','payroll','vouchers','forms','leaveReqs','staff','shifts',
  'expenses','supInvoices','suppliers','appPays','assets','products','recipes','invItems','bstock','bmoves','prods','bcounts','transfers','visits','pm','vehicles','pos','psales','fsales','posOrders','posShifts','journal','appInv','ads','slips','selfReq','reviews','ckItems','ckstock','ckBatches','ckSupply','ckOrders','exp','purReq','att','meet','content','ws','periods','glp','yclose','bankSt',
  'obligations','closes','menuOff','bprinters','archive','archiveSecs','mail','content','ads','mkPlans'];
const BK_CONFIG=['catalog','company','costs','finance','hr','checklist','menuCats','invUnits','payMethods','posCfg','supList','foodicsMap','contact','mkOcc','mkUtm'];
/* the archive's rules let each department read only its own documents, so a whole-collection read is refused even
   for the general manager: the archive is read one department at a time, its section names one document at a time */
const BK_ARC=['hr','ops','fin'];
const bkOwner=()=>S.realRole==='owner';
const bkAuto=()=>LS.get('mk.bkAuto',true)!==false;
const bkLast=()=>((S.backup||{}).at)||LS.get('mk.bkAt','')||'';
const bkDue=()=>{const a=bkLast();return!a||Date.now()-new Date(a)>=BK_DAYS*864e5};
async function bkCollect(){const out={app:'maskob',at:nowIso(),by:S.userName||'',collections:{},config:{},failed:[]};let n=0;
  for(const c of BK_COLS){try{
      if(S.fb&&c==='archive'){const ss=await Promise.all(BK_ARC.map(d=>db.collection('archive').where('dept','==',d).get()));out.collections[c]=[].concat(...ss.map(s=>s.docs.map(d=>Object.assign({id:d.id},d.data()))))}
      else if(S.fb&&c==='archiveSecs'){const ss=await Promise.all(BK_ARC.map(d=>db.doc('archiveSecs/'+d).get()));out.collections[c]=ss.filter(s=>s.exists).map(s=>Object.assign({id:s.id},s.data()))}
      else if(S.fb){const s=await db.collection(c).get();out.collections[c]=s.docs.map(d=>Object.assign({id:d.id},d.data()))}
      else out.collections[c]=MEM(c);
      n+=(out.collections[c]||[]).length||0}catch(e){out.failed.push(c)}}
  if(S.fb)for(const k of BK_CONFIG){try{const s=await db.doc('config/'+k).get();if(s.exists)out.config[k]=s.data()}catch(e){out.failed.push('config/'+k)}}
  out.docs=n;return out}
function bkDownload(data){const name='maskob-backup-'+dayKey(Date.now())+'.json',a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  a.href=url;a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(url)},2000);return name}
async function bkRun(){if(S.bkBusy||!bkOwner())return;S.bkBusy=true;render();
  try{const data=await bkCollect();bkDownload(data);LS.set('mk.bkAt',data.at);S.backup={at:data.at,by:data.by,docs:data.docs,failed:data.failed};
    if(S.fb)await db.doc('config/backup').set({at:data.at,by:data.by,docs:data.docs}).catch(()=>{});
    toast(data.failed.length?t('bk_partial',{n:data.failed.length}):t('bk_done',{n:data.docs}))}
  catch(e){toast(t('saveFail'))}
  S.bkBusy=false;render()}
/* once a session, after the live data had time to arrive */
function bkMaybe(){if(S._bkChecked||!bkOwner()||!S.fb)return;S._bkChecked=true;
  setTimeout(async()=>{try{const s=await db.doc('config/backup').get();if(s.exists)S.backup=s.data()}catch(e){}if(bkOwner()&&bkAuto()&&bkDue())bkRun();else render()},8000)}
function bkCard(){if(!bkOwner())return'';const last=bkLast();bkMaybe();
  return`<div class="box bk-card"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${t('bk_title')}</b><span class="pill ${bkDue()?'ms-open':'ms-done'}">${esc(last?t('bk_last',{d:when(last)}):t('bk_never'))}</span></div>
    <p class="hint">${esc(t('bk_hint'))}</p><div class="row" style="gap:10px;flex-wrap:wrap"><button class="btn btn-navy rp-btn" data-act="bkNow" ${S.bkBusy?'disabled':''}>${esc(t(S.bkBusy?'bk_busy':'bk_now'))}</button>
    <label class="row" style="gap:6px"><input type="checkbox" id="bkAuto" ${bkAuto()?'checked':''} style="width:18px;height:18px"><span class="hint">${esc(t('bk_autoL'))}</span></label></div></div>`}
A.bkNow=()=>bkRun();
document.addEventListener('change',ev=>{if(ev.target.id==='bkAuto')LS.set('mk.bkAuto',ev.target.checked)});

/* the general manager's dashboard shows the backup */
if(typeof dashboardView==='function'){const _bkDash=dashboardView;dashboardView=function(){return _bkDash()+bkCard()}}

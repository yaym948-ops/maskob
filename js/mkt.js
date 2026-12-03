/* Maskob — ideas board batch 7: marketing and the shared workspace.
   - Content plan (جدولة المحتوى): posts, reels, stories, ads and offers on a monthly calendar by channel, from idea to
     published, with the caption, budget, link and results (reach, clicks, orders).
       content/{id}: {title, channel, kind, date, time, branch, caption, status:'idea'|'ready'|'scheduled'|'published', link,
                      budget, reach, clicks, orders, photos, by, at, updatedAt}
   - Marketing analysis (التحليلات التسويقية): sales, invoices and average ticket by month (12 months) and branch, by day of
     the week and by hour (cashier orders), the delivery-app share, and each published campaign's effect: average daily
     sales in the 7 days after it against the 7 days before, with cost per reach and per order.
   - Shared workspace (مساحة العمل المشتركة): notes and tasks between departments — a task goes to a department, moves
     from open to in progress to done, and everyone involved can comment.
       ws/{id}: {kind:'note'|'task', title, body, from (role), fromName, to (role or 'all'), due, status:'open'|'doing'|'done',
                 comments:[{by, role, text, at}], at, updatedAt}
   Marketing pages belong to operations and the general manager; a marketing user is an operations user limited to them. */
const CT_CH=['instagram','tiktok','snapchat','x','whatsapp','google','other'];
const CT_KIND=['post','reel','story','ad','offer'];
const CT_ST=['idea','ready','scheduled','published'];
const ctList=()=>S.contents||[];
function contentView(){const mk=S.ctMonth||monthKey(Date.now()),mgr=S.role==='marketing',L=ctList().filter(c=>String(c.date).startsWith(mk)),today=dayKey(Date.now());
  const [y,m]=mk.split('-').map(Number),first=new Date(y,m-1,1).getDay(),n=daysInMonth(mk),cells=[];for(let i=0;i<first;i++)cells.push('');for(let d=1;d<=n;d++)cells.push(mk+'-'+String(d).padStart(2,'0'));
  const wd=[0,1,2,3,4,5,6].map(i=>{try{return new Date(2024,8,1+i).toLocaleDateString(LOCALE[LANG],{weekday:'short'})}catch(e){return i}});
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_content')}</h2><div class="row" style="gap:8px"><input class="field" type="month" id="ctMonth" value="${esc(mk)}" style="width:auto">${mgr?`<button class="btn btn-sun" data-act="ctNew">+ ${t('ct_new')}</button>`:''}</div></div>
  <p class="hint">${esc(t('ct_hint'))}</p>
  <div class="stats">${CT_ST.map(s=>kpi(t('ct_s_'+s),L.filter(c=>c.status===s).length)).join('')}${kpi(t('ct_budget'),sar2(L.reduce((s0,c)=>s0+(+c.budget||0),0)))}</div>
  <div class="scroll"><table class="tbl ct-cal"><thead><tr>${wd.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>
  ${Array.from({length:Math.ceil(cells.length/7)},(_,r)=>`<tr>${cells.slice(r*7,r*7+7).concat(Array(7).fill('')).slice(0,7).map(d=>`<td style="vertical-align:top;min-width:90px;${d===today?'outline:2px solid var(--sun,#f5b400);':''}">${d?`<div class="hint num">${+d.slice(8)}</div>${L.filter(c=>c.date===d).map(c=>`<button class="tag" data-act="ctOpen" data-id="${esc(c.id)}" style="display:block;margin:2px 0;text-align:start;${c.status==='published'?'opacity:.7':''}">${esc(t('ct_ch_'+c.channel))}: ${esc(c.title)}</button>`).join('')}`:''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <div class="list" style="margin-top:10px">${[...L].sort((a,c)=>String(a.date+a.time).localeCompare(String(c.date+c.time))).map(c=>`<button class="oc" data-act="ctOpen" data-id="${esc(c.id)}"><span style="flex:1;min-width:0"><span class="t">${esc(c.title)} <span class="tag">${esc(t('ct_ch_'+c.channel))}</span> <span class="tag">${esc(t('ct_k_'+c.kind))}</span></span><span class="s">${esc(dateLabel(c.date))}${c.time?' · '+esc(c.time):''}${c.branch?' · '+esc(c.branch):''}${+c.budget?' · '+esc(sar2(c.budget))+' '+t('sar'):''}</span></span>
    <span class="side"><span class="pill ${c.status==='published'?'ms-done':c.status==='idea'?'':'ms-progress'}">${esc(t('ct_s_'+c.status))}</span></span></button>`).join('')||`<div class="empty">${esc(t('ct_none'))}</div>`}</div>`}
function ctSheet(){const isNew=S.ctOpen==='new',c=isNew?null:ctList().find(x=>x.id===S.ctOpen);if(!isNew&&!c)return'';const d=S.hrDraft||{},mgr=S.role==='marketing';
  if(!mgr){const body=`<div class="box"><b>${esc(c.title)}</b><div class="hint">${esc(t('ct_ch_'+c.channel))} · ${esc(t('ct_k_'+c.kind))} · ${esc(dateLabel(c.date))} · ${esc(t('ct_s_'+c.status))}</div>${c.caption?`<p style="white-space:pre-wrap">${esc(c.caption)}</p>`:''}${c.link?`<div dir="ltr"><a href="${esc(c.link)}" target="_blank" rel="noopener">${esc(c.link)}</a></div>`:''}</div>${typeof phBlock==='function'&&c.photos?phBlock('content',c.id,{readOnly:true,title:'ct_media'}):''}`;return hrSheetWrap(t('tab_content'),body,'')}
  const body=`<div class="sl-grid hr-grid">${hrIn('title',t('mt_title'))}${hrSel('channel',t('ct_channel'),CT_CH.map(k=>[k,t('ct_ch_'+k)]))}${hrSel('kind',t('mt_kind'),CT_KIND.map(k=>[k,t('ct_k_'+k)]))}${hrSel('status',t('ai_st'),CT_ST.map(k=>[k,t('ct_s_'+k)]))}
      ${hrIn('date',t('sl_day'),'date')}${hrIn('time',t('mt_time'),'time')}${hrSel('branch',t('r_branch'),[['',t('mt_allBr')],...(S.branches||[]).map(b=>[b,b])])}${hrIn('budget',t('ct_budget'),'number')}</div>
    <label style="display:block;margin-top:8px"><span class="hint">${t('ct_caption')}</span><textarea class="field" id="hr-caption" rows="4" dir="auto" data-in="hrF" data-f="caption">${esc(d.caption||'')}</textarea></label>
    <div class="sl-grid hr-grid" style="margin-top:8px">${hrIn('link',t('ct_link'),'text','dir="ltr"')}${hrIn('reach',t('ct_reach'),'number')}${hrIn('clicks',t('ct_clicks'),'number')}${hrIn('orders',t('ct_orders'),'number')}</div>
    ${typeof phBlock==='function'?phBlock('content',isNew?null:c.id,{title:'ct_media'}):''}`;
  return hrSheetWrap(isNew?t('ct_new'):c.title,body,`${isNew?'':`<button class="btn btn-bad" data-act="ctDel">${S.confirm==='ctDel'?t('gl_sure'):t('del')}</button>`}<span class="spacer"></span><button class="btn btn-sun" data-act="ctSave" ${S.busy?'disabled':''}>${t('waSave')}</button>`)}

/* ---------- analysis ---------- */
function mkMonths(n){const out=[];const d=new Date();d.setDate(1);for(let i=n-1;i>=0;i--){const x=new Date(d.getFullYear(),d.getMonth()-i,1);out.push(x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'))}return out}
function mkAvgDaily(b,from,to){const R=(S.sales||[]).filter(r=>r.date>=from&&r.date<=to&&(!b||r.branch===b));const days=new Set(R.map(r=>r.date+'|'+r.branch)).size;return days?R.reduce((s0,r)=>s0+(+r.sales||0),0)/days:null}
function mkCampaigns(){return ctList().filter(c=>c.status==='published'&&isDay(c.date)).map(c=>{const before=mkAvgDaily(c.branch,addDays(c.date,-7),addDays(c.date,-1)),after=mkAvgDaily(c.branch,c.date,addDays(c.date,6));
  const lift=before&&after!=null?Math.round((after-before)/before*1000)/10:null,bud=+c.budget||0;
  return{c,before,after,lift,cpr:bud&&+c.reach?r2p(bud/ +c.reach*1000):null,cpo:bud&&+c.orders?r2p(bud/ +c.orders):null}}).sort((a,b)=>String(b.c.date).localeCompare(String(a.c.date)))}
function mktView(){const b=S.mkBranch||'',M=mkMonths(12),R=(S.sales||[]).filter(r=>!b||r.branch===b);
  const byM=M.map(mk=>{const L=R.filter(r=>String(r.date).startsWith(mk)),s=L.reduce((a,r)=>a+(+r.sales||0),0),i=L.reduce((a,r)=>a+(+r.invoices||0),0),apps=L.reduce((a,r)=>a+(typeof appAmt==='function'&&r.dsr?DSR_APPS.reduce((x,k)=>x+appAmt(r,k),0):0),0);return{mk,s,i,avg:i?s/i:0,app:s?apps/s*100:0}});
  const mx=Math.max(1,...byM.map(x=>x.s));
  const wd=[0,1,2,3,4,5,6].map(k=>{const L=R.filter(r=>isDay(r.date)&&fromKey(r.date).getDay()===k),days=new Set(L.map(r=>r.date+r.branch)).size,s=L.reduce((a,r)=>a+(+r.sales||0),0),i=L.reduce((a,r)=>a+(+r.invoices||0),0);
    let nm=k;try{nm=new Date(2024,8,1+k).toLocaleDateString(LOCALE[LANG],{weekday:'long'})}catch(e){}return{nm,avg:days?s/days:0,tk:i?s/i:0}});const wmx=Math.max(1,...wd.map(x=>x.avg));
  const O=(S.posOrders||[]).filter(o=>o.status!=='void'&&(!b||o.branch===b)),hr=Array.from({length:24},(_,h)=>{const L=O.filter(o=>new Date(o.at).getHours()===h);return{h,n:L.length,s:L.reduce((a,o)=>a+(+o.total||0),0)}}).filter(x=>x.n);const hmx=Math.max(1,...hr.map(x=>x.s));
  const C=mkCampaigns();const bar=(v,m)=>`<div class="cmp-bar"><i style="width:${Math.round(v/m*100)}%"></i></div>`;
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_mktStats')}</h2><select class="field" id="mkBranch" style="width:auto"><option value="">${t('f_all')}</option>${(S.branches||[]).map(x=>`<option ${b===x?'selected':''}>${esc(x)}</option>`).join('')}</select></div>
  ${typeof dataNote==='function'?dataNote():''}
  <div class="rp-sec"><h3>${t('mk_byMonth')}</h3><div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('rp_by_month')}</th><th>${t('rp_sales')}</th><th></th><th>${t('sl_inv')}</th><th>${t('rp_avg')}</th><th>${t('mk_appShare')}</th></tr></thead><tbody>
    ${byM.map(x=>`<tr><td>${esc(x.mk)}</td><td class="n">${sar2(x.s)}</td><td style="min-width:120px">${bar(x.s,mx)}</td><td class="n">${x.i||''}</td><td class="n">${x.avg?sar2(x.avg):''}</td><td class="n">${x.s?Math.round(x.app)+'%':''}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="rp-sec"><h3>${t('mk_byDay')}</h3><div class="cmp">${wd.map(x=>`<div class="cmp-row"><b>${esc(x.nm)}</b>${bar(x.avg,wmx)}<span class="num">${esc(sar2(x.avg))}${x.tk?' · '+esc(t('rp_avg'))+' '+esc(sar2(x.tk)):''}</span></div>`).join('')}</div></div>
  ${hr.length?`<div class="rp-sec"><h3>${t('mk_byHour')}</h3><div class="cmp">${hr.map(x=>`<div class="cmp-row"><b class="num">${String(x.h).padStart(2,'0')}:00</b>${bar(x.s,hmx)}<span class="num">${esc(sar2(x.s))} · ${x.n}</span></div>`).join('')}</div></div>`:''}
  <div class="rp-sec"><h3>${t('mk_camp')}</h3><p class="hint">${esc(t('mk_campHint'))}</p>${C.length?`<div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('mt_title')}</th><th>${t('sl_day')}</th><th>${t('mk_before')}</th><th>${t('mk_after')}</th><th>${t('mk_lift')}</th><th>${t('ct_budget')}</th><th>${t('mk_cpr')}</th><th>${t('mk_cpo')}</th></tr></thead><tbody>
    ${C.map(x=>`<tr><td>${esc(x.c.title)} <span class="tag">${esc(t('ct_ch_'+x.c.channel))}</span></td><td>${esc(x.c.date)}</td><td class="n">${x.before==null?'—':sar2(x.before)}</td><td class="n">${x.after==null?'—':sar2(x.after)}</td><td class="n ${x.lift<0?'mis':''}">${x.lift==null?'—':(x.lift>0?'+':'')+x.lift+'%'}</td><td class="n">${+x.c.budget?sar2(x.c.budget):''}</td><td class="n">${x.cpr==null?'':sar2(x.cpr)}</td><td class="n">${x.cpo==null?'':sar2(x.cpo)}</td></tr>`).join('')}</tbody></table></div>`:`<p class="hint">${esc(t('mk_noCamp'))}</p>`}</div>`}

/* ---------- shared workspace ---------- */
const WS_ROLES=['manager','finance','hr','warehouse','purchasing','central','marketing','admin','branch','dash'];
const wsMe=()=>S.role==='branch'?'branch:'+S.branch:S.role;
const wsTo=x=>x==='all'?t('ws_all'):String(x).startsWith('branch:')?String(x).slice(7):roleL(x==='dash'?'owner':x);
const wsMine=w=>w.to==='all'||w.to===wsMe()||w.from===wsMe()||(S.role==='dash');
function wsView(){const L=(S.ws||[]).filter(wsMine),f=S.wsF||'task',me=wsMe();
  const T=L.filter(w=>w.kind==='task'),N=L.filter(w=>w.kind==='note').sort((a,c)=>String(c.at).localeCompare(String(a.at)));
  const col=st=>T.filter(w=>w.status===st).sort((a,c)=>String(a.due||'9').localeCompare(String(c.due||'9'))).map(w=>wsCard(w)).join('')||`<div class="hint">—</div>`;
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_ws')}</h2><div class="row" style="gap:8px"><button class="btn btn-navy rp-btn" data-act="wsNew" data-k="note">+ ${t('ws_note')}</button><button class="btn btn-sun" data-act="wsNew" data-k="task">+ ${t('ws_task')}</button></div></div>
  <p class="hint">${esc(t('ws_hint'))}</p>
  <div class="filters"><button class="chip" aria-pressed="${f==='task'}" data-act="wsF" data-k="task">${t('ws_tasks')} (${T.filter(w=>w.status!=='done').length})</button><button class="chip" aria-pressed="${f==='note'}" data-act="wsF" data-k="note">${t('ws_notes')} (${N.length})</button></div>
  ${f==='task'?`<div class="ws-board" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">${['open','doing','done'].map(st=>`<div class="box"><b>${esc(t('ws_s_'+st))}</b><div class="list" style="margin-top:8px">${col(st)}</div></div>`).join('')}</div>`
    :`<div class="list">${N.map(w=>wsCard(w)).join('')||`<div class="empty">${esc(t('ws_none'))}</div>`}</div>`}`}
function wsCard(w){const late=w.kind==='task'&&w.status!=='done'&&isDay(w.due)&&w.due<dayKey(Date.now());
  return`<button class="oc" data-act="wsOpen" data-id="${esc(w.id)}"><span style="flex:1;min-width:0"><span class="t">${esc(w.title)}</span><span class="s">${esc(wsTo(w.from))} ← ${esc(wsTo(w.to))}${w.due?' · '+esc(dateLabel(w.due)):''}${(w.comments||[]).length?' · 💬 '+(w.comments||[]).length:''}</span></span>${late?`<span class="side"><span class="pill li-expired">${esc(t('ws_late'))}</span></span>`:''}</button>`}
function wsSheet(){const isNew=S.wsOpen==='new',w=isNew?null:(S.ws||[]).find(x=>x.id===S.wsOpen);if(!isNew&&!w)return'';
  const dests=[['all',t('ws_all')],...['manager','finance','hr','warehouse','purchasing','central','marketing','admin'].map(r=>[r,roleL(r)]),...(S.allBranches||S.branches||[]).map(b=>['branch:'+b,b]),['dash',roleL('owner')]].filter(x=>x[0]!==wsMe());
  if(isNew){const d=S.hrDraft||{};const body=`<div class="sl-grid hr-grid">${hrIn('title',t('mt_title'))}${hrSel('to',t('ws_to'),dests)}${d.kind==='task'?hrIn('due',t('ws_due'),'date'):''}</div>
      <label style="display:block;margin-top:8px"><span class="hint">${t('og_secBody')}</span><textarea class="field" id="hr-body" rows="5" dir="auto" data-in="hrF" data-f="body">${esc(d.body||'')}</textarea></label>`;
    return hrSheetWrap(t(d.kind==='task'?'ws_task':'ws_note'),body,`<span class="spacer"></span><button class="btn btn-sun" data-act="wsSave" ${S.busy?'disabled':''}>${t('waSave')}</button>`)}
  const me=wsMe(),canMove=w.kind==='task'&&(w.to===me||w.from===me||w.to==='all'),canDel=w.from===me||['manager','admin'].includes(S.role);
  const body=`<div class="box"><b>${esc(w.title)}</b><div class="hint">${esc(wsTo(w.from))}${w.fromName?' ('+esc(w.fromName)+')':''} ← ${esc(wsTo(w.to))} · ${esc(when(w.at))}${w.due?' · '+esc(t('ws_due'))+': '+esc(dateLabel(w.due)):''}</div>${w.body?`<p style="white-space:pre-wrap;margin:6px 0 0">${esc(w.body)}</p>`:''}</div>
    ${canMove?`<div class="kind" style="margin-top:8px">${['open','doing','done'].map(st=>`<button aria-pressed="${w.status===st}" data-act="wsMove" data-k="${st}">${esc(t('ws_s_'+st))}</button>`).join('')}</div>`:''}
    <h4 class="hr-sub">${t('ws_comments')}</h4>${(w.comments||[]).map(c=>`<div class="box" style="margin-bottom:6px"><div class="hint">${esc(c.by||'')} · ${esc(wsTo(c.role))} · ${esc(when(c.at))}</div><div style="white-space:pre-wrap">${esc(c.text)}</div></div>`).join('')||`<p class="hint">—</p>`}
    <div class="row" style="gap:6px;margin-top:6px"><input class="field" id="wsCm" data-in="wsCm" dir="auto" value="${esc(S.wsCm||'')}" placeholder="${esc(t('ws_reply'))}" style="flex:1"><button class="btn btn-navy" data-act="wsComment">${t('ws_send')}</button></div>`;
  return hrSheetWrap(t(w.kind==='task'?'ws_task':'ws_note'),body,canDel?`<button class="btn btn-bad" data-act="wsDel">${S.confirm==='wsDel'?t('gl_sure'):t('del')}</button>`:'')}

/* ---------- actions ---------- */
const ctNewDraft=()=>({title:'',channel:'instagram',kind:'post',status:'idea',date:dayKey(Date.now()),time:'19:00',branch:'',budget:'',caption:'',link:'',reach:'',clicks:'',orders:''});
const myName=()=>S.userName||roleL(S.realRole||S.role);
Object.assign(A,{
  ctNew(){S.ctOpen='new';S.hrDraft=ctNewDraft();S.confirm=null;render()},
  ctOpen(el){const c=ctList().find(x=>x.id===el.dataset.id);if(!c)return;S.ctOpen=c.id;S.hrDraft=Object.assign(ctNewDraft(),c);S.confirm=null;render()},
  ctSave(){const d=S.hrDraft||{};if(!String(d.title||'').trim()){toast(t('mt_needTitle'));return}if(!isDay(d.date)){toast(t('gl_needDate'));return}
    const isNew=S.ctOpen==='new',id=isNew?hrId('CT'):S.ctOpen,old=isNew?{}:ctList().find(x=>x.id===id)||{},ph=typeof phCount==='function'?phCount('content',isNew?null:id):null;
    const data={title:String(d.title).trim(),channel:CT_CH.includes(d.channel)?d.channel:'other',kind:CT_KIND.includes(d.kind)?d.kind:'post',status:CT_ST.includes(d.status)?d.status:'idea',date:d.date,time:String(d.time||''),branch:d.branch||'',
      caption:String(d.caption||'').trim(),link:String(d.link||'').trim(),budget:num(d.budget)||0,reach:num(d.reach)||0,clicks:num(d.clicks)||0,orders:num(d.orders)||0,by:old.by||myName(),at:old.at||nowIso(),updatedAt:nowIso()};if(ph!=null)data.photos=ph;
    guard(async()=>{await X.put('content',id,data);if(typeof phCommit==='function')await phCommit('content',isNew?null:id,id,'');S.ctOpen=null;S.hrDraft=null;S.ctMonth=d.date.slice(0,7)},()=>t('st_saved'))},
  ctDel(){if(S.confirm!=='ctDel'){S.confirm='ctDel';render();return}const id=S.ctOpen;guard(async()=>{await X.del('content',id);S.ctOpen=null;S.hrDraft=null;S.confirm=null},()=>t('st_saved'))},
  wsF(el){S.wsF=el.dataset.k;render()},
  wsNew(el){S.wsOpen='new';S.hrDraft={kind:el.dataset.k,title:'',body:'',to:'all',due:''};render()},
  wsOpen(el){S.wsOpen=el.dataset.id;S.wsCm='';S.confirm=null;render()},
  wsSave(){const d=S.hrDraft||{};if(!String(d.title||'').trim()){toast(t('mt_needTitle'));return}
    const data={kind:d.kind==='task'?'task':'note',title:String(d.title).trim(),body:String(d.body||'').trim(),from:wsMe(),fromName:myName(),to:d.to||'all',due:isDay(d.due)?d.due:'',status:'open',comments:[],at:nowIso(),updatedAt:nowIso()};
    guard(async()=>{await X.put('ws',hrId('WS'),data);S.wsOpen=null;S.hrDraft=null;S.wsF=data.kind},()=>t('st_saved'))},
  wsMove(el){const w=(S.ws||[]).find(x=>x.id===S.wsOpen);if(!w)return;guard(async()=>{await X.upd('ws',w.id,{status:el.dataset.k,updatedAt:nowIso()})},()=>t('st_saved'))},
  wsComment(){const w=(S.ws||[]).find(x=>x.id===S.wsOpen),txt=String(S.wsCm||'').trim();if(!w||!txt)return;
    guard(async()=>{await X.upd('ws',w.id,{comments:[...(w.comments||[]),{by:myName(),role:wsMe(),text:txt,at:nowIso()}],updatedAt:nowIso()});S.wsCm=''},()=>t('st_saved'))},
  wsDel(){if(S.confirm!=='wsDel'){S.confirm='wsDel';render();return}const id=S.wsOpen;guard(async()=>{await X.del('ws',id);S.wsOpen=null;S.confirm=null},()=>t('st_saved'))}
});
document.addEventListener('input',ev=>{const el=ev.target;if(el&&el.dataset&&el.dataset.in==='wsCm')S.wsCm=el.value});
document.addEventListener('change',ev=>{const el=ev.target;if(!el)return;if(el.id==='ctMonth'&&/^\d{4}-\d{2}$/.test(el.value)){S.ctMonth=el.value;render()}if(el.id==='mkBranch'){S.mkBranch=el.value;render()}});

/* ---------- data ---------- */
function mkLoadDemo(){const r=S.role;S.contents=r==='marketing'?MEM('content'):[];if(r==='marketing'){S.sales=MEM('sales');S.posOrders=MEM('posOrders')}S.ws=WS_ROLES.includes(r)?MEM('ws'):[]}
function mkStart(u,onErr){const r=S.role,list=(q,key)=>u.push(q.onSnapshot(s=>{S[key]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  if(r==='marketing'){list(db.collection('content'),'contents');const d=new Date();d.setMonth(d.getMonth()-13);list(db.collection('sales').where('date','>=',dayKey(d).slice(0,8)+'01'),'sales');
    const d2=new Date();d2.setMonth(d2.getMonth()-3);list(db.collection('posOrders').where('day','>=',dayKey(d2)),'posOrders')}
  if(!WS_ROLES.includes(r))return;
  if(r==='dash'||r==='manager'||r==='admin')list(db.collection('ws'),'ws');
  else{const me=wsMe(),parts={};const put=(k,s)=>{parts[k]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));const m={};Object.values(parts).flat().forEach(x=>m[x.id]=x);S.ws=Object.values(m);render()};
    for(const [k,q] of [['a',db.collection('ws').where('to','==','all')],['b',db.collection('ws').where('to','==',me)],['c',db.collection('ws').where('from','==',me)]])u.push(q.onSnapshot(s=>put(k,s),onErr))}}

const wsBadge=()=>{const me=wsMe(),n=(S.ws||[]).filter(w=>w.kind==='task'&&w.status!=='done'&&w.to===me).length;return n?{b:n,late:(S.ws||[]).some(w=>w.kind==='task'&&w.status!=='done'&&w.to===me&&isDay(w.due)&&w.due<dayKey(Date.now()))}:0};
EXT.tabs.push({k:'content',l:'tab_content',roles:['marketing'],view:contentView},
  {k:'mktStats',l:'tab_mktStats',roles:['marketing'],view:mktView},
  {k:'ws',l:'tab_ws',roles:[],view:wsView,badge:wsBadge});   // the shared workspace was removed from every department (2026-12)
EXT.sheets.push(()=>S.ctOpen?ctSheet():'',()=>S.wsOpen?wsSheet():'');
EXT.close.push(()=>{S.ctOpen=null;S.wsOpen=null});

/* ---------- marketing indicators: this month so far against the same days last month, content and campaigns ---------- */
function mkKpiView(){const today=dayKey(Date.now()),mk=today.slice(0,7),d=+today.slice(8,10),pm=monthKey(fromKey(addDays(mk+'-01',-1))),pTo=pm+'-'+String(Math.min(d,daysInMonth(pm))).padStart(2,'0');
  const sum=(from,to)=>{const L=(S.sales||[]).filter(r=>r.date>=from&&r.date<=to),s=L.reduce((a,r)=>a+(+r.sales||0),0),i=L.reduce((a,r)=>a+(+r.invoices||0),0),ap=L.reduce((a,r)=>a+(typeof appAmt==='function'&&r.dsr&&typeof DSR_APPS!=='undefined'?DSR_APPS.reduce((x,k)=>x+appAmt(r,k),0):0),0);return{s,i,avg:i?s/i:0,app:s?ap/s*100:0}};
  const N=sum(mk+'-01',today),P=sum(pm+'-01',pTo),ch=(a,b)=>b?Math.round((a-b)/b*1000)/10:null,tag=v=>v==null?'':` <span class="hint ${v<0?'mis':''}">(${v>0?'+':''}${v}%)</span>`;
  const C=ctList().filter(c=>String(c.date).startsWith(mk)),pub=C.filter(c=>c.status==='published'),bud=C.reduce((a,c)=>a+(+c.budget||0),0),reach=pub.reduce((a,c)=>a+(+c.reach||0),0),ord=pub.reduce((a,c)=>a+(+c.orders||0),0);
  const next=ctList().filter(c=>c.status!=='published'&&isDay(c.date)&&c.date>=today&&c.date<=addDays(today,7)).sort((a,c)=>String(a.date).localeCompare(String(c.date)));
  const late=ctList().filter(c=>c.status!=='published'&&isDay(c.date)&&c.date<today).length;
  const br={};(S.sales||[]).filter(r=>r.date>=mk+'-01'&&r.date<=today).forEach(r=>br[r.branch]=(br[r.branch]||0)+(+r.sales||0));const topB=Object.entries(br).sort((a,c)=>c[1]-a[1])[0];
  const last=mkCampaigns().find(x=>x.lift!=null);
  return`<h2>${t('tab_mkKpi')}</h2><p class="hint">${esc(t('mk_kpiHint',{d}))}</p>
  <div class="stats">${kpi(t('mk_sales'),sar(N.s)+' '+t('sar')+tag(ch(N.s,P.s)))}${kpi(t('mk_inv'),sar(N.i)+tag(ch(N.i,P.i)))}${kpi(t('mk_avg'),sar2(N.avg)+' '+t('sar')+tag(ch(N.avg,P.avg)))}${kpi(t('mk_apps'),sar2(N.app)+'%')}</div>
  <div class="stats">${kpi(t('mk_posts'),pub.length+' / '+C.length)}${kpi(t('mk_budget'),sar(bud)+' '+t('sar'))}${kpi(t('mk_reach'),sar(reach))}${kpi(t('mk_cpo'),ord&&bud?sar2(bud/ord)+' '+t('sar'):'—')}</div>
  <div class="stats">${topB?kpi(t('mk_topB'),esc(topB[0])):''}${last?kpi(t('mk_lastLift',{n:last.c.title||''}),(last.lift>0?'+':'')+last.lift+'%'):''}${late?kpi(t('mk_late'),late,'warn'):''}</div>
  <div class="rp-sec"><h3>${t('mk_next')}</h3>${next.length?`<div class="list">${next.map(c=>`<button class="oc" data-act="ctOpen" data-id="${esc(c.id)}"><span style="flex:1;min-width:0"><span class="t">${esc(c.title||'')}</span><span class="s">${esc(dateLabel(c.date))} ${esc(c.time||'')} · ${esc(t('ct_ch_'+c.channel))}</span></span><span class="side"><span class="pill">${esc(t('ct_s_'+c.status))}</span></span></button>`).join('')}</div>`:`<p class="hint">${esc(t('mk_noNext'))}</p>`}</div>`}
{const i=EXT.tabs.findIndex(x=>x.k==='content');EXT.tabs.splice(i<0?0:i,0,{k:'mkKpi',l:'tab_mkKpi',roles:['marketing'],view:mkKpiView})}
if(typeof NAV_ICON!=='undefined')NAV_ICON.mkKpi='bars';

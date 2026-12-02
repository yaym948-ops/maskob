/* Maskob — ideas board batch 2: the branches.
   - Cash custody (العهدة النقدية): cash from each daily closing (and the cashier's shifts) is the branch's custody; the
     branch clears it by handing it over or transferring it, or pays an invoice from it (if the system admin allows,
     with the invoice photo required); finance approves, and an approved invoice becomes an expense and goes to the
     finance archive.
       bcash/{id}: {branch, day, at, kind:'in'|'handover'|'transfer'|'pay', amount, status:'approved'|'pending'|'rejected',
                    src, ref, to, payee, cat, note, photos, by, decidedBy, decidedAt, decNote, expense}
       config/branchCfg: {custodyPay:boolean}
   - Branch logs (سجلات الفرع): cancelled orders (reason and customer phone), fridge / freezer / heater temperatures
     and cleaning (restrooms included) at the times operations sets; missed times show in the bell.
       blogs/{id}: {branch, day, kind:'cancel'|'temp'|'clean', slot, device, area, value, ok, orderNo, phone, amount, reason, note, at, by}
       config/branchLogs: {devices:[{id,name,type,min,max}], times:['09:00',…], areas:[{id,name,times:[…]}]}
   - Excuses (أعذار) for lateness and absence, sent to HR: excuses/{id} {branch, staffId, emp, empName, date, type, minutes, reason, status, photos, by, at, hrNote, decidedAt}
   - The monthly stock count: a reminder at month end, and finance matches each branch's count. */
const BC_OUT=['handover','transfer','pay'];
const bcAllowPay=()=>!!((S.branchCfg||{}).custodyPay);
const bcList=b=>(S.bcash||[]).filter(x=>!b||x.branch===b);
function bcBal(b){const L=bcList(b);const inn=L.filter(x=>x.kind==='in'&&x.status!=='rejected').reduce((s0,x)=>s0+(+x.amount||0),0);
  const out=L.filter(x=>BC_OUT.includes(x.kind)&&x.status==='approved').reduce((s0,x)=>s0+(+x.amount||0),0);
  const pend=L.filter(x=>BC_OUT.includes(x.kind)&&x.status==='pending').reduce((s0,x)=>s0+(+x.amount||0),0);
  return{inn,out,pend,bal:Math.round((inn-out)*100)/100,avail:Math.round((inn-out-pend)*100)/100}}
const bcPending=()=>(S.bcash||[]).filter(x=>x.status==='pending');
/* the closing (or the cashier) puts the day's counted cash into custody; the closing wins over the cashier */
async function bcIn(branch,day,amount,src){const id='in_'+branch+'_'+day,a=Math.round((+amount||0)*100)/100;
  let old=null;if(S.fb){try{const s=await db.doc('bcash/'+id).get();old=s.exists?s.data():null}catch(e){}}else old=MEM('bcash').find(x=>x.id===id)||null;
  let amt=a;if(src==='pos'){if(old&&old.src==='dsr')return;amt=Math.round(((old?+old.amount||0:0)+a)*100)/100}
  const data={branch,day,at:nowIso(),kind:'in',amount:amt,status:'approved',src,by:S.userName||roleL(S.realRole||S.role)};
  if(S.fb)await db.doc('bcash/'+id).set(data);else{MEMSET('bcash',MEM('bcash').filter(x=>x.id!==id).concat([Object.assign({id},data)]));bcLoadDemo()}}
function bcRow(x,fin){const n=x.kind==='in';
  return`<button class="oc" data-act="bcOpen" data-id="${esc(x.id)}"><span style="min-width:0;flex:1"><span class="t">${esc(t('bc_k_'+x.kind))}${fin?` <span class="tag">${esc(x.branch)}</span>`:''}${x.payee?' · '+esc(x.payee):''}${x.to?' · '+esc(x.to):''}</span>
    <span class="s">${esc(x.day?dateLabel(x.day):when(x.at))}${x.ref?' · '+esc(x.ref):''}${x.by?' · '+esc(x.by):''}</span></span>
    <span class="side"><b class="num ${n?'':'mis'}" dir="ltr">${n?'+':'−'}${esc(sar2(x.amount))}</b>${n?'':`<span class="pill ${x.status==='approved'?'ms-done':x.status==='rejected'?'li-expired':'ms-progress'}">${esc(t('bc_st_'+x.status))}</span>`}</span></button>`}
function bcCustodyView(){const b=S.branch,B=bcBal(b),L=[...bcList(b)].sort((a,c)=>String(c.at).localeCompare(String(a.at)));
  return`<h2>${t('tab_custody2')}</h2><p class="hint">${esc(t('bc_hint'))}</p>
  <div class="stats">${kpi(t('bc_bal'),sar2(B.bal)+' '+t('sar'))}${kpi(t('bc_pend'),sar2(B.pend))}${kpi(t('bc_avail'),sar2(B.avail))}</div>
  <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:10px"><button class="btn btn-navy rp-btn" data-act="bcNew" data-k="handover">${t('bc_k_handover')}</button><button class="btn btn-navy rp-btn" data-act="bcNew" data-k="transfer">${t('bc_k_transfer')}</button>${bcAllowPay()?`<button class="btn btn-sun rp-btn" data-act="bcNew" data-k="pay">${t('bc_k_pay')}</button>`:''}</div>
  <div class="list">${L.slice(0,60).map(x=>bcRow(x)).join('')||`<div class="empty">${esc(t('bc_none'))}</div>`}</div>`}
function custodyAllView(){const L=[...(S.bcash||[])].sort((a,c)=>String(c.at).localeCompare(String(a.at))),P=bcPending();
  return`<h2>${t('tab_custodyAll')}</h2><p class="hint">${esc(t('bc_finHint'))}</p>
  <div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('r_branch')}</th><th>${t('bc_in')}</th><th>${t('bc_out')}</th><th>${t('bc_pend')}</th><th>${t('bc_bal')}</th></tr></thead><tbody>
  ${S.branches.map(b=>{const B=bcBal(b);return`<tr><td><b>${esc(b)}</b></td><td class="n">${esc(sar2(B.inn))}</td><td class="n">${esc(sar2(B.out))}</td><td class="n">${esc(sar2(B.pend))}</td><td class="n"><b>${esc(sar2(B.bal))}</b></td></tr>`}).join('')}</tbody></table></div>
  ${P.length?`<div class="rp-sec"><h3>${t('bc_waiting',{n:P.length})}</h3><div class="list">${P.map(x=>bcRow(x,true)).join('')}</div></div>`:''}
  <div class="rp-sec"><h3>${t('bc_moves')}</h3><div class="list">${L.filter(x=>x.status!=='pending').slice(0,40).map(x=>bcRow(x,true)).join('')}</div></div>`}
function bcSheet(){const isNew=!!S.bcNew,x=isNew?null:(S.bcash||[]).find(y=>y.id===S.bcOpen);if(!isNew&&!x)return'';
  if(isNew){const d=S.bcDraft||{},k=d.kind;
    const body=`<div class="sl-grid hr-grid">${hrIn('amount',t('vc_amount')+' ('+t('sar')+')','number')}${hrIn('day',t('sl_day'),'date')}
      ${k==='handover'?hrIn('to',t('bc_to')):k==='transfer'?hrIn('ref',t('bc_ref'),'text','dir="ltr"'):hrIn('payee',t('bc_payee'))}</div>
      <label style="display:block;margin-top:8px"><span class="hint">${t('pm_note')}</span><input class="field" id="hr-note" data-in="hrF" data-f="note" dir="auto" value="${esc(d.note||'')}"></label>
      ${k==='handover'&&typeof sigPad==='function'?sigPad('bcSig',t('bc_sigRecv')):''}
      <p class="hint">${esc(t('bc_newHint_'+k,{a:sar2(bcBal(S.branch).avail)}))}</p>${typeof phBlock==='function'?phBlock('bcash',null,{title:k==='pay'?'bc_invoice':'bc_proof',required:k==='pay'||k==='transfer'?'bc_photoNeed':'',branch:S.branch}):''}`;
    return hrSheetWrap(t('bc_k_'+k),body,`<span class="spacer"></span><button class="btn btn-sun" data-act="bcSend" ${S.busy?'disabled':''}>${t('bc_send')}</button>`)}
  const fin=S.role==='finance'&&x.status==='pending';
  const body=`<div class="box"><div><b>${esc(t('bc_k_'+x.kind))}</b> · ${esc(x.branch)} · <b class="num">${esc(sar2(x.amount))}</b> ${t('sar')}</div><div class="hint">${esc(x.day?dateLabel(x.day):'')}${x.by?' · '+esc(x.by):''}${x.note?' · '+esc(x.note):''}${x.payee?' · '+esc(x.payee):''}${x.to?' · '+esc(x.to):''}${x.ref?' · '+esc(x.ref):''}</div>
    ${x.decidedAt?`<div class="hint">${esc(t('bc_decided',{b:x.decidedBy||'',d:when(x.decidedAt)}))}${x.decNote?' · '+esc(x.decNote):''}</div>`:''}</div>
    ${x.sig?`<div class="box" style="margin-top:8px"><span class="hint">${esc(t('bc_sigRecv'))}${x.to?' — '+esc(x.to):''}</span><div><img class="sig-img" src="${esc(x.sig)}" alt=""></div></div>`:''}
    ${typeof phBlock==='function'&&x.photos?phBlock('bcash',x.id,{readOnly:true,title:x.kind==='pay'?'bc_invoice':'bc_proof',branch:x.branch}):''}
    ${fin&&x.kind==='pay'&&typeof expCatSelect==='function'?`<div style="margin-top:8px">${expCatSelect((S.bcCat||{})[x.id]||x.cat||'other').replace('id="hr-cat" data-in="hrF" data-f="cat"','id="bcCat" data-in="bcCat" data-k="'+esc(x.id)+'"')}</div>`:''}${fin?`<input class="field" id="bcDec" data-in="bcDec" dir="auto" placeholder="${esc(t('bc_decNote'))}" value="${esc(S.bcDec||'')}" style="margin-top:8px">${x.kind==='pay'?`<p class="hint">${esc(t('bc_payHint'))}</p>`:''}`:''}`;
  return hrSheetWrap(t('bc_k_'+x.kind),body,fin?`<button class="btn btn-bad" data-act="bcDecide" data-k="rejected">${t('xf_reject')}</button><span class="spacer"></span><button class="btn btn-sun" data-act="bcDecide" data-k="approved" ${S.busy?'disabled':''}>${t('lv_approve')}</button>`:'')}

/* ---------- branch logs ---------- */
const BL_DEF={devices:[{id:'f1',name:'ثلاجة العرض',type:'fridge',min:1,max:5},{id:'z1',name:'الفريزر',type:'freezer',min:-25,max:-15},{id:'h1',name:'السخان',type:'heater',min:63,max:90}],
  times:['09:00','15:00','21:00'],areas:[{id:'a1',name:'دورات المياه',times:['10:00','16:00','22:00']},{id:'a2',name:'منطقة التحضير',times:['12:00','23:00']},{id:'a3',name:'صالة العملاء',times:['11:00','19:00']}]};
const blCfg=()=>Object.assign({},BL_DEF,S.branchLogs&&(S.branchLogs.devices||S.branchLogs.areas)?S.branchLogs:{});
const BL_REASONS=['bl_r1','bl_r2','bl_r3','bl_r4','bl_r5'];
const blToday=()=>dayKey(Date.now());
const blNowHM=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const blMine=(day,b)=>(S.blogs||[]).filter(x=>x.branch===(b||S.branch)&&x.day===(day||blToday()));
/* scheduled checks whose time has passed today without an entry */
function blMissed(b,day){const C=blCfg(),L=blMine(day,b),now=day&&day<blToday()?'99:99':blNowHM(),miss=[];
  C.devices.forEach(d=>C.times.forEach(s=>{if(s<=now&&!L.some(x=>x.kind==='temp'&&x.device===d.id&&x.slot===s))miss.push({kind:'temp',d,s})}));
  C.areas.forEach(a=>(a.times||[]).forEach(s=>{if(s<=now&&!L.some(x=>x.kind==='clean'&&x.area===a.id&&x.slot===s))miss.push({kind:'clean',a,s})}));return miss}
const blOk=(d,v)=>v==null||v===''?null:(+v>=+d.min&&+v<=+d.max);
function blogsView(){const tb=S.blTab||'temp',C=blCfg(),L=blMine(),miss=blMissed();
  const head=`<h2>${t('tab_blogs')}</h2><div class="kind" style="margin-bottom:10px">${[['temp','bl_tTemp'],['clean','bl_tClean'],['cancel','bl_tCancel']].map(([k,l])=>`<button aria-pressed="${tb===k}" data-act="blTab" data-k="${k}">${esc(t(l))}${k!=='cancel'&&miss.some(m=>m.kind===k)?` <span class="badge num late">${miss.filter(m=>m.kind===k).length}</span>`:''}</button>`).join('')}</div>`;
  if(tb==='cancel'){const d=S.blDraft||(S.blDraft={orderNo:'',phone:'',amount:'',reason:'bl_r1',note:''}),done=L.filter(x=>x.kind==='cancel');
    return head+`<div class="box"><div class="sl-grid hr-grid"><label><span class="hint">${t('bl_orderNo')}</span><input class="field" data-in="blD" data-f="orderNo" dir="ltr" value="${esc(d.orderNo)}"></label>
      <label><span class="hint">${t('bl_phone')}</span><input class="field" data-in="blD" data-f="phone" type="tel" dir="ltr" value="${esc(d.phone)}"></label>
      <label><span class="hint">${t('vc_amount')}</span><input class="field num" data-in="blD" data-f="amount" inputmode="decimal" dir="ltr" value="${esc(d.amount)}"></label>
      <label><span class="hint">${t('mn_reason')}</span><select class="field" data-in="blD" data-f="reason">${BL_REASONS.map(r=>`<option value="${r}" ${d.reason===r?'selected':''}>${esc(t(r))}</option>`).join('')}</select></label></div>
      <input class="field" data-in="blD" data-f="note" dir="auto" placeholder="${esc(t('pm_note'))}" value="${esc(d.note)}" style="margin-top:8px">
      <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sun rp-btn" data-act="blCancelSave">${t('waSave')}</button></div></div>
    <div class="list">${done.map(x=>`<div class="oc" style="cursor:default"><span style="min-width:0;flex:1"><span class="t"># ${esc(x.orderNo||'—')} · ${esc(t(x.reason))}</span><span class="s">${esc(when(x.at))}${x.phone?' · '+esc(x.phone):''}${x.note?' · '+esc(x.note):''}</span></span><span class="side"><b class="num">${esc(sar2(x.amount))}</b></span></div>`).join('')}</div>`}
  if(tb==='clean')return head+`<p class="hint">${esc(t('bl_cleanHint'))}</p><div class="list">${C.areas.map(a=>`<div class="box"><b>${esc(a.name)}</b><div class="mg-chips" style="margin-top:6px">${(a.times||[]).map(s=>{const x=L.find(y=>y.kind==='clean'&&y.area===a.id&&y.slot===s),late=!x&&s<=blNowHM();
    return`<button class="chip${late?' mg-chip bad':''}" aria-pressed="${!!x}" data-act="blClean" data-a="${esc(a.id)}" data-s="${esc(s)}" ${x?'disabled':''}>${esc(s)}${x?' ✓ '+esc(when(x.at).split(' ').pop()):''}</button>`}).join('')}</div></div>`).join('')}</div>`;
  return head+`<p class="hint">${esc(t('bl_tempHint'))}</p><div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('bl_device')}</th>${C.times.map(s=>`<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>
  ${C.devices.map(d=>`<tr><td><b>${esc(d.name)}</b><div class="hint" dir="ltr">${esc(d.min)}° … ${esc(d.max)}°</div></td>${C.times.map(s=>{const x=L.find(y=>y.kind==='temp'&&y.device===d.id&&y.slot===s);
    if(x)return`<td class="n"><span class="kpi-v ${x.ok?'ok':'bad'}">${esc(x.value)}°</span></td>`;
    return`<td><input class="field num ${s<=blNowHM()?'bl-late':''}" data-in="blTemp" data-d="${esc(d.id)}" data-s="${esc(s)}" inputmode="decimal" dir="ltr" placeholder="°" style="width:70px"></td>`}).join('')}</tr>`).join('')}</tbody></table></div>
  <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sun rp-btn" data-act="blTempSave">${t('waSave')}</button></div>`}
/* operations: settings and every branch's day */
function blogsAllView(){const day=S.blDay||blToday(),C=blCfg(),tb=S.blTab2||'day';
  const head=`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_blogsAll')}</h2>${tb==='day'?`<input class="field" type="date" id="blDay" value="${esc(day)}" style="width:auto">`:''}</div>
  <div class="kind" style="margin-bottom:10px">${[['day','bl_tDay'],['cfg','bl_tCfg']].map(([k,l])=>`<button aria-pressed="${tb===k}" data-act="blTab2" data-k="${k}">${esc(t(l))}</button>`).join('')}</div>`;
  if(tb==='cfg'){const D=S.blCfgDraft||(S.blCfgDraft=JSON.parse(JSON.stringify(C)));
    return head+`<p class="hint">${esc(t('bl_cfgHint'))}</p><label><span class="hint">${t('bl_times')}</span><input class="field" data-in="blCfg" data-f="times" dir="ltr" value="${esc(D.times.join(', '))}"></label>
    <h4 class="hr-sub">${t('bl_devices')}</h4>${D.devices.map((d,i)=>`<div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><input class="field" data-in="blDev" data-i="${i}" data-f="name" dir="auto" value="${esc(d.name)}" style="flex:2;min-width:140px">
      <input class="field num" data-in="blDev" data-i="${i}" data-f="min" dir="ltr" value="${esc(d.min)}" style="width:70px" title="min"><input class="field num" data-in="blDev" data-i="${i}" data-f="max" dir="ltr" value="${esc(d.max)}" style="width:70px" title="max">
      <button class="btn btn-ghost rp-btn" data-act="blDevDel" data-i="${i}" aria-label="${esc(t('del'))}" title="${esc(t('del'))}"></button></div>`).join('')}<button class="btn btn-ghost rp-btn" data-act="blDevAdd" style="margin-top:6px">+ ${t('bl_device')}</button>
    <h4 class="hr-sub">${t('bl_areas')}</h4>${D.areas.map((a,i)=>`<div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><input class="field" data-in="blArea" data-i="${i}" data-f="name" dir="auto" value="${esc(a.name)}" style="flex:2;min-width:140px">
      <input class="field" data-in="blArea" data-i="${i}" data-f="times" dir="ltr" value="${esc((a.times||[]).join(', '))}" style="flex:2;min-width:140px"><button class="btn btn-ghost rp-btn" data-act="blAreaDel" data-i="${i}" aria-label="${esc(t('del'))}" title="${esc(t('del'))}"></button></div>`).join('')}
    <button class="btn btn-ghost rp-btn" data-act="blAreaAdd" style="margin-top:6px">+ ${t('bl_area')}</button><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn btn-sun" data-act="blCfgSave">${t('waSave')}</button></div>`}
  const rows=S.branches.map(b=>{const L=blMine(day,b),miss=blMissed(b,day),bad=L.filter(x=>x.kind==='temp'&&!x.ok),can=L.filter(x=>x.kind==='cancel');
    const due=C.devices.length*C.times.length+C.areas.reduce((s0,a)=>s0+(a.times||[]).length,0),done=L.filter(x=>x.kind!=='cancel').length;return{b,miss,bad,can,due,done}});
  return head+`<div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('r_branch')}</th><th>${t('bl_done')}</th><th>${t('bl_missed')}</th><th>${t('bl_outRange')}</th><th>${t('bl_tCancel')}</th></tr></thead><tbody>
  ${rows.map(r=>`<tr><td><b>${esc(r.b)}</b></td><td class="n">${r.done}/${r.due}</td><td class="n ${r.miss.length?'mis':''}">${r.miss.length}</td><td class="n ${r.bad.length?'mis':''}">${r.bad.map(x=>esc(x.value)+'°').join('، ')||'0'}</td><td class="n">${r.can.length?`${r.can.length} · ${esc(sar2(r.can.reduce((s0,x)=>s0+(+x.amount||0),0)))}`:'0'}</td></tr>`).join('')}</tbody></table></div>
  ${rows.some(r=>r.can.length)?`<div class="rp-sec"><h3>${t('bl_tCancel')}</h3><div class="list">${rows.flatMap(r=>r.can.map(x=>`<div class="oc" style="cursor:default"><span style="min-width:0;flex:1"><span class="t">${esc(r.b)} · # ${esc(x.orderNo||'—')} · ${esc(t(x.reason))}</span><span class="s">${esc(when(x.at))}${x.phone?' · '+esc(x.phone):''}${x.note?' · '+esc(x.note):''}</span></span><span class="side"><b class="num">${esc(sar2(x.amount))}</b></span></div>`)).join('')}</div></div>`:''}`}
async function blPut(id,data){if(S.fb)await db.doc('blogs/'+id).set(data);else{MEMSET('blogs',MEM('blogs').filter(x=>x.id!==id).concat([Object.assign({id},data)]));bcLoadDemo()}}

/* ---------- excuses to HR ---------- */
function excusesView(){const hr=S.role==='hr',L=[...(S.excuses||[])].sort((a,c)=>String(c.at).localeCompare(String(a.at)));
  return`<div class="row" style="justify-content:space-between"><h2>${t('tab_excuses')}</h2>${hr?'':`<button class="btn btn-sun" data-act="exNewX">+ ${t('ex_new')}</button>`}</div><p class="hint">${esc(t(hr?'ex_hrHint':'ex_hint'))}</p>
  <div class="list">${L.map(x=>`<button class="oc" data-act="exOpenX" data-id="${esc(x.id)}"><span style="min-width:0;flex:1"><span class="t">${esc(x.empName)} · ${esc(t('ex_t_'+x.type))}${x.type==='late'&&x.minutes?' '+esc(x.minutes)+' '+esc(t('kds_min')):''}${hr?` <span class="tag">${esc(x.branch)}</span>`:''}</span><span class="s">${esc(dateLabel(x.date))} · ${esc(x.reason||'')}</span></span>
    <span class="side">${typeof formPill==='function'?formPill(x.status):esc(x.status)}</span></button>`).join('')||`<div class="empty">${esc(t('ex_none'))}</div>`}</div>`}
function excuseSheet(){const isNew=S.openExX==='new',x=isNew?null:(S.excuses||[]).find(y=>y.id===S.openExX);if(!isNew&&!x)return'';const d=S.hrDraft||{};
  if(isNew){const staff=typeof activeStaff==='function'?activeStaff():[];
    const body=`<div class="sl-grid hr-grid">${hrSel('staffId',t('lv_emp'),[['',t('hr_pickEmp')],...staff.map(s=>[s.id,s.name])])}${hrIn('date',t('sl_day'),'date')}${hrSel('type',t('ex_type'),[['late',t('ex_t_late')],['absent',t('ex_t_absent')],['early',t('ex_t_early')]])}${d.type==='absent'?'':hrIn('minutes',t('ex_minutes'),'number')}</div>
      <label style="display:block;margin-top:8px"><span class="hint">${t('mn_reason')}</span><textarea class="field" id="hr-reason" data-in="hrF" data-f="reason" rows="3" dir="auto">${esc(d.reason||'')}</textarea></label>${typeof phBlock==='function'?phBlock('excuses',null,{title:'ex_proof',branch:S.branch}):''}`;
    return hrSheetWrap(t('ex_new'),body,`<span class="spacer"></span><button class="btn btn-sun" data-act="exSendX" ${S.busy?'disabled':''}>${t('fm_send')}</button>`)}
  const hr=S.role==='hr'&&x.status==='pending';
  const body=`<div class="box"><b>${esc(x.empName)}</b> · ${esc(x.branch)}<div class="hint">${esc(dateLabel(x.date))} · ${esc(t('ex_t_'+x.type))}${x.minutes?' · '+esc(x.minutes)+' '+esc(t('kds_min')):''}</div><div dir="auto" style="margin-top:6px">${esc(x.reason||'')}</div>${x.hrNote?`<div class="hint">${esc(x.hrNote)}</div>`:''}</div>
    ${x.photos&&typeof phBlock==='function'?phBlock('excuses',x.id,{readOnly:true,title:'ex_proof'}):''}${hr?`<input class="field" id="hr-hrNote" data-in="hrF" data-f="hrNote" dir="auto" placeholder="${esc(t('lr_hrNote'))}" value="${esc(d.hrNote||'')}" style="margin-top:8px">`:''}`;
  return hrSheetWrap(t('tab_excuses'),body,hr?`<button class="btn btn-bad" data-act="exDecX" data-k="rejected">${t('lv_reject')}</button><span class="spacer"></span><button class="btn btn-sun" data-act="exDecX" data-k="approved">${t('lv_approve')}</button>`:'')}

/* ---------- the monthly count ---------- */
/* the reminder runs from 2 days before month end to the 5th of the next month, for the month just ending */
function mcMonth(){const d=dayKey(Date.now()),dd=+d.slice(8),dim=daysInMonth(d.slice(0,7));if(dd>=dim-1)return d.slice(0,7);if(dd<=5){const x=fromKey(d.slice(0,7)+'-01');x.setMonth(x.getMonth()-1);return monthKey(x)}return null}
const mcDone=(b,mk)=>(S.bcounts||[]).some(c=>c.branch===b&&c.monthly&&c.month===mk);
const mcDue=()=>{if(S.role!=='branch')return 0;const mk=mcMonth();return mk&&!mcDone(S.branch,mk)?1:0};
function mcountsView(){const mk=S.mcMonth||mcMonth()||(()=>{const x=fromKey(dayKey(Date.now()).slice(0,7)+'-01');x.setMonth(x.getMonth()-1);return monthKey(x)})();
  const val=(c,f)=>(c.lines||[]).reduce((s0,l)=>s0+(+l[f]||0)*(typeof unitCostOf==='function'?unitCostOf(l.item):(+itemCost(l.item)||0)),0);
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_mcounts')}</h2><input class="field" type="month" id="mcMonth" value="${esc(mk)}" style="width:auto"></div><p class="hint">${esc(t('mc_hint'))}</p>
  <div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('r_branch')}</th><th>${t('inv_expected')}</th><th>${t('inv_counted')}</th><th>${t('sv_gap')}</th><th></th></tr></thead><tbody>
  ${S.branches.map(b=>{const c=[...(S.bcounts||[])].filter(x=>x.branch===b&&x.monthly&&x.month===mk).sort((a,z)=>String(z.at).localeCompare(String(a.at)))[0];
    if(!c)return`<tr><td><b>${esc(b)}</b></td><td colspan="4" class="hint">${esc(t('mc_missing'))}</td></tr>`;const e=val(c,'expected'),n=val(c,'counted');
    return`<tr><td><b>${esc(b)}</b><div class="hint">${esc(when(c.at))}</div></td><td class="n">${esc(sar2(e))}</td><td class="n">${esc(sar2(n))}</td><td class="n ${n<e?'mis':''}">${esc(sar2(n-e))}</td>
      <td>${c.finOk?`<span class="pill ms-done">${esc(t('mc_ok'))}</span>`:`<button class="btn btn-sun rp-btn" data-act="mcOk" data-id="${esc(c.id)}">${t('mc_match')}</button>`}</td></tr>`}).join('')}</tbody></table></div>`}

/* ---------- system admin: branch settings ---------- */
function branchCfgView(){const c=S.branchCfg||{};
  return`<h2>${t('tab_branchCfg')}</h2><div class="box"><label class="row" style="gap:8px"><input type="checkbox" id="bcPayOn" ${c.custodyPay?'checked':''} style="width:20px;height:20px"><b>${esc(t('bc_allow'))}</b></label><p class="hint">${esc(t('bc_allowHint'))}</p></div>`}

/* ---------- actions ---------- */
Object.assign(A,{
  bcNew(el){S.bcNew=true;if(typeof SIG!=='undefined')delete SIG.bcSig;S.bcDraft={kind:el.dataset.k,amount:'',day:dayKey(Date.now()),to:'',ref:'',payee:'',cat:'other',note:''};S.hrDraft=S.bcDraft;render()},
  bcSend(){const d=S.hrDraft||{},k=d.kind,amt=num(d.amount);if(!(amt>0)){toast(t('vh_needAmount'));return}
    const ph=typeof phCount==='function'?phCount('bcash',null):null;if((k==='pay'||k==='transfer')&&!(ph>0)){toast(t('bc_photoNeed'));return}
    if(k==='pay'&&!String(d.payee||'').trim()){toast(t('bc_needPayee'));return}
    const sig=k==='handover'&&typeof sigGet==='function'?sigGet('bcSig'):'';if(k==='handover'&&(!String(d.to||'').trim()||!sig)){toast(t('bc_needSig'));return}
    if(amt>bcBal(S.branch).avail+0.01){toast(t('bc_over'));return}
    const id='BC'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),data={branch:S.branch,day:isDay(d.day)?d.day:dayKey(Date.now()),at:nowIso(),kind:k,amount:amt,status:'pending',
      to:String(d.to||'').trim(),ref:String(d.ref||'').trim(),payee:String(d.payee||'').trim(),cat:k==='pay'?(d.cat||'other'):'',note:String(d.note||'').trim(),by:S.userName||roleL(S.realRole||S.role)};if(ph!=null)data.photos=ph;if(sig)data.sig=sig;
    guard(async()=>{if(S.fb)await db.doc('bcash/'+id).set(data);else MEMSET('bcash',MEM('bcash').concat([Object.assign({id},data)]));
      if(typeof phCommit==='function')await phCommit('bcash',null,id,S.branch);if(!S.fb)bcLoadDemo();S.bcNew=false;S.hrDraft=null},()=>t('bc_sent'))},
  bcOpen(el){S.bcOpen=el.dataset.id;S.bcDec='';render()},
  bcDecide(el){const x=(S.bcash||[]).find(y=>y.id===S.bcOpen);if(!x)return;const st=el.dataset.k,tm=nowIso(),by=S.userName||roleL(S.realRole||S.role);
    guard(async()=>{const f={status:st,decidedAt:tm,decidedBy:by,decNote:String(S.bcDec||'').trim()};
      /* an approved invoice paid from custody: an expense of the branch, and its photo in the finance archive */
      if(st==='approved'&&x.kind==='pay'){const eid=hrId('X'),cat=(S.bcCat||{})[x.id]||x.cat||'other';f.cat=cat;await X.put('expenses',eid,{date:x.day,place:x.branch,cat,amount:x.amount,vat:0,payee:x.payee,method:'cash',ref:'',note:t('bc_expNote',{b:x.branch})+(x.note?' — '+x.note:''),terms:'cash',createdAt:tm,updatedAt:tm});f.expense=eid;
        try{const P=typeof PH_STORE!=='undefined'?await PH_STORE.list('bcash',x.id):[];for(const p of P)await ARC.add({dept:'fin',sec:'invoices',title:t('bc_arcTitle',{p:x.payee,b:x.branch}),ref:'',branch:x.branch,expiry:'',note:sar2(x.amount)+' '+t('sar'),name:'invoice.jpg',type:'image/jpeg',size:p.data.length,by},p.data)}catch(e){}}
      if(S.fb)await db.doc('bcash/'+x.id).update(f);else{MEMSET('bcash',MEM('bcash').map(y=>y.id===x.id?Object.assign({},y,f):y));bcLoadDemo()}S.bcOpen=null},()=>t(st==='approved'?'fm_approved':'lr_rejected'))},
  blTab(el){S.blTab=el.dataset.k;render()},blTab2(el){S.blTab2=el.dataset.k;render()},
  blCancelSave(){const d=S.blDraft||{};if(!String(d.orderNo||'').trim()&&!num(d.amount)){toast(t('bl_needOrder'));return}
    const id='c'+Date.now().toString(36);guard(async()=>{await blPut(id,{branch:S.branch,day:blToday(),kind:'cancel',orderNo:String(d.orderNo||'').trim(),phone:String(d.phone||'').trim(),amount:num(d.amount),reason:d.reason||'bl_r5',note:String(d.note||'').trim(),at:nowIso(),by:S.userName||roleL(S.realRole||S.role)});S.blDraft=null},()=>t('st_saved'))},
  blTempSave(){const C=blCfg(),vals=[...document.querySelectorAll('[data-in="blTemp"]')].filter(i=>i.value!=='');if(!vals.length)return;const day=blToday(),by=S.userName||roleL(S.realRole||S.role);
    guard(async()=>{for(const i of vals){const d=C.devices.find(x=>x.id===i.dataset.d),v=+String(i.value).replace(',','.');if(!d||!isFinite(v))continue;
      await blPut([S.branch,day,'t',d.id,i.dataset.s.replace(':','')].join('_'),{branch:S.branch,day,kind:'temp',device:d.id,slot:i.dataset.s,value:v,ok:blOk(d,v),at:nowIso(),by})}},()=>t('st_saved'))},
  blClean(el){const day=blToday();guard(async()=>{await blPut([S.branch,day,'c',el.dataset.a,el.dataset.s.replace(':','')].join('_'),{branch:S.branch,day,kind:'clean',area:el.dataset.a,slot:el.dataset.s,ok:true,at:nowIso(),by:S.userName||roleL(S.realRole||S.role)})})},
  blDevAdd(){S.blCfgDraft.devices.push({id:'d'+Date.now().toString(36),name:'',type:'fridge',min:1,max:5});render()},blDevDel(el){S.blCfgDraft.devices.splice(+el.dataset.i,1);render()},
  blAreaAdd(){S.blCfgDraft.areas.push({id:'a'+Date.now().toString(36),name:'',times:['12:00']});render()},blAreaDel(el){S.blCfgDraft.areas.splice(+el.dataset.i,1);render()},
  blCfgSave(){const D=S.blCfgDraft;if(!D)return;const hm=s=>String(s).split(/[,،\s]+/).map(x=>x.trim()).filter(x=>/^\d{1,2}:\d{2}$/.test(x)).map(x=>x.padStart(5,'0')).sort();
    const cfg={times:hm(Array.isArray(D.times)?D.times.join(','):D.times),devices:D.devices.filter(d=>String(d.name).trim()).map(d=>({id:d.id,name:String(d.name).trim(),type:d.type||'fridge',min:+d.min||0,max:+d.max||0})),
      areas:D.areas.filter(a=>String(a.name).trim()).map(a=>({id:a.id,name:String(a.name).trim(),times:hm(Array.isArray(a.times)?a.times.join(','):a.times)}))};
    guard(async()=>{if(S.fb)await db.doc('config/branchLogs').set(cfg);else MEMSET('branchLogs',cfg);S.branchLogs=cfg;S.blCfgDraft=null},()=>t('st_saved'))},
  exNewX(){S.openExX='new';S.hrDraft={staffId:'',date:dayKey(Date.now()),type:'late',minutes:'',reason:''};render()},
  exOpenX(el){S.openExX=el.dataset.id;S.hrDraft={hrNote:''};render()},
  exSendX(){const d=S.hrDraft||{},st=(S.staff||[]).find(x=>x.id===d.staffId);if(!st||!String(d.reason||'').trim()){toast(t('fm_need'));return}
    const id=hrId('EX'),ph=typeof phCount==='function'?phCount('excuses',null):null,data={branch:S.branch,staffId:st.id,emp:st.emp||'',empName:st.name,date:isDay(d.date)?d.date:dayKey(Date.now()),type:['late','absent','early'].includes(d.type)?d.type:'late',
      minutes:d.type==='absent'?null:(num(d.minutes)||null),reason:String(d.reason).trim(),status:'pending',by:S.userName||roleL(S.realRole||S.role),at:nowIso()};if(ph!=null)data.photos=ph;
    guard(async()=>{if(S.fb)await db.doc('excuses/'+id).set(data);else MEMSET('excuses',MEM('excuses').concat([Object.assign({id},data)]));if(typeof phCommit==='function')await phCommit('excuses',null,id,S.branch);if(!S.fb)bcLoadDemo();S.openExX=null;S.hrDraft=null},()=>t('fm_sent'))},
  exDecX(el){const x=(S.excuses||[]).find(y=>y.id===S.openExX);if(!x)return;const f={status:el.dataset.k,hrNote:String((S.hrDraft||{}).hrNote||'').trim(),decidedAt:nowIso()};
    guard(async()=>{if(S.fb)await db.doc('excuses/'+x.id).update(f);else{MEMSET('excuses',MEM('excuses').map(y=>y.id===x.id?Object.assign({},y,f):y));bcLoadDemo()}S.openExX=null},()=>t(f.status==='approved'?'fm_approved':'lr_rejected'))},
  mcOk(el){const f={finOk:true,finAt:nowIso(),finBy:S.userName||roleL(S.realRole||S.role)};
    guard(async()=>{if(S.fb)await db.doc('bcounts/'+el.dataset.id).update(f);else{MEMSET('bcounts',MEM('bcounts').map(y=>y.id===el.dataset.id?Object.assign({},y,f):y));xLoadDemo()}},()=>t('mc_ok'))}
});
document.addEventListener('input',ev=>{const el=ev.target,k=el.dataset&&el.dataset.in;if(!k)return;
  if(k==='blD')(S.blDraft||(S.blDraft={}))[el.dataset.f]=el.value;
  else if(k==='bcDec')S.bcDec=el.value;
  else if(k==='blCfg'&&S.blCfgDraft)S.blCfgDraft[el.dataset.f]=el.value;
  else if(k==='blDev'&&S.blCfgDraft)S.blCfgDraft.devices[+el.dataset.i][el.dataset.f]=el.value;
  else if(k==='blArea'&&S.blCfgDraft)S.blCfgDraft.areas[+el.dataset.i][el.dataset.f]=el.value});
document.addEventListener('change',ev=>{const el=ev.target;
  if(el.id==='blDay'&&isDay(el.value)){S.blDay=el.value;render()}
  if(el.id==='mcMonth'&&/^\d{4}-\d{2}$/.test(el.value)){S.mcMonth=el.value;render()}
  if(el.id==='bcPayOn'){const cfg=Object.assign({},S.branchCfg||{},{custodyPay:el.checked});guard(async()=>{if(S.fb)await db.doc('config/branchCfg').set(cfg);else MEMSET('branchCfg',cfg);S.branchCfg=cfg},()=>t('st_saved'))}
  if(el.dataset&&el.dataset.in==='hrF'&&el.dataset.f==='type'&&S.openExX)render()});

/* ---------- data ---------- */
function bcLoadDemo(){const c=MEM('branchCfg');S.branchCfg=c&&!Array.isArray(c)?c:{};const l=MEM('branchLogs');S.branchLogs=l&&!Array.isArray(l)?l:null;
  const mine=a=>S.role==='branch'?a.filter(x=>x.branch===S.branch):a;
  S.bcash=['branch','finance','manager'].includes(S.role)?mine(MEM('bcash')):[];S.blogs=['branch','manager'].includes(S.role)?mine(MEM('blogs')):[];
  S.excuses=['branch','hr'].includes(S.role)?mine(MEM('excuses')):[];if(S.role==='finance')S.bcounts=MEM('bcounts').filter(c=>c.monthly)}
function bcStart(u,onErr){u.push(db.doc('config/branchCfg').onSnapshot(s=>{S.branchCfg=s.exists?s.data():{};render()},onErr));
  u.push(db.doc('config/branchLogs').onSnapshot(s=>{S.branchLogs=s.exists?s.data():null;render()},onErr));
  const list=(q,key)=>u.push(q.onSnapshot(s=>{S[key]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  const b=S.branch,since=dayKey(Date.now()-7*864e5);
  if(S.role==='branch'){list(db.collection('bcash').where('branch','==',b),'bcash');list(db.collection('blogs').where('branch','==',b).where('day','>=',since),'blogs');list(db.collection('excuses').where('branch','==',b),'excuses')}
  if(S.role==='finance'){list(db.collection('bcash'),'bcash');list(db.collection('bcounts').where('monthly','==',true),'bcounts')}
  if(S.role==='manager'){list(db.collection('bcash'),'bcash');list(db.collection('blogs').where('day','>=',since),'blogs')}
  if(S.role==='hr')list(db.collection('excuses'),'excuses')}

/* ---------- menus and sheets ---------- */
EXT.tabs.push({k:'custody2',l:'tab_custody2',roles:['branch'],view:bcCustodyView,badge:()=>{const n=(S.bcash||[]).filter(x=>x.branch===S.branch&&x.status==='rejected'&&x.at>dayKey(Date.now()-3*864e5)).length;return n?{b:n}:0}},
  {k:'blogs',l:'tab_blogs',roles:['branch'],view:blogsView,badge:()=>{const n=blMissed().length;return n?{b:n,late:true}:0}},
  {k:'excuses',l:'tab_excuses',roles:['branch'],view:excusesView},
  {k:'excuses',l:'tab_excuses',roles:['hr'],view:excusesView,badge:()=>({b:(S.excuses||[]).filter(x=>x.status==='pending').length})},
  {k:'custodyAll',l:'tab_custodyAll',roles:['finance'],view:custodyAllView,badge:()=>({b:bcPending().length})},
  {k:'mcounts',l:'tab_mcounts',roles:['finance'],view:mcountsView},
  {k:'blogsAll',l:'tab_blogsAll',roles:['manager'],view:blogsAllView},
  {k:'branchCfg',l:'tab_branchCfg',roles:['admin'],view:branchCfgView});
EXT.sheets.push(()=>S.bcNew||S.bcOpen?bcSheet():'',()=>S.openExX?excuseSheet():'');
EXT.close.push(()=>{S.bcNew=false;S.bcOpen=null;S.openExX=null});

/* finance's expense type for an invoice paid from a branch's custody */
document.addEventListener('change',ev=>{const el=ev.target;if(el&&el.dataset&&el.dataset.in==='bcCat')(S.bcCat||(S.bcCat={}))[el.dataset.k]=el.value});

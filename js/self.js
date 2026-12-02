/* Maskob — employee self-service and monthly reviews.
   - HR opens a personal sign-in for an employee from the employee file (a generated code, account role 'emp' linked to
     the employee). The employee sees their file, payslips (and signs on screen that the salary was received), leave
     balance and requests (to HR, the branch sees them on the schedule), advances and advance requests, attendance and
     their monthly reviews.
       slips/{mk}_{emp}: {mk, emp, name, branch, net, row, approvedAt, sig, signedAt}   written when HR approves the payroll
       selfReq/{id}:     {emp, empName, branch, kind:'adv', amount, months, reason, status:'pending'|'approved'|'rejected', hrNote, advId, at, decidedAt}
   - Monthly review: the branch rates each of its employees from 1 to 5 on fixed points; punctuality comes from the
     attendance (absence and late days). HR and operations see every branch, the employee sees their own.
       reviews/{mk}_{emp}: {mk, emp, empName, branch, scores:{k:1..5}, punct, avg, note, by, at} */
const RV_KEYS=['service','quality','hygiene','team','speed'];
const ssMe=()=>(S.emps||[])[0]||null;
const ssBy=()=>S.userName||roleL(S.realRole||S.role);
const ssPill=st=>`<span class="pill ${st==='approved'?'ms-done':st==='rejected'?'li-expired':'ms-progress'}">${esc(t('ls_'+st))}</span>`;
function ssLeaveBal(e){const per=(e.contract&&+e.contract.leave)||21,today=dayKey(Date.now()),added=e.createdAt?dayKey(e.createdAt):today,from=isDay(e.hire)&&e.hire>added?e.hire:added;
  const yrs=Math.max(0,(dayDiff(from,today)+1)/365),used=(S.leaves||[]).filter(l=>l.emp===e.id&&l.type==='annual'&&l.status==='approved').reduce((s0,l)=>s0+leaveDays(l),0);
  return{per,used,bal:Math.round((yrs*per-used)*10)/10}}
const ssAdvLeft=()=>(S.advances||[]).reduce((s0,a)=>s0+advRemain(a),0);
const ssUnsigned=()=>(S.slips||[]).filter(x=>!x.signedAt);
const rvAvg=r=>{const v=[...RV_KEYS.map(k=>+(r.scores||{})[k]||0).filter(x=>x>0),...(r.punct?[+r.punct]:[])];return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length*10)/10:0};
const rvStars=v=>v?`<b class="num">${esc(String(v))}</b> / 5`:'—';

/* ---------- the employee ---------- */
function ssMeView(){const e=ssMe();if(!e)return`<div class="empty">${esc(t('ss_noLink'))}</div>`;const lb=ssLeaveBal(e),sl=[...(S.slips||[])].sort((a,c)=>String(c.mk).localeCompare(String(a.mk)))[0],rv=[...(S.reviews||[])].sort((a,c)=>String(c.mk).localeCompare(String(a.mk)))[0];
  return`<h2>${esc(t('ss_hello',{n:e.name}))}</h2>
  <div class="box" style="margin-bottom:10px"><div class="hint">${[e.job,placeL(e.branch),e.no?'#'+e.no:'',isDay(e.hire)?t('hr_hire')+': '+dateLabel(e.hire):''].filter(Boolean).map(esc).join(' · ')}</div></div>
  <div class="stats">${kpi(t('ss_leaveBal'),String(lb.bal)+' '+t('ss_day'))}${kpi(t('ss_advLeft'),sar2(ssAdvLeft())+' '+t('sar'))}${sl?kpi(t('ss_lastNet',{m:monthName(sl.mk)}),sar2(sl.net)+' '+t('sar'),sl.signedAt?'':'warn'):''}${rv?kpi(t('ss_lastRev',{m:monthName(rv.mk)}),String(rv.avg||rvAvg(rv))+' / 5'):''}</div>
  ${ssUnsigned().length?`<div class="note-bar" style="margin-top:8px"><button class="btn btn-sun rp-btn" data-act="tab" data-k="mySlips">${esc(t('ss_signWaiting',{n:ssUnsigned().length}))}</button></div>`:''}`}
function ssSlipsView(){const L=[...(S.slips||[])].sort((a,c)=>String(c.mk).localeCompare(String(a.mk)));
  return`<h2>${t('tab_mySlips')}</h2><p class="hint">${esc(t('ss_slipHint'))}</p>
  <div class="list">${L.length?L.map(x=>`<button class="oc" data-act="ssOpen" data-k="slip" data-id="${esc(x.id)}"><span style="flex:1;min-width:0"><span class="t">${esc(monthName(x.mk))}</span><span class="s">${esc(t('pr_net'))}: ${esc(sar2(x.net))} ${t('sar')}</span></span>
    <span class="side">${x.signedAt?`<span class="pill ms-done">${esc(t('ss_signed'))}</span>`:`<span class="pill ms-progress">${esc(t('ss_toSign'))}</span>`}</span></button>`).join(''):`<div class="empty">${esc(t('ss_noSlips'))}</div>`}</div>`}
function ssLeaveView(){const e=ssMe();if(!e)return'';const lb=ssLeaveBal(e),d=S.ssDraft||{};
  const R=[...(S.leaveReqs||[])].sort((a,c)=>String(c.createdAt).localeCompare(String(a.createdAt))),Lv=[...(S.leaves||[])].filter(l=>l.status==='approved').sort((a,c)=>String(c.from).localeCompare(String(a.from)));
  return`<h2>${t('tab_myLeave')}</h2>
  <div class="stats">${kpi(t('ss_leaveBal'),String(lb.bal)+' '+t('ss_day'))}${kpi(t('ss_leavePer'),String(lb.per)+' '+t('ss_day'))}${kpi(t('ss_leaveUsed'),String(lb.used)+' '+t('ss_day'))}</div>
  <div class="box" style="margin:10px 0"><h3 style="margin:0 0 6px">${t('ss_newLeave')}</h3><div class="sl-grid hr-grid">
    <label><span class="hint">${t('lv_type')}</span><select class="field" id="ss-type" data-in="ssF" data-f="type">${LEAVE_TYPES.map(k=>`<option value="${k}" ${(d.type||'annual')===k?'selected':''}>${esc(t('lt_'+k))}</option>`).join('')}</select></label>
    <label><span class="hint">${t('lv_from')}</span><input class="field" type="date" id="ss-from" data-in="ssF" data-f="from" value="${esc(d.from||'')}"></label>
    <label><span class="hint">${t('lv_to')}</span><input class="field" type="date" id="ss-to" data-in="ssF" data-f="to" value="${esc(d.to||'')}"></label>
    <label><span class="hint">${t('hr_note')}</span><input class="field" id="ss-note" data-in="ssF" data-f="note" dir="auto" value="${esc(d.note||'')}"></label></div>
    <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sun" data-act="ssLeaveSend" ${S.busy?'disabled':''}>${t('lr_send')}</button></div></div>
  <div class="rp-sec"><h3>${t('ss_myReqs')}</h3><div class="list">${R.length?R.map(r=>`<div class="oc"><span style="flex:1;min-width:0"><span class="t">${esc(t('lt_'+(r.type||'annual')))} · ${esc(t('hr_days',{n:lrDays(r)}))}</span><span class="s">${esc(dateLabel(r.from))} ← ${esc(dateLabel(r.to))}${r.hrNote?' · '+esc(r.hrNote):''}</span></span>
    <span class="side">${ssPill(r.status)}${r.status==='pending'?`<button class="btn btn-ghost rp-btn" data-act="ssLeaveDel" data-id="${esc(r.id)}">${t('lr_cancel')}</button>`:''}</span></div>`).join(''):`<div class="empty">${esc(t('lr_none'))}</div>`}</div></div>
  ${Lv.length?`<div class="rp-sec"><h3>${t('ss_taken')}</h3><div class="scroll"><table class="tbl"><thead><tr><th>${t('lv_type')}</th><th>${t('lv_from')}</th><th>${t('lv_to')}</th><th>${t('ss_days')}</th></tr></thead><tbody>${Lv.map(l=>`<tr><td>${esc(t('lt_'+(l.type||'annual')))}</td><td>${esc(dateLabel(l.from))}</td><td>${esc(dateLabel(l.to))}</td><td class="n">${leaveDays(l)}</td></tr>`).join('')}</tbody></table></div></div>`:''}`}
function ssAdvView(){const d=S.ssDraft||{},A_=[...(S.advances||[])].sort((a,c)=>String(c.date).localeCompare(String(a.date))),R=[...(S.selfReq||[])].filter(x=>x.kind==='adv').sort((a,c)=>String(c.at).localeCompare(String(a.at)));
  return`<h2>${t('tab_myAdv')}</h2>
  <div class="stats">${kpi(t('ss_advLeft'),sar2(ssAdvLeft())+' '+t('sar'))}</div>
  <div class="box" style="margin:10px 0"><h3 style="margin:0 0 6px">${t('ss_newAdv')}</h3><div class="sl-grid hr-grid">
    <label><span class="hint">${t('ss_amount')}</span><input class="field num" id="ss-amount" data-in="ssF" data-f="amount" inputmode="decimal" dir="ltr" value="${esc(d.amount||'')}"></label>
    <label><span class="hint">${t('ss_months')}</span><input class="field num" id="ss-months" data-in="ssF" data-f="months" inputmode="numeric" dir="ltr" value="${esc(d.months||'')}" placeholder="1"></label>
    <label><span class="hint">${t('ss_reason')}</span><input class="field" id="ss-reason" data-in="ssF" data-f="reason" dir="auto" value="${esc(d.reason||'')}"></label></div>
    <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sun" data-act="ssAdvSend" ${S.busy?'disabled':''}>${t('lr_send')}</button></div></div>
  ${R.length?`<div class="rp-sec"><h3>${t('ss_myReqs')}</h3><div class="list">${R.map(r=>`<div class="oc"><span style="flex:1;min-width:0"><span class="t">${esc(sar2(r.amount))} ${t('sar')} · ${esc(t('ss_monthsN',{n:r.months||1}))}</span><span class="s">${esc(when(r.at))}${r.reason?' · '+esc(r.reason):''}${r.hrNote?' · '+esc(r.hrNote):''}</span></span><span class="side">${ssPill(r.status)}${r.status==='pending'?`<button class="btn btn-ghost rp-btn" data-act="ssReqDel" data-id="${esc(r.id)}">${t('lr_cancel')}</button>`:''}</span></div>`).join('')}</div></div>`:''}
  ${A_.length?`<div class="rp-sec"><h3>${t('tab_adv')}</h3><div class="scroll"><table class="tbl"><thead><tr><th>${t('sl_day')}</th><th>${t('ss_amount')}</th><th>${t('ss_left')}</th></tr></thead><tbody>${A_.map(a=>`<tr><td>${esc(dateLabel(a.date))}</td><td class="n">${sar2(a.amount)}</td><td class="n">${sar2(advRemain(a))}</td></tr>`).join('')}</tbody></table></div></div>`:''}`}
function ssAttView(){const mk=S.ssMonth||monthKey(Date.now()),L=[...(S.att||[])].filter(x=>String(x.date).startsWith(mk)).sort((a,c)=>String(a.date).localeCompare(String(c.date)));
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_myAtt')}</h2><input class="field" type="month" id="ssMonth" value="${esc(mk)}" style="width:auto"></div>
  <p class="hint">${esc(t('ss_attHint'))}</p>
  ${L.length?`<div class="scroll"><table class="tbl"><thead><tr><th>${t('sl_day')}</th><th>${t('ss_in')}</th><th>${t('ss_out')}</th></tr></thead><tbody>${L.map(x=>`<tr><td>${esc(dateLabel(x.date))}</td><td class="n" dir="ltr">${esc(x.in||'—')}</td><td class="n" dir="ltr">${esc(x.out||'—')}</td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">${esc(t('ss_noAtt'))}</div>`}`}
function ssRevView(){const L=[...(S.reviews||[])].sort((a,c)=>String(c.mk).localeCompare(String(a.mk)));
  return`<h2>${t('tab_myRev')}</h2>${L.length?`<div class="scroll"><table class="tbl"><thead><tr><th>${t('rv_month')}</th>${RV_KEYS.map(k=>`<th>${t('rv_'+k)}</th>`).join('')}<th>${t('rv_punct')}</th><th>${t('rv_avg')}</th></tr></thead><tbody>
    ${L.map(r=>`<tr><td><b>${esc(monthName(r.mk))}</b>${r.note?`<div class="hint">${esc(r.note)}</div>`:''}</td>${RV_KEYS.map(k=>`<td class="n">${esc(String((r.scores||{})[k]||'—'))}</td>`).join('')}<td class="n">${esc(String(r.punct||'—'))}</td><td class="n">${rvStars(r.avg||rvAvg(r))}</td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">${esc(t('rv_none'))}</div>`}`}

/* ---------- HR: the employee's sign-in, and requests ---------- */
const ssAccOf=id=>(S.empUsers||[]).find(u=>u.emp===id);
function ssAccBlock(e){const u=ssAccOf(e.id),code=(S.ssCodes||{})[e.id];
  return`<h4 class="hr-sub">${t('ss_accTitle')}</h4><div class="box"><p class="hint" style="margin:0 0 6px">${esc(t('ss_accHint'))}</p>
    ${code?`<div class="note-bar" style="margin-bottom:6px">${esc(t('ss_codeIs'))} <b class="num" dir="ltr" style="letter-spacing:.3em;font-size:1.2em">${esc(code)}</b></div>`:''}
    <div class="row" style="gap:6px;flex-wrap:wrap">${u?`<span class="pill ${u.active===false?'ms-open':'ms-done'}">${esc(t(u.active===false?'cat_off':'es_active'))}</span><button class="btn btn-ghost rp-btn" data-act="ssAcc" data-k="code">${t('ss_newCode')}</button><button class="btn btn-ghost rp-btn" data-act="ssAcc" data-k="${u.active===false?'on':'off'}">${t(u.active===false?'ss_accOn':'ss_accOff')}</button>`
      :`<button class="btn btn-navy rp-btn" data-act="ssAcc" data-k="new">${t('ss_accNew')}</button>`}</div></div>`}
function ssReqsView(){const f=S.ssReqF??'pending',L=[...(S.selfReq||[])].filter(r=>!f||r.status===f).sort((a,c)=>String(c.at).localeCompare(String(a.at)));
  return`<h2>${t('tab_selfReqs')}</h2><p class="hint">${esc(t('ss_reqsHint'))}</p>
  <div class="filters">${[['',t('f_all')],['pending',t('ls_pending')],['approved',t('ls_approved')],['rejected',t('ls_rejected')]].map(([k,l])=>`<button class="chip" aria-pressed="${f===k}" data-act="ssReqF" data-k="${k}">${esc(l)}</button>`).join('')}</div>
  <div class="list">${L.length?L.map(r=>`<button class="oc" data-act="ssOpen" data-k="req" data-id="${esc(r.id)}"><span style="flex:1;min-width:0"><span class="t">${esc(r.empName)} · ${esc(t('ss_k_'+r.kind))}</span><span class="s">${esc(sar2(r.amount))} ${t('sar')} · ${esc(t('ss_monthsN',{n:r.months||1}))} · ${esc(placeL(r.branch))} · ${esc(when(r.at))}${r.reason?' · '+esc(r.reason):''}</span></span><span class="side">${ssPill(r.status)}</span></button>`).join(''):`<div class="empty">${esc(t('lr_none'))}</div>`}</div>`}

/* ---------- reviews ---------- */
const rvMonthDef=()=>S.rvMonth||monthKey(Date.now());
const rvOf=(mk,emp)=>(S.reviews||[]).find(r=>r.mk===mk&&r.emp===emp);
/* punctuality from attendance: 5, less a point per absent day and a quarter per late day (not below 1); none without records */
function rvPunct(mk,p){if(typeof atCalc!=='function')return null;try{const R=atCalc(mk,p.branch).find(x=>x.p.id===p.id);if(!R||!(R.present+R.absent))return null;return Math.max(1,Math.round((5-R.absent-R.lateDays*0.25)*2)/2)}catch(e){return null}}
function rvBranchView(){const mk=rvMonthDef(),P=typeof atPeople==='function'?atPeople(S.branch):[];
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_reviews')}</h2><input class="field" type="month" id="rvMonth" value="${esc(mk)}" style="width:auto"></div>
  <p class="hint">${esc(t('rv_hint'))}</p>
  <div class="list">${P.length?P.map(p=>{const r=rvOf(mk,p.id);return`<button class="oc" data-act="ssOpen" data-k="rev" data-id="${esc(p.id)}"><span style="flex:1;min-width:0"><span class="t">${esc(p.name)}</span><span class="s">${r?esc(t('rv_by',{b:r.by||''}))+' · '+esc(when(r.at)):esc(t('rv_todo'))}</span></span><span class="side">${r?rvStars(r.avg||rvAvg(r)):`<span class="pill ms-progress">${esc(t('rv_todo'))}</span>`}</span></button>`}).join(''):`<div class="empty">${esc(t('rv_noStaff'))}</div>`}</div>`}
function rvAllView(){const mk=rvMonthDef(),L=(S.reviews||[]).filter(r=>r.mk===mk).sort((a,c)=>(c.avg||rvAvg(c))-(a.avg||rvAvg(a))),B={};L.forEach(r=>{const b=B[r.branch]||(B[r.branch]={n:0,s:0});b.n++;b.s+=r.avg||rvAvg(r)});
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_reviewsAll')}</h2><input class="field" type="month" id="rvMonth" value="${esc(mk)}" style="width:auto"></div>
  ${Object.keys(B).length?`<div class="stats">${Object.entries(B).map(([b,x])=>kpi(b,(Math.round(x.s/x.n*10)/10)+' / 5 ('+x.n+')')).join('')}</div>`:''}
  ${L.length?`<div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('lv_emp')}</th><th>${t('hr_branch')}</th>${RV_KEYS.map(k=>`<th>${t('rv_'+k)}</th>`).join('')}<th>${t('rv_punct')}</th><th>${t('rv_avg')}</th><th>${t('hr_note')}</th></tr></thead><tbody>
    ${L.map(r=>`<tr><td><b>${esc(r.empName)}</b></td><td>${esc(r.branch)}</td>${RV_KEYS.map(k=>`<td class="n">${esc(String((r.scores||{})[k]||'—'))}</td>`).join('')}<td class="n">${esc(String(r.punct||'—'))}</td><td class="n"><b>${esc(String(r.avg||rvAvg(r)))}</b></td><td>${esc(r.note||'')}</td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">${esc(t('rv_none'))}</div>`}`}

/* ---------- sheets ---------- */
function selfSheet(){const o=S.ssOpen;if(!o)return'';
  if(o.k==='slip'){const x=(S.slips||[]).find(s=>s.id===o.id);if(!x)return'';const r=x.row||{};
    const earn=[['hr_salary',r.basic],['al_title',r.allow],['fm_reward',r.reward],['pr_ot',r.ot],['pr_add',r.add]].filter(a=>+a[1]),deds=[['pr_formDed',r.formDed],['pr_unpaid',r.unpaid],['tab_adv',r.adv],['pr_gosi',r.gosi],['pr_ded',r.ded]].filter(a=>+a[1]);
    const tb=(h,L)=>`<table class="tbl"><thead><tr><th>${t(h)}</th><th>${t('sar')}</th></tr></thead><tbody>${L.length?L.map(([k,v])=>`<tr><td>${esc(t(k))}</td><td class="n">${sar2(v)}</td></tr>`).join(''):'<tr><td colspan="2">—</td></tr>'}</tbody></table>`;
    const body=`<div class="box"><b>${esc(monthName(x.mk))}</b> · ${esc(t('pr_days'))}: ${esc(String(r.days||''))}</div>${tb('ss_earn',earn)}${tb('ss_deds',deds)}
      <div class="hr-total">${t('pr_net')}: <b class="num">${sar2(x.net)}</b> ${t('sar')}</div>
      ${x.signedAt?`<div class="box"><span class="pill ms-done">${esc(t('ss_signed'))}</span> <span class="hint">${esc(when(x.signedAt))}</span>${x.sig?`<div><img class="sig-img" src="${esc(x.sig)}" alt=""></div>`:''}</div>`
        :(S.role==='emp'?`<p class="hint">${esc(t('ss_signHint',{n:sar2(x.net)}))}</p>${sigPad('slip_'+x.id,t('ss_sigLabel'))}`:'')}`;
    return hrSheetWrap(t('tab_mySlips'),body,`<button class="btn btn-ghost" data-act="ssPrintSlip">${t('fm_print')}</button><span class="spacer"></span>${S.role==='emp'&&!x.signedAt?`<button class="btn btn-sun" data-act="ssSign" ${S.busy?'disabled':''}>${t('ss_sign')}</button>`:''}`)}
  if(o.k==='req'){const r=(S.selfReq||[]).find(x=>x.id===o.id);if(!r)return'';const can=S.role==='hr'&&r.status==='pending';
    const body=`<div class="box"><b>${esc(r.empName)}</b> · ${esc(placeL(r.branch))} ${ssPill(r.status)}<div class="hint">${esc(t('ss_k_'+r.kind))}: <b>${esc(sar2(r.amount))} ${t('sar')}</b> · ${esc(t('ss_monthsN',{n:r.months||1}))} (${esc(sar2((+r.amount||0)/(+r.months||1)))} ${esc(t('ss_perMonth'))}) · ${esc(when(r.at))}${r.reason?' · '+esc(r.reason):''}</div>
      <div class="hint">${esc(t('ss_advOpen'))}: ${esc(sar2((S.advances||[]).filter(a=>a.emp===r.emp).reduce((s0,a)=>s0+advRemain(a),0)))} ${t('sar')}</div></div>
      ${can?`<label style="display:block;margin-top:8px"><span class="hint">${t('lr_hrNote')}</span><input class="field" id="ss-hrNote" data-in="ssHrNote" dir="auto" value="${esc(S.ssHrNote||'')}"></label>`:r.hrNote?`<p class="hint">${esc(r.hrNote)}</p>`:''}`;
    return hrSheetWrap(t('tab_selfReqs'),body,can?`<button class="btn btn-bad" data-act="ssDecide" data-k="rejected">${t('lv_reject')}</button><span class="spacer"></span><button class="btn btn-sun" data-act="ssDecide" data-k="approved" ${S.busy?'disabled':''}>${t('lv_approve')}</button>`:'')}
  if(o.k==='rev'){const mk=rvMonthDef(),p=(typeof atPeople==='function'?atPeople(S.branch):[]).find(x=>x.id===o.id);if(!p)return'';const d=S.rvDraft||{},pu=rvPunct(mk,p);
    const body=`<div class="box"><b>${esc(p.name)}</b> · ${esc(monthName(mk))}</div><p class="hint">${esc(t('rv_scale'))}</p>
      ${RV_KEYS.map(k=>`<div class="row" style="justify-content:space-between;gap:8px;margin:6px 0;flex-wrap:wrap"><span>${esc(t('rv_'+k))}</span><div class="kind">${[1,2,3,4,5].map(n=>`<button aria-pressed="${+(d.scores||{})[k]===n}" data-act="rvSet" data-k="${k}" data-n="${n}">${n}</button>`).join('')}</div></div>`).join('')}
      <div class="row" style="justify-content:space-between;margin:6px 0"><span>${esc(t('rv_punct'))}</span><b class="num">${pu==null?esc(t('rv_noAtt')):pu+' / 5'}</b></div>
      <label style="display:block;margin-top:8px"><span class="hint">${t('hr_note')}</span><input class="field" id="rv-note" data-in="rvNote" dir="auto" value="${esc(d.note||'')}"></label>`;
    return hrSheetWrap(t('tab_reviews'),body,`<span class="spacer"></span><button class="btn btn-sun" data-act="rvSave" ${S.busy?'disabled':''}>${t('waSave')}</button>`)}
  return''}

/* ---------- actions ---------- */
async function ssCodeFree(v){if(!S.fb)return!(await findLocal(v));try{const s=await db.doc('codes/'+await hashPin('u',v)).get();return!s.exists}catch(e){return false}}
async function ssNewCode(){for(let i=0;i<30;i++){const n=Math.min(6,codeLenSet()||6),v=genDigits(n);if(v[0]==='0'||genWeak(v))continue;if(await ssCodeFree(v))return v}return null}
Object.assign(A,{
  ssOpen(el){S.ssOpen={k:el.dataset.k,id:el.dataset.id};S.ssHrNote='';if(el.dataset.k==='rev'){const r=rvOf(rvMonthDef(),el.dataset.id);S.rvDraft=r?{scores:Object.assign({},r.scores),note:r.note||''}:{scores:{},note:''}}render()},
  ssReqF(el){S.ssReqF=el.dataset.k;render()},
  ssLeaveSend(){const e=ssMe(),d=S.ssDraft||{};if(!e)return;if(!isDay(d.from)||!isDay(d.to)){toast(t('lr_need'));return}if(d.to<d.from){toast(t('lv_badDates'));return}
    const data={branch:e.branch||'',staffId:'emp_'+e.id,emp:e.id,empName:e.name,empNo:String(e.no||''),type:LEAVE_TYPES.includes(d.type)?d.type:'annual',from:d.from,to:d.to,days:lrDays(d),note:String(d.note||'').trim(),status:'pending',src:'self',createdAt:nowIso()};
    guard(async()=>{await X.put('leaveReqs',hrId('LR'),data);S.ssDraft={}},()=>t('lr_sent'))},
  ssLeaveDel(el){guard(async()=>{await X.del('leaveReqs',el.dataset.id)},()=>t('lr_cancelled'))},
  ssAdvSend(){const e=ssMe(),d=S.ssDraft||{},amount=num(d.amount),months=Math.max(1,Math.round(num(d.months)||1));if(!e)return;if(!(amount>0)){toast(t('av_need'));return}
    guard(async()=>{await X.put('selfReq',hrId('SR'),{emp:e.id,empName:e.name,branch:e.branch||'',kind:'adv',amount,months,reason:String(d.reason||'').trim(),status:'pending',at:nowIso()});S.ssDraft={}},()=>t('lr_sent'))},
  ssReqDel(el){guard(async()=>{await X.del('selfReq',el.dataset.id)},()=>t('lr_cancelled'))},
  ssDecide(el){const r=(S.selfReq||[]).find(x=>x.id===(S.ssOpen||{}).id);if(!r)return;const st=el.dataset.k,tm=nowIso();
    guard(async()=>{const upd={status:st,hrNote:String(S.ssHrNote||'').trim(),decidedAt:tm,decidedBy:ssBy()};
      if(st==='approved'&&r.kind==='adv'){const id=hrId('A'),data={emp:r.emp,amount:+r.amount,monthly:r2p((+r.amount)/(+r.months||1)),date:dayKey(Date.now()),note:[t('ss_fromSelf'),r.reason].filter(Boolean).join(' — '),payments:[],createdAt:tm,updatedAt:tm};
        data.status=advRemain(data)>0?'open':'closed';await X.put('advances',id,data);upd.advId=id}
      await X.upd('selfReq',r.id,upd);S.ssOpen=null},()=>t(st==='approved'?'lr_approved':'lr_rejected'))},
  ssSign(){const x=(S.slips||[]).find(s=>s.id===(S.ssOpen||{}).id);if(!x)return;const sig=sigGet('slip_'+x.id);if(!sig){toast(t('ss_needSig'));return}
    guard(async()=>{await X.upd('slips',x.id,{sig,signedAt:nowIso()});S.ssOpen=null},()=>t('ss_signedOk'))},
  ssPrintSlip(){const x=(S.slips||[]).find(s=>s.id===(S.ssOpen||{}).id);if(x&&typeof printPayslip==='function')printPayslip({mk:x.mk},Object.assign({id:x.emp,name:x.name,branch:x.branch},x.row||{},{net:x.net}),window.open('','_blank'))},
  async ssAcc(el){const e=empById(S.openEmp);if(!e)return;const k=el.dataset.k,u=ssAccOf(e.id),tm=nowIso();
    if(k==='on'||k==='off'){if(!u)return;guard(async()=>{await X.upd('users',u.id,{active:k==='on',updatedAt:tm});if(S.fb&&u.h){if(k==='off')await db.doc('codes/'+u.h).delete().catch(()=>{});else await db.doc('codes/'+u.h).set({role:'emp',branch:'',user:u.id,name:u.name,pages:[],branches:[]})}},()=>t('us_saved'));return}
    const v=await ssNewCode();if(!v){toast(t('gen_fail'));return}const h=await hashPin('u',v),id=u?u.id:'U-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    guard(async()=>{await X.put('users',id,{name:e.name,role:'emp',emp:e.id,branch:'',h,active:true,pages:[],branches:[],createdAt:u&&u.createdAt||tm,updatedAt:tm});
      if(S.fb){if(u&&u.h&&u.h!==h)await db.doc('codes/'+u.h).delete().catch(()=>{});await db.doc('codes/'+h).set({role:'emp',branch:'',user:id,name:e.name,pages:[],branches:[]})}
      (S.ssCodes||(S.ssCodes={}))[e.id]=v},()=>t('ss_codeDone'))},
  rvSet(el){const d=S.rvDraft||(S.rvDraft={scores:{}});d.scores[el.dataset.k]=+el.dataset.n;render()},
  rvSave(){const mk=rvMonthDef(),p=(typeof atPeople==='function'?atPeople(S.branch):[]).find(x=>x.id===(S.ssOpen||{}).id),d=S.rvDraft||{};if(!p)return;
    if(RV_KEYS.some(k=>!(+(d.scores||{})[k]>0))){toast(t('rv_needAll'));return}
    const data={mk,emp:p.id,empName:p.name,branch:S.branch,scores:Object.assign({},d.scores),punct:rvPunct(mk,p),note:String(d.note||'').trim(),by:ssBy(),at:nowIso()};data.avg=rvAvg(data);
    guard(async()=>{await X.put('reviews',mk+'_'+p.id,data);S.ssOpen=null;S.rvDraft=null},()=>t('st_saved'))}
});
document.addEventListener('input',ev=>{const el=ev.target;if(!el||!el.dataset)return;const k=el.dataset.in;
  if(k==='ssF'){(S.ssDraft||(S.ssDraft={}))[el.dataset.f]=el.value;return}if(k==='ssHrNote'){S.ssHrNote=el.value;return}if(k==='rvNote'&&S.rvDraft)S.rvDraft.note=el.value});
document.addEventListener('change',ev=>{const el=ev.target;if(!el)return;if(el.id==='ssMonth'&&/^\d{4}-\d{2}$/.test(el.value)){S.ssMonth=el.value;render()}if(el.id==='rvMonth'&&/^\d{4}-\d{2}$/.test(el.value)){S.rvMonth=el.value;render()}
  if(el.dataset&&el.dataset.in==='ssF'){(S.ssDraft||(S.ssDraft={}))[el.dataset.f]=el.value}});

/* payslips are written when HR approves the payroll; a signature stays while the net pay is unchanged */
async function slipsWrite(mk,rows,at){for(const [id,r] of Object.entries(rows||{})){const sid=mk+'_'+id,old=(S.slips||[]).find(x=>x.id===sid),keep=old&&old.signedAt&&Math.abs((+old.net||0)-(+r.net||0))<0.005;
  await X.put('slips',sid,{mk,emp:id,name:r.name||'',branch:r.branch||'',net:+r.net||0,row:r,approvedAt:at||nowIso(),sig:keep?old.sig||'':'',signedAt:keep?old.signedAt:''})}}
if(typeof LOG_SKIP!=='undefined')LOG_SKIP.add('slips');
/* the payroll page: who signed for this month */
if(typeof payrollView==='function'){const _pv=payrollView;payrollView=function(){const h=_pv(),mk=S.prMonth||monthKey(Date.now()),L=(S.slips||[]).filter(x=>x.mk===mk);if(!L.length)return h;
  const un=L.filter(x=>!x.signedAt);return h+`<div class="rp-sec"><h3>${t('ss_sigTitle')}</h3><p class="hint">${esc(t('ss_sigCount',{n:L.length-un.length,m:L.length}))}</p>${un.length?`<div class="hint">${esc(t('ss_unsigned'))}: ${un.map(x=>esc(x.name)).join('، ')}</div>`:''}</div>`}}
/* a leave request from the employee is matched to them directly */
{const _o=A.lrOpen;A.lrOpen=function(el){_o(el);const r=(S.leaveReqs||[]).find(x=>x.id===el.dataset.id);if(r&&r.emp&&empById(r.emp)&&S.hrDraft){S.hrDraft.emp=r.emp;render()}}}
/* the employee file: the self-service sign-in */
if(typeof empSheet==='function'){const _es=empSheet;empSheet=function(){const h=_es();const e=S.openEmp&&S.openEmp!=='new'?empById(S.openEmp):null;if(!e||S.role!=='hr')return h;const i=h.lastIndexOf('<div class="sh-foot">');return i<0?h:h.slice(0,i).replace(/<\/div>$/,'')+ssAccBlock(e)+'</div>'+h.slice(i)}}

/* ---------- data ---------- */
function ssLoadDemo(){const r=S.role;
  if(r==='emp'){const u=MEM('users').find(x=>x.id===S.userId),id=u&&u.emp||'';S.myEmpId=id;const mine=c=>MEM(c).filter(x=>x.emp===id);
    S.emps=MEM('employees').filter(e=>e.id===id);S.leaves=mine('leaves');S.leaveReqs=mine('leaveReqs');S.advances=mine('advances');S.att=mine('att');S.slips=mine('slips');S.selfReq=mine('selfReq');S.reviews=mine('reviews');return}
  if(r==='hr'){S.slips=MEM('slips');S.selfReq=MEM('selfReq');S.reviews=MEM('reviews');S.empUsers=MEM('users').filter(u=>u.role==='emp')}
  if(r==='finance')S.slips=MEM('slips');
  if(r==='manager')S.reviews=MEM('reviews');
  if(r==='branch')S.reviews=MEM('reviews').filter(x=>x.branch===S.branch)}
function ssStart(u,onErr){const r=S.role,list=(q,key,uu)=>(uu||u).push(q.onSnapshot(s=>{S[key]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  if(r==='emp'){S._ssU=[];u.push(()=>{(S._ssU||[]).forEach(f=>{try{f()}catch(e){}});S._ssU=[]});
    u.push(db.doc('users/'+S.userId).onSnapshot(s=>{const id=s.exists?s.data().emp||'':'';if(id===S.myEmpId)return;S.myEmpId=id;(S._ssU||[]).forEach(f=>{try{f()}catch(e){}});S._ssU=[];if(!id){S.emps=[];render();return}
      S._ssU.push(db.doc('employees/'+id).onSnapshot(d=>{S.emps=d.exists?[Object.assign({},d.data(),{id})]:[];render()},onErr));
      for(const [c,k] of [['leaves','leaves'],['leaveReqs','leaveReqs'],['advances','advances'],['att','att'],['slips','slips'],['selfReq','selfReq'],['reviews','reviews']])list(db.collection(c).where('emp','==',id),k,S._ssU)},onErr));return}
  const since=(()=>{const d=new Date();d.setMonth(d.getMonth()-3);return monthKey(d)})();
  if(r==='hr'){list(db.collection('slips').where('mk','>=',since),'slips');list(db.collection('selfReq'),'selfReq');list(db.collection('reviews').where('mk','>=',since),'reviews');list(db.collection('users').where('role','==','emp'),'empUsers')}
  if(r==='finance')list(db.collection('slips').where('mk','>=',since),'slips');
  if(r==='manager')list(db.collection('reviews').where('mk','>=',since),'reviews');
  if(r==='branch')list(db.collection('reviews').where('branch','==',S.branch),'reviews')}

/* ---------- pages ---------- */
const rvTodo=()=>{const d=new Date();if(d.getDate()>7)return 0;d.setDate(0);const mk=monthKey(d),P=typeof atPeople==='function'?atPeople(S.branch):[];return P.filter(p=>!rvOf(mk,p.id)).length};
EXT.tabs.push(
  {k:'me',l:'tab_me',roles:['emp'],view:ssMeView},
  {k:'mySlips',l:'tab_mySlips',roles:['emp'],view:ssSlipsView,badge:()=>{const n=ssUnsigned().length;return n?{b:n}:0}},
  {k:'myLeave',l:'tab_myLeave',roles:['emp'],view:ssLeaveView},
  {k:'myAdv',l:'tab_myAdv',roles:['emp'],view:ssAdvView},
  {k:'myAtt',l:'tab_myAtt',roles:['emp'],view:ssAttView},
  {k:'myRev',l:'tab_myRev',roles:['emp'],view:ssRevView},
  {k:'selfReqs',l:'tab_selfReqs',roles:['hr'],view:ssReqsView,badge:()=>{const n=(S.selfReq||[]).filter(x=>x.status==='pending').length;return n?{b:n}:0}},
  {k:'reviews',l:'tab_reviews',roles:['branch'],view:rvBranchView,badge:()=>{const n=rvTodo();return n?{b:n}:0}},
  {k:'reviewsAll',l:'tab_reviewsAll',roles:['hr','manager'],view:rvAllView});
EXT.sheets.push(()=>S.ssOpen?selfSheet():'');
EXT.close.push(()=>{S.ssOpen=null;S.rvDraft=null});
if(typeof NAV_ICON!=='undefined')Object.assign(NAV_ICON,{me:'idCard',mySlips:'receipt',myLeave:'calClock',myAdv:'wallet',myAtt:'clock',myRev:'award',selfReqs:'inbox',reviews:'award',reviewsAll:'award'});
if(typeof NAV_MAP!=='undefined')NAV_MAP.manager.reviewsAll='fol';

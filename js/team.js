/* Maskob — the branch team page (الفريق), a menu entry of its own for the branch.
   - Team notes: the branch manager (the branch code itself) posts notes with photos for the branch team; everyone signed
     in to that branch sees them here, nobody else.
       teamNotes/{id} {branch, text, photos, at, by}   photos beside it (photos.js)
   - Warnings: the branch manager raises a warning on one employee of the branch (level, reason, photos). Operations
     approves or rejects it with a note; on approval it becomes an approved HR warning form in the employee's file
     (forms, by:'ops', brWarn:id, photos copied), and the employee sees it on their self-service file page.
       brWarn/{id} {branch, staffId, emp, empName, empNo, level, reason, photos, status:'pending'|'approved'|'rejected',
                    at, by, decidedAt, decidedBy, opsNote, form}
   Operations decides on its page «إنذارات الفروع» under field follow-up. */

Object.assign(T,{
  tab_brTeam:['الفريق','Team','দল','ٹیم'],
  bm_staffAff:['شؤون الموظفين','Staff matters','কর্মী বিষয়','عملے کے امور'],
  tm_notes:['الملاحظات','Notes','নোট','نوٹس'],tm_warns:['الإنذارات','Warnings','সতর্কতা','وارننگز'],
  tm_newNote:['ملاحظة للفريق','Note for the team','দলের জন্য নোট','ٹیم کے لیے نوٹ'],
  tm_noteText:['نص الملاحظة','Note','নোট','نوٹ'],tm_send:['إرسال','Send','পাঠান','بھیجیں'],
  tm_noNotes:['لا توجد ملاحظات بعد.','No notes yet.','এখনো কোনো নোট নেই।','ابھی کوئی نوٹ نہیں۔'],
  tm_needText:['اكتب الملاحظة أو أرفق صورة.','Write the note or attach a photo.','নোট লিখুন বা ছবি যোগ করুন।','نوٹ لکھیں یا تصویر لگائیں۔'],
  tm_sent:['أُرسلت الملاحظة للفريق.','The note was sent to the team.','নোট দলে পাঠানো হয়েছে।','نوٹ ٹیم کو بھیج دیا گیا۔'],
  tm_newWarn:['رفع إنذار للتشغيل','Raise a warning to operations','অপারেশনে সতর্কতা পাঠান','آپریشنز کو وارننگ بھیجیں'],
  tm_emp:['الموظف','Employee','কর্মী','ملازم'],tm_pickEmp:['اختر الموظف','Pick the employee','কর্মী বাছুন','ملازم منتخب کریں'],
  tm_reason:['سبب الإنذار','Reason for the warning','সতর্কতার কারণ','وارننگ کی وجہ'],
  tm_needWarn:['اختر الموظف واكتب السبب.','Pick the employee and write the reason.','কর্মী বাছুন ও কারণ লিখুন।','ملازم منتخب کریں اور وجہ لکھیں۔'],
  tm_warnSent:['أُرسل الإنذار للتشغيل لاعتماده.','The warning was sent to operations for approval.','সতর্কতা অনুমোদনের জন্য অপারেশনে পাঠানো হয়েছে।','وارننگ منظوری کے لیے آپریشنز کو بھیج دی گئی۔'],
  tm_noWarns:['لا توجد إنذارات.','No warnings.','কোনো সতর্কতা নেই।','کوئی وارننگ نہیں۔'],
  tm_st_pending:['بانتظار اعتماد التشغيل','Waiting for operations','অপারেশনের অনুমোদনের অপেক্ষায়','آپریشنز کی منظوری کا انتظار'],
  tm_st_approved:['معتمد ومسجّل في ملف الموظف','Approved, in the employee file','অনুমোদিত, কর্মীর ফাইলে','منظور، ملازم کی فائل میں'],
  tm_st_rejected:['مرفوض','Rejected','প্রত্যাখ্যাত','مسترد'],
  tm_withdraw:['سحب الإنذار','Withdraw','প্রত্যাহার','واپس لیں'],tm_withdrawn:['سُحب الإنذار.','The warning was withdrawn.','সতর্কতা প্রত্যাহার করা হয়েছে।','وارننگ واپس لے لی گئی۔'],
  tm_opsNote:['ملاحظة التشغيل','Operations note','অপারেশনের নোট','آپریشنز کا نوٹ'],
  tm_mgrOnly:['يرسل الملاحظات ويرفع الإنذارات مدير الفرع.','The branch manager posts notes and raises warnings.','শাখা ব্যবস্থাপক নোট ও সতর্কতা পাঠান।','برانچ مینیجر نوٹس اور وارننگز بھیجتا ہے۔'],
  tab_brWarnOps:['إنذارات الفروع','Branch warnings','শাখার সতর্কতা','برانچ وارننگز'],
  tm_approve:['اعتماد وإرسال للموارد','Approve and send to HR','অনুমোদন করে HR-এ পাঠান','منظور کر کے HR کو بھیجیں'],
  tm_reject:['رفض','Reject','প্রত্যাখ্যান','مسترد'],tm_needReject:['اكتب سبب الرفض في ملاحظة التشغيل.','Write the reason in the operations note.','অপারেশনের নোটে কারণ লিখুন।','آپریشنز کے نوٹ میں وجہ لکھیں۔'],
  tm_approved:['اعتُمد الإنذار وسُجّل في ملف الموظف لدى الموارد البشرية.','Approved and recorded in the employee file at HR.','অনুমোদিত ও HR-এ কর্মীর ফাইলে নথিভুক্ত।','منظور اور HR میں ملازم کی فائل میں درج۔'],
  tm_rejected:['رُفض الإنذار.','The warning was rejected.','সতর্কতা প্রত্যাখ্যাত।','وارننگ مسترد۔'],
  tm_pendingN:['بانتظار القرار','Waiting','অপেক্ষমাণ','زیر التوا'],tm_done:['تم البت فيها','Decided','সিদ্ধান্ত হয়েছে','فیصلہ ہو چکا'],
  tm_raisedBy:['رفعه فرع {b} يوم {d}','Raised by branch {b} on {d}','{b} শাখা {d} তারিখে পাঠিয়েছে','برانچ {b} نے {d} کو بھیجی'],
  tm_formReason:['إنذار رفعه مدير فرع {b} يوم {d} واعتمده التشغيل.','Warning raised by the {b} branch manager on {d}, approved by operations.','{b} শাখা ব্যবস্থাপকের {d} তারিখের সতর্কতা, অপারেশন অনুমোদিত।','{b} برانچ مینیجر کی {d} کی وارننگ، آپریشنز سے منظور۔'],
  tm_sure:['اضغط مرة أخرى للتأكيد','Tap again to confirm','নিশ্চিত করতে আবার চাপুন','تصدیق کے لیے دوبارہ دبائیں'],
  tm_myWarns:['الإنذارات','Warnings','সতর্কতা','وارننگز']
});

const tmMgr=()=>S.role==='branch'&&!(S.userId&&S.realRole!=='owner');
const tmLvl=l=>t('fl_'+(['1','2','3'].includes(String(l))?l:'1'));
const tmWhen=x=>{try{return dateLabel(dayKey(new Date(x.at)))}catch(e){return''}};
const tmPending=()=>(S.brWarn||[]).filter(x=>x.status==='pending');

/* ---------- the branch page ---------- */
function tmNotesHtml(){const L=[...(S.teamNotes||[])].sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,40),D=S.tmNote||(S.tmNote={text:''});
  const form=tmMgr()?`<div class="box" style="margin-bottom:12px"><b>${esc(t('tm_newNote'))}</b>
    <textarea class="field" rows="3" data-in="tmNote" placeholder="${esc(t('tm_noteText'))}" style="margin-top:6px">${esc(D.text||'')}</textarea>
    ${phBlock('teamNotes',null,{branch:S.branch})}
    <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sun" data-act="tmSendNote">${esc(t('tm_send'))}</button></div></div>`:`<p class="hint keep">${esc(t('tm_mgrOnly'))}</p>`;
  return form+(L.length?`<div class="list">${L.map(n=>`<div class="box" style="margin-bottom:8px">
      <div class="row" style="justify-content:space-between;gap:8px"><span class="hint">${esc(tmWhen(n))}${n.by?' · '+esc(n.by):''}</span>
      ${tmMgr()?`<button class="btn btn-ghost rp-btn" data-act="tmDelNote" data-id="${esc(n.id)}">${S.confirm==='tmDel'+n.id?esc(t('confirmDel')):esc(t('del'))}</button>`:''}</div>
      ${n.text?`<p style="white-space:pre-wrap;margin:6px 0 0">${esc(n.text)}</p>`:''}
      ${+n.photos?phBlock('teamNotes',n.id,{readOnly:true}):''}</div>`).join('')}</div>`:`<div class="empty">${esc(t('tm_noNotes'))}</div>`)}
function tmWarnCard(w,ops){return`<div class="box" style="margin-bottom:8px">
  <div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${esc(w.empName||'')} — ${esc(tmLvl(w.level))}</b>
    <span class="tag${w.status==='rejected'?' ret':''}">${esc(t('tm_st_'+w.status))}</span></div>
  <div class="hint">${esc(ops?t('tm_raisedBy',{b:w.branch,d:tmWhen(w)}):tmWhen(w))}</div>
  <p style="white-space:pre-wrap;margin:6px 0 0">${esc(w.reason||'')}</p>
  ${w.opsNote?`<p class="hint keep" style="margin-top:4px"><b>${esc(t('tm_opsNote'))}:</b> ${esc(w.opsNote)}</p>`:''}
  ${+w.photos?phBlock('brWarn',w.id,{readOnly:true,title:'ph_proof'}):''}
  ${ops&&w.status==='pending'?`<textarea class="field" rows="2" data-in="tmOps" data-id="${esc(w.id)}" placeholder="${esc(t('tm_opsNote'))}" style="margin-top:8px">${esc((S.tmOps||{})[w.id]||'')}</textarea>
    <div class="row" style="justify-content:flex-end;gap:6px;margin-top:6px"><button class="btn btn-ghost" data-act="tmReject" data-id="${esc(w.id)}">${esc(t('tm_reject'))}</button>
    <button class="btn btn-sun" data-act="tmApprove" data-id="${esc(w.id)}">${S.confirm==='tmAp'+w.id?esc(t('tm_sure')):esc(t('tm_approve'))}</button></div>`:''}
  ${!ops&&tmMgr()&&w.status==='pending'?`<div class="row" style="justify-content:flex-end;margin-top:6px"><button class="btn btn-ghost rp-btn" data-act="tmWithdraw" data-id="${esc(w.id)}">${S.confirm==='tmWd'+w.id?esc(t('tm_sure')):esc(t('tm_withdraw'))}</button></div>`:''}</div>`}
function tmWarnsHtml(){const D=S.tmWarn||(S.tmWarn={staffId:'',level:'1',reason:''}),st=activeStaff(S.branch);
  const L=[...(S.brWarn||[])].sort((a,b)=>String(b.at).localeCompare(String(a.at)));
  return`<div class="box" style="margin-bottom:12px"><b>${esc(t('tm_newWarn'))}</b>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-top:6px"><label style="display:block"><span class="hint keep">${esc(t('tm_emp'))}</span><select class="field" data-in="tmWarn" data-f="staffId"><option value="">${esc(t('tm_pickEmp'))}</option>${st.map(s=>`<option value="${esc(s.id)}" ${D.staffId===s.id?'selected':''}>${esc(s.name)}${s.no?' #'+esc(s.no):''}</option>`).join('')}</select></label>
    <label style="display:block"><span class="hint keep">${esc(t('fm_level'))}</span><select class="field" data-in="tmWarn" data-f="level">${['1','2','3'].map(l=>`<option value="${l}" ${D.level===l?'selected':''}>${esc(t('fl_'+l))}</option>`).join('')}</select></label></div>
    <label style="display:block"><span class="hint keep">${esc(t('tm_reason'))}</span><textarea class="field" rows="3" data-in="tmWarn" data-f="reason">${esc(D.reason||'')}</textarea></label>
    ${phBlock('brWarn',null,{branch:S.branch,title:'ph_proof'})}
    ${!st.length?`<p class="hint keep">${esc(t('sh_noStaff'))}</p>`:''}
    <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sun" data-act="tmSendWarn">${esc(t('tm_send'))}</button></div></div>
  ${L.length?L.map(w=>tmWarnCard(w,false)).join(''):`<div class="empty">${esc(t('tm_noWarns'))}</div>`}`}
function tmView(){const tb=tmMgr()?(S.tmTab||'notes'):'notes';
  return`<h2>${t('tab_brTeam')}</h2>
  ${tmMgr()?`<div class="kind" role="tablist" style="margin-bottom:10px">${['notes','warns'].map(k=>`<button role="tab" aria-selected="${tb===k}" data-act="tmTab" data-k="${k}">${esc(t('tm_'+k))}${k==='warns'&&tmPending().length?` <span class="badge num">${tmPending().length}</span>`:''}</button>`).join('')}</div>`:''}
  ${tb==='warns'?tmWarnsHtml():tmNotesHtml()}`}

/* ---------- operations ---------- */
function tmOpsView(){const L=[...(S.brWarn||[])].sort((a,b)=>String(b.at).localeCompare(String(a.at))),P=L.filter(x=>x.status==='pending'),D=L.filter(x=>x.status!=='pending').slice(0,30);
  return`<h2>${t('tab_brWarnOps')}</h2>
  <h3 style="margin:8px 0">${esc(t('tm_pendingN'))} (${P.length})</h3>${P.length?P.map(w=>tmWarnCard(w,true)).join(''):`<div class="empty">${esc(t('tm_noWarns'))}</div>`}
  ${D.length?`<h3 style="margin:16px 0 8px">${esc(t('tm_done'))}</h3>${D.map(w=>tmWarnCard(w,true)).join('')}`:''}`}

Object.assign(A,{
  tmTab(el){S.tmTab=el.dataset.k;render()},
  tmSendNote(){if(!tmMgr())return;const D=S.tmNote||{},text=String(D.text||'').trim(),n=phCount('teamNotes',null)||0;if(!text&&!n){toast(t('tm_needText'));return}
    const id=hrId('N');guard(async()=>{await X.put('teamNotes',id,{branch:S.branch,text,photos:n,at:nowIso(),by:S.userName||''});await phCommit('teamNotes',null,id,S.branch);S.tmNote={text:''}},()=>t('tm_sent'))},
  tmDelNote(el){const id=el.dataset.id;if(S.confirm!=='tmDel'+id){S.confirm='tmDel'+id;render();return}
    guard(async()=>{try{const P=await PH_STORE.list('teamNotes',id);for(const p of P)await PH_STORE.del('teamNotes',id,p.pid)}catch(e){}await X.del('teamNotes',id);S.confirm=null},()=>t('li_deleted'))},
  tmSendWarn(){if(!tmMgr())return;const D=S.tmWarn||{},reason=String(D.reason||'').trim(),st=activeStaff(S.branch).find(x=>x.id===D.staffId);
    if(!st||!reason){toast(t('tm_needWarn'));return}
    const id=hrId('W'),n=phCount('brWarn',null)||0;
    guard(async()=>{await X.put('brWarn',id,{branch:S.branch,staffId:st.id,emp:st.emp||'',empName:st.name,empNo:String(st.no||''),level:String(D.level||'1'),reason,photos:n,
      status:'pending',at:nowIso(),by:S.userName||''});await phCommit('brWarn',null,id,S.branch);S.tmWarn={staffId:'',level:'1',reason:''}},()=>t('tm_warnSent'))},
  tmWithdraw(el){const id=el.dataset.id,w=(S.brWarn||[]).find(x=>x.id===id);if(!w||w.status!=='pending')return;if(S.confirm!=='tmWd'+id){S.confirm='tmWd'+id;render();return}
    guard(async()=>{try{const P=await PH_STORE.list('brWarn',id);for(const p of P)await PH_STORE.del('brWarn',id,p.pid)}catch(e){}await X.del('brWarn',id);S.confirm=null},()=>t('tm_withdrawn'))},
  tmApprove(el){const id=el.dataset.id,w=(S.brWarn||[]).find(x=>x.id===id);if(!w||w.status!=='pending')return;if(S.confirm!=='tmAp'+id){S.confirm='tmAp'+id;render();return}
    const tm=nowIso(),note=String((S.tmOps||{})[id]||'').trim(),by=S.userName||roleL(S.realRole||S.role),day=dayKey(new Date(w.at)),fid=hrId('F');
    guard(async()=>{let P=[];try{P=await PH_STORE.list('brWarn',id)}catch(e){}
      await X.put('forms',fid,{branch:w.branch,staffId:w.staffId,emp:w.emp||'',empName:w.empName,empNo:w.empNo||'',type:'warning',date:day,
        reason:t('tm_formReason',{b:w.branch,d:dateLabel(day)})+'\n'+w.reason+(note?'\n'+note:''),amount:null,days:null,level:String(w.level||'1'),
        status:'approved',by:'ops',brWarn:id,photos:P.length,createdAt:tm,decidedAt:tm});
      for(const p of P)await PH_STORE.put('forms',fid,p.pid,p.data,w.branch);
      await X.upd('brWarn',id,{status:'approved',decidedAt:tm,decidedBy:by,opsNote:note,form:fid});S.confirm=null},()=>t('tm_approved'))},
  tmReject(el){const id=el.dataset.id,w=(S.brWarn||[]).find(x=>x.id===id);if(!w||w.status!=='pending')return;const note=String((S.tmOps||{})[id]||'').trim();
    if(!note){toast(t('tm_needReject'));return}
    guard(async()=>{await X.upd('brWarn',id,{status:'rejected',decidedAt:nowIso(),decidedBy:S.userName||roleL(S.realRole||S.role),opsNote:note,form:''})},()=>t('tm_rejected'))}
});
document.addEventListener('input',ev=>{const el=ev.target,k=el.dataset&&el.dataset.in;if(!k)return;
  if(k==='tmNote'){(S.tmNote||(S.tmNote={})).text=el.value}
  else if(k==='tmWarn'){(S.tmWarn||(S.tmWarn={level:'1'}))[el.dataset.f]=el.value}
  else if(k==='tmOps'){(S.tmOps||(S.tmOps={}))[el.dataset.id]=el.value}});
document.addEventListener('change',ev=>{const el=ev.target;if(el.dataset&&el.dataset.in==='tmWarn'&&el.tagName==='SELECT'){(S.tmWarn||(S.tmWarn={level:'1'}))[el.dataset.f]=el.value;render()}});

EXT.tabs.push({k:'brTeam',l:'tab_brTeam',roles:['branch'],view:tmView,badge:()=>tmMgr()?tmPending().length:0},
  {k:'brWarnOps',l:'tab_brWarnOps',roles:['manager'],view:tmOpsView,badge:()=>tmPending().length});

/* the employee sees their approved warnings on their file page */
if(typeof ssMeView==='function'){const _v=ssMeView;ssMeView=function(){const h=_v(),L=[...(S.myWarn||[])].sort((a,b)=>String(b.at).localeCompare(String(a.at)));if(!L.length)return h;
  return h+`<div class="rp-sec"><h3>${esc(t('tm_myWarns'))}</h3>${L.map(w=>`<div class="box" style="margin-bottom:8px"><b>${esc(tmLvl(w.level))}</b> <span class="hint">· ${esc(tmWhen(w))} · ${esc(w.branch)}</span>
    <p style="white-space:pre-wrap;margin:6px 0 0">${esc(w.reason||'')}</p>${w.opsNote?`<p class="hint keep">${esc(w.opsNote)}</p>`:''}</div>`).join('')}</div>`};
  const tb=EXT.tabs.find(x=>x.k==='me');if(tb)tb.view=ssMeView}

/* ---------- data ---------- */
function tmLoadDemo(){const r=S.role;
  if(r==='branch'){S.teamNotes=MEM('teamNotes').filter(x=>x.branch===S.branch);S.brWarn=MEM('brWarn').filter(x=>x.branch===S.branch)}
  else if(r==='manager')S.brWarn=MEM('brWarn');
  else if(r==='emp'){const u=MEM('users').find(x=>x.id===S.userId),id=u&&u.emp||'';S.myWarn=id?MEM('brWarn').filter(x=>x.emp===id&&x.status==='approved'):[]}}
function tmStart(u,onErr){const r=S.role,list=(q,key)=>u.push(q.onSnapshot(s=>{S[key]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  if(r==='branch'&&S.branch){list(db.collection('teamNotes').where('branch','==',S.branch),'teamNotes');list(db.collection('brWarn').where('branch','==',S.branch),'brWarn')}
  else if(r==='manager')list(db.collection('brWarn'),'brWarn');
  else if(r==='emp'){let un=null;u.push(()=>{if(un)un()});
    u.push(db.doc('users/'+S.userId).onSnapshot(s=>{const id=s.exists?s.data().emp||'':'';if(un){un();un=null}S.myWarn=[];if(!id){render();return}
      un=db.collection('brWarn').where('emp','==',id).where('status','==','approved').onSnapshot(q=>{S.myWarn=q.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr)},onErr))}}

/* ---------- team notes in the employee's self-service, with a device alert ----------
   An entry named after the employee's branch lists the branch manager's notes; its count is the notes not opened yet
   (kept on the device). A new note shows a phone/device notification (when alerts are allowed and the app is open or
   in the background) or a message on screen. Operations gets the same kind of alert for each new branch warning. */
Object.assign(T,{
  tab_myTeam:['الفرع','Branch','শাখা','برانچ'],
  tm_branchOf:['فرع {b}','{b} branch','{b} শাখা','{b} برانچ'],
  tm_newNoteAl:['ملاحظة جديدة من مدير الفرع','New note from the branch manager','শাখা ব্যবস্থাপকের নতুন নোট','برانچ مینیجر کا نیا نوٹ'],
  tm_newWarnAl:['إنذار جديد من فرع {b}: {n}','New warning from {b}: {n}','{b} থেকে নতুন সতর্কতা: {n}','{b} سے نئی وارننگ: {n}'],
  tm_alHint:['فعّل إشعارات الجهاز لتصلك ملاحظات الفرع على الجوال.','Turn on device alerts to get branch notes on your phone.','শাখার নোট ফোনে পেতে ডিভাইস সতর্কতা চালু করুন।','برانچ کے نوٹس فون پر پانے کے لیے ڈیوائس الرٹس آن کریں۔']
});
const tmEmpB=()=>{const e=typeof ssMe==='function'?ssMe():null;return e&&e.branch||''};
const tmSeenKey=()=>'tm.seen.'+(S.myEmpId||S.userId||'');
const tmSeen=()=>{try{return localStorage.getItem(tmSeenKey())||''}catch(e){return''}};
const tmUnread=()=>{const s=tmSeen();return(S.empNotes||[]).filter(n=>String(n.at)>s).length};
function tmDevice(title,body,tag){
  if(typeof Notification!=='undefined'&&Notification.permission==='granted'&&document.hidden){const opt={body,tag,renotify:true,icon:'maskob-wordmark.png'};
    if(navigator.serviceWorker&&navigator.serviceWorker.ready)navigator.serviceWorker.ready.then(r=>r.showNotification(title,opt)).catch(()=>{try{new Notification(title,opt)}catch(e){}});
    else try{new Notification(title,opt)}catch(e){}}
  else toast(title+(body?' — '+body:''))}
/* new records after the first load ring once */
function tmRing(key,L,fn){const K=S._tmKnown||(S._tmKnown={}),ids=new Set(L.map(x=>x.id));
  if(!K[key]){K[key]=ids;return}const fresh=L.filter(x=>!K[key].has(x.id));K[key]=ids;fresh.forEach(fn)}
function tmEmpView(){const b=tmEmpB(),L=[...(S.empNotes||[])].sort((a,c)=>String(c.at).localeCompare(String(a.at))).slice(0,60);
  const top=L[0];if(top&&String(top.at)>tmSeen())try{localStorage.setItem(tmSeenKey(),String(top.at))}catch(e){}
  const al=typeof Notification!=='undefined'&&Notification.permission==='default'?`<div class="note-bar" style="margin-bottom:10px"><span>${esc(t('tm_alHint'))}</span> <button class="btn btn-navy rp-btn" data-act="alOn">${esc(t('al_enable'))}</button></div>`:'';
  return`<h2>${esc(b?t('tm_branchOf',{b:placeL(b)}):t('tab_myTeam'))}</h2>${al}
  ${L.length?L.map(n=>`<div class="box" style="margin-bottom:8px"><span class="hint">${esc(tmWhen(n))}</span>
    ${n.text?`<p style="white-space:pre-wrap;margin:6px 0 0">${esc(n.text)}</p>`:''}${+n.photos?phBlock('teamNotes',n.id,{readOnly:true}):''}</div>`).join(''):`<div class="empty">${esc(t('tm_noNotes'))}</div>`}`}
EXT.tabs.push({k:'myTeam',l:'tab_myTeam',roles:['emp'],view:tmEmpView,badge:()=>S.tab==='myTeam'?0:tmUnread()});
if(typeof AL_SKIP!=='undefined'){AL_SKIP.add('myTeam');AL_SKIP.add('brWarnOps')}
/* the entry carries the branch name; the live notes follow the employee's branch */
{const _t=tabsFor;tabsFor=function(){const L=_t();if(S.role!=='emp')return L;tmEmpSync();const b=tmEmpB();
  return L.map(x=>x.k==='myTeam'&&b?Object.assign({},x,{l:t('tm_branchOf',{b:placeL(b)})}):x)}}
function tmEmpSync(){if(!S.fb)return;const b=tmEmpB();if(b===S._tmB)return;S._tmB=b;if(S._tmUn){S._tmUn();S._tmUn=null}S.empNotes=[];if(!b)return;
  S._tmUn=db.collection('teamNotes').where('branch','==',b).onSnapshot(s=>{S.empNotes=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));
    tmRing('notes',S.empNotes,n=>tmDevice(t('tm_branchOf',{b:placeL(b)})+' — '+t('tm_newNoteAl'),String(n.text||'').slice(0,140),'maskob-note-'+n.id));render()},()=>{})}
{const _ld=tmLoadDemo;tmLoadDemo=function(){_ld();if(S.role==='emp'){const u=MEM('users').find(x=>x.id===S.userId),e=u&&MEM('employees').find(x=>x.id===u.emp);
    S.empNotes=e&&e.branch?MEM('teamNotes').filter(x=>x.branch===e.branch):[];tmRing('notes',S.empNotes,n=>tmDevice(t('tm_newNoteAl'),String(n.text||'').slice(0,140),'maskob-note-'+n.id))}
  if(S.role==='manager')tmRing('warn',tmPending(),w=>tmDevice(t('tm_newWarnAl',{b:w.branch,n:w.empName}),String(w.reason||'').slice(0,140),'maskob-warn-'+w.id))}}
{const _st=tmStart;tmStart=function(u,onErr){S._tmKnown={};
  if(S.role==='emp'){u.push(()=>{if(S._tmUn)S._tmUn();S._tmUn=null;S._tmB=null});return _st(u,onErr)}
  if(S.role==='manager'){u.push(db.collection('brWarn').where('status','==','pending').onSnapshot(s=>{
    tmRing('warn',s.docs.map(d=>Object.assign({},d.data(),{id:d.id})),w=>tmDevice(t('tm_newWarnAl',{b:w.branch,n:w.empName}),String(w.reason||'').slice(0,140),'maskob-warn-'+w.id))},onErr))}
  return _st(u,onErr)}}

/* ---------- the employee's reply to an approved warning (حق الرد) ----------
   On their file page the employee writes one reply to each approved warning; it is kept on the warning (reply, replyAt),
   shown to the branch, to operations on «إنذارات الفروع» and to HR on the warning form; operations and HR get an alert. */
/* ---------- quick thanks (شكر وتقدير) ----------
   The branch manager thanks an employee of the branch in two taps: brThanks/{id} {branch, staffId, emp, empName, text, at, by,
   form}; an approved HR form of type 'thanks' goes to the employee's file at once, and the employee sees it on their file page
   with a device alert. */
Object.assign(T,{
  tm_reply:['ردّك على الإنذار','Your reply to the warning','সতর্কতার উত্তর','وارننگ پر آپ کا جواب'],
  tm_replyPh:['اكتب توضيحك أو ردّك، يصل للتشغيل والموارد البشرية ويُحفظ مع الإنذار.','Write your explanation; it reaches operations and HR and is kept with the warning.','আপনার ব্যাখ্যা লিখুন; এটি অপারেশন ও HR-এ যাবে।','اپنی وضاحت لکھیں؛ یہ آپریشنز اور HR تک جائے گی۔'],
  tm_replySend:['إرسال الرد','Send reply','উত্তর পাঠান','جواب بھیجیں'],tm_replySent:['أُرسل ردّك.','Your reply was sent.','উত্তর পাঠানো হয়েছে।','جواب بھیج دیا گیا۔'],
  tm_needReply:['اكتب الرد أولاً.','Write the reply first.','আগে উত্তর লিখুন।','پہلے جواب لکھیں۔'],
  tm_empReply:['ردّ الموظف','Employee reply','কর্মীর উত্তর','ملازم کا جواب'],
  tm_newReplyAl:['ردّ {n} على إنذاره','{n} replied to the warning','{n} সতর্কতার উত্তর দিয়েছেন','{n} نے وارننگ کا جواب دیا'],
  tm_thanks:['شكر وتقدير','Thanks','ধন্যবাদ','شکریہ'],
  tm_thanksNew:['شكر موظف','Thank an employee','কর্মীকে ধন্যবাদ','ملازم کا شکریہ'],
  tm_thanksText:['نص الشكر','Message','বার্তা','پیغام'],
  tm_thanksP1:['شكراً على التزامك وانضباطك','Thank you for your commitment','আপনার নিষ্ঠার জন্য ধন্যবাদ','آپ کی پابندی کا شکریہ'],
  tm_thanksP2:['أداء مميز اليوم، الله يعطيك العافية','Great work today','আজ চমৎকার কাজ','آج بہترین کام'],
  tm_thanksP3:['تعاملك الراقي مع العملاء محل تقدير','Your care for customers is appreciated','গ্রাহকদের প্রতি আপনার যত্ন প্রশংসনীয়','گاہکوں سے آپ کا اچھا برتاؤ قابلِ قدر ہے'],
  tm_thanksP4:['شكراً على مساعدة زملائك','Thank you for helping your colleagues','সহকর্মীদের সাহায্যের জন্য ধন্যবাদ','ساتھیوں کی مدد کا شکریہ'],
  tm_needThanks:['اختر الموظف واكتب الشكر.','Pick the employee and write the message.','কর্মী বাছুন ও বার্তা লিখুন।','ملازم منتخب کریں اور پیغام لکھیں۔'],
  tm_thanksSent:['وصل الشكر للموظف وسُجّل في ملفه.','The thanks reached the employee and is in their file.','ধন্যবাদ পৌঁছেছে ও ফাইলে রাখা হয়েছে।','شکریہ پہنچ گیا اور فائل میں محفوظ ہے۔'],
  tm_noThanks:['لا يوجد شكر بعد.','No thanks yet.','এখনো কিছু নেই।','ابھی کچھ نہیں۔'],
  tm_newThanksAl:['شكر وتقدير من مدير الفرع','Thanks from the branch manager','শাখা ব্যবস্থাপকের ধন্যবাদ','برانچ مینیجر کی طرف سے شکریہ']
});
/* the branch page gets a third tab */
{const _v=tmView;tmView=function(){if(!tmMgr()||S.tmTab!=='thanks')return _v().replace(/(<button role="tab" aria-selected="(?:true|false)" data-act="tmTab" data-k="warns">[\s\S]*?<\/button>)/,`$1<button role="tab" aria-selected="false" data-act="tmTab" data-k="thanks">${esc(t('tm_thanks'))}</button>`);
  const tabs=`<div class="kind" role="tablist" style="margin-bottom:10px">${['notes','warns','thanks'].map(k=>`<button role="tab" aria-selected="${k==='thanks'}" data-act="tmTab" data-k="${k}">${esc(t(k==='thanks'?'tm_thanks':'tm_'+k))}${k==='warns'&&tmPending().length?` <span class="badge num">${tmPending().length}</span>`:''}</button>`).join('')}</div>`;
  return`<h2>${t('tab_brTeam')}</h2>${tabs}${tmThanksHtml()}`};
  const tb=EXT.tabs.find(x=>x.k==='brTeam');if(tb)tb.view=tmView}
function tmThanksHtml(){const D=S.tmTh||(S.tmTh={staffId:'',text:''}),st=activeStaff(S.branch),L=[...(S.brThanks||[])].sort((a,b)=>String(b.at).localeCompare(String(a.at))).slice(0,40);
  return`<div class="box" style="margin-bottom:12px"><b>${esc(t('tm_thanksNew'))}</b>
    <label style="display:block;margin-top:6px"><span class="hint keep">${esc(t('tm_emp'))}</span><select class="field" data-in="tmTh" data-f="staffId"><option value="">${esc(t('tm_pickEmp'))}</option>${st.map(s=>`<option value="${esc(s.id)}" ${D.staffId===s.id?'selected':''}>${esc(s.name)}${s.no?' #'+esc(s.no):''}</option>`).join('')}</select></label>
    <div class="filters" style="margin:8px 0">${['tm_thanksP1','tm_thanksP2','tm_thanksP3','tm_thanksP4'].map(k=>`<button class="chip" aria-pressed="${D.text===t(k)}" data-act="tmThPick" data-k="${k}">${esc(t(k))}</button>`).join('')}</div>
    <label style="display:block"><span class="hint keep">${esc(t('tm_thanksText'))}</span><textarea class="field" rows="2" data-in="tmTh" data-f="text">${esc(D.text||'')}</textarea></label>
    <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-sun" data-act="tmThSend">${esc(t('tm_send'))}</button></div></div>
  ${L.length?L.map(x=>`<div class="box" style="margin-bottom:8px"><b>${esc(x.empName||'')}</b> <span class="hint">· ${esc(tmWhen(x))}</span><p style="white-space:pre-wrap;margin:6px 0 0">${esc(x.text||'')}</p></div>`).join(''):`<div class="empty">${esc(t('tm_noThanks'))}</div>`}`}
/* the reply on the cards of the branch and operations */
{const _c=tmWarnCard;tmWarnCard=function(w,ops){const h=_c(w,ops);if(!w.reply)return h;
  return h.replace(/<\/div>$/,`<div class="note-bar" style="margin-top:8px"><b>${esc(t('tm_empReply'))}:</b> <span style="white-space:pre-wrap">${esc(w.reply)}</span> <span class="hint">· ${esc(w.replyAt?dateLabel(dayKey(new Date(w.replyAt))):'')}</span></div></div>`)}}
/* the employee's file page: thanks first, then warnings with the reply box */
{const _v=ssMeView;ssMeView=function(){let h=_v();const TH=[...(S.myThanks||[])].sort((a,b)=>String(b.at).localeCompare(String(a.at))),W=S.myWarn||[];
  if(W.length){const D=S.tmRep||(S.tmRep={});
    W.forEach(w=>{const box=w.reply?`<div class="note-bar" style="margin-top:6px"><b>${esc(t('tm_reply'))}:</b> <span style="white-space:pre-wrap">${esc(w.reply)}</span></div>`
      :`<textarea class="field" rows="2" data-in="tmRep" data-id="${esc(w.id)}" placeholder="${esc(t('tm_replyPh'))}" style="margin-top:8px">${esc(D[w.id]||'')}</textarea>
        <div class="row" style="justify-content:flex-end;margin-top:6px"><button class="btn btn-navy rp-btn" data-act="tmRepSend" data-id="${esc(w.id)}">${esc(t('tm_replySend'))}</button></div>`;
      const reason=esc(w.reason||'');const i=h.indexOf(`<p style="white-space:pre-wrap;margin:6px 0 0">${reason}</p>`);
      if(i>=0){const j=h.indexOf('</div>',i);h=h.slice(0,j)+box+h.slice(j)}})}
  if(!TH.length)return h;
  const sec=`<div class="rp-sec"><h3>${esc(t('tm_thanks'))}</h3>${TH.map(x=>`<div class="box" style="margin-bottom:8px">${typeof ico==='function'?ico('spark'):''} <span class="hint">${esc(tmWhen(x))} · ${esc(x.branch)}</span><p style="white-space:pre-wrap;margin:6px 0 0">${esc(x.text||'')}</p></div>`).join('')}</div>`;
  const k=h.indexOf(`<div class="rp-sec"><h3>${esc(t('tm_myWarns'))}</h3>`);return k<0?h+sec:h.slice(0,k)+sec+h.slice(k)};
  const tb=EXT.tabs.find(x=>x.k==='me');if(tb)tb.view=ssMeView}
/* HR sees the reply on the warning form */
if(typeof formSheet==='function'){const _f=formSheet;formSheet=function(){const h=_f(),f=(S.forms||[]).find(x=>x.id===S.openForm);if(!h||!f||!f.brWarn)return h;
  const w=(S.brWarn||[]).find(x=>x.id===f.brWarn);if(!w||!w.reply)return h;
  return h.replace('<div class="sh-foot">',`<div class="box" style="margin:0 16px 10px"><h4>${esc(t('tm_empReply'))}</h4><div dir="auto" style="white-space:pre-wrap">${esc(w.reply)}</div><div class="hint">${esc(w.replyAt?dateLabel(dayKey(new Date(w.replyAt))):'')}</div></div><div class="sh-foot">`)}}
Object.assign(A,{
  tmThPick(el){(S.tmTh||(S.tmTh={})).text=t(el.dataset.k);render()},
  tmThSend(){if(!tmMgr())return;const D=S.tmTh||{},text=String(D.text||'').trim(),st=activeStaff(S.branch).find(x=>x.id===D.staffId);
    if(!st||!text){toast(t('tm_needThanks'));return}
    const id=hrId('T'),fid=hrId('F'),tm=nowIso();
    guard(async()=>{await X.put('forms',fid,{branch:S.branch,staffId:st.id,emp:st.emp||'',empName:st.name,empNo:String(st.no||''),type:'thanks',date:dayKey(Date.now()),
        reason:text,amount:null,days:null,level:null,status:'approved',by:'branch',thanks:id,createdAt:tm,decidedAt:tm});
      await X.put('brThanks',id,{branch:S.branch,staffId:st.id,emp:st.emp||'',empName:st.name,text,at:tm,by:S.userName||'',form:fid});S.tmTh={staffId:'',text:''}},()=>t('tm_thanksSent'))},
  tmRepSend(el){const id=el.dataset.id,w=(S.myWarn||[]).find(x=>x.id===id);if(!w||w.reply)return;const r=String((S.tmRep||{})[id]||'').trim();if(!r){toast(t('tm_needReply'));return}
    guard(async()=>{await X.upd('brWarn',id,{reply:r,replyAt:nowIso()});if(S.tmRep)delete S.tmRep[id]},()=>t('tm_replySent'))}
});
document.addEventListener('input',ev=>{const el=ev.target,k=el.dataset&&el.dataset.in;if(!k)return;
  if(k==='tmTh')(S.tmTh||(S.tmTh={}))[el.dataset.f]=el.value;
  else if(k==='tmRep')(S.tmRep||(S.tmRep={}))[el.dataset.id]=el.value});
document.addEventListener('change',ev=>{const el=ev.target;if(el.dataset&&el.dataset.in==='tmTh'&&el.tagName==='SELECT'){(S.tmTh||(S.tmTh={}))[el.dataset.f]=el.value;render()}});
/* data: the branch's thanks, the employee's thanks, and HR's view of warnings for replies; alerts on new thanks and replies */
const tmReplies=()=>(S.brWarn||[]).filter(x=>x.reply);
{const _ld=tmLoadDemo;tmLoadDemo=function(){_ld();const r=S.role;
  if(r==='branch')S.brThanks=MEM('brThanks').filter(x=>x.branch===S.branch);
  if(r==='hr')S.brWarn=MEM('brWarn').filter(x=>x.status==='approved');
  if(r==='emp'){const u=MEM('users').find(x=>x.id===S.userId),id=u&&u.emp||'';S.myThanks=id?MEM('brThanks').filter(x=>x.emp===id):[];
    tmRing('thanks',S.myThanks,x=>tmDevice(t('tm_newThanksAl'),String(x.text||'').slice(0,140),'maskob-thanks-'+x.id))}
  if(r==='manager'||r==='hr')tmRing('reply',tmReplies(),w=>tmDevice(t('tm_newReplyAl',{n:w.empName}),String(w.reply||'').slice(0,140),'maskob-reply-'+w.id))}}
{const _st=tmStart;tmStart=function(u,onErr){const r=S.role,list=(q,key,after)=>u.push(q.onSnapshot(s=>{S[key]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));if(after)after();render()},onErr));
  const ringReply=()=>tmRing('reply',tmReplies(),w=>tmDevice(t('tm_newReplyAl',{n:w.empName}),String(w.reply||'').slice(0,140),'maskob-reply-'+w.id));
  if(r==='branch'&&S.branch)list(db.collection('brThanks').where('branch','==',S.branch),'brThanks');
  if(r==='hr')list(db.collection('brWarn').where('status','==','approved'),'brWarn',ringReply);
  if(r==='manager')list(db.collection('brWarn').where('status','==','approved'),'_brWarnAp',()=>{S._brWarnApR=(S._brWarnAp||[]).filter(x=>x.reply);tmRing('reply',S._brWarnApR,w=>tmDevice(t('tm_newReplyAl',{n:w.empName}),String(w.reply||'').slice(0,140),'maskob-reply-'+w.id))});
  if(r==='emp'){let un=null;u.push(()=>{if(un)un()});
    u.push(db.doc('users/'+S.userId).onSnapshot(s=>{const id=s.exists?s.data().emp||'':'';if(un){un();un=null}S.myThanks=[];if(!id){render();return}
      un=db.collection('brThanks').where('emp','==',id).onSnapshot(q=>{S.myThanks=q.docs.map(d=>Object.assign({},d.data(),{id:d.id}));
        tmRing('thanks',S.myThanks,x=>tmDevice(t('tm_newThanksAl'),String(x.text||'').slice(0,140),'maskob-thanks-'+x.id));render()},onErr)},onErr))}
  return _st(u,onErr)}}

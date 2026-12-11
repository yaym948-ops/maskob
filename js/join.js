/* Maskob — the joining link: HR writes a new employee's name, branch and job and gets a one-time link (7 days).
   The employee opens it on their own phone without any code and sends: ID / Iqama photo, passport photo, a personal
   photo, IBAN, mobile, email and national address, with their consent. The first HR device that is open afterwards
   claims the submission, reads the ID and passport with Gemini (number, expiry, birth date, nationality), creates the
   employee file with the photos as attachments, removes the photos from the link and rings a device alert.
   Works on the free Firebase plan: no server code, the database rules guard every step.
   Store: invites/{token} {name,branch,job,by,at,exp,status:'open'|'sent'|'proc'|'done',f,sentAt,emp}
          invites/{token}/files/{id|pass|photo} {type,parts,at} + parts/p0.. {data} (live); localStorage in demo. */
Object.assign(T,{
  jn_btn:['رابط موظف جديد','New employee link','নতুন কর্মীর লিংক','نئے ملازم کا لنک'],
  jn_title:['روابط التعيين','Joining links','যোগদানের লিংক','شمولیت کے لنک'],
  jn_hint:['اكتب الاسم والفرع والوظيفة، ثم أرسل الرابط للموظف. يُستخدم مرة واحدة خلال 7 أيام، وعند إرساله يُنشأ ملف الموظف تلقائياً.','Write the name, branch and job, then send the link. It works once within 7 days; when the employee sends it, their file is created automatically.','নাম, শাখা ও পদ লিখে লিংক পাঠান। ৭ দিনের মধ্যে একবার ব্যবহারযোগ্য; পাঠালে ফাইল স্বয়ংক্রিয়ভাবে তৈরি হয়।','نام، برانچ اور عہدہ لکھ کر لنک بھیجیں۔ 7 دن میں ایک بار؛ بھیجنے پر فائل خود بن جاتی ہے۔'],
  jn_make:['إنشاء الرابط','Create link','লিংক তৈরি','لنک بنائیں'],
  jn_copy:['نسخ','Copy','কপি','کاپی'],
  jn_copied:['تم نسخ الرابط','Link copied','লিংক কপি হয়েছে','لنک کاپی ہو گیا'],
  jn_wa:['واتساب','WhatsApp','হোয়াটসঅ্যাপ','واٹس ایپ'],
  jn_msg:['مرحباً {n}، أكمل بيانات ملفك الوظيفي من هذا الرابط:','Hello {n}, please complete your employee file at this link:','হ্যালো {n}, এই লিংকে আপনার কর্মী ফাইল পূরণ করুন:','السلام علیکم {n}، اس لنک سے اپنی ملازمت فائل مکمل کریں:'],
  jn_cancel:['إلغاء الرابط','Cancel link','লিংক বাতিল','لنک منسوخ'],
  jn_none:['لا توجد روابط بعد.','No links yet.','এখনো কোনো লিংক নেই।','ابھی کوئی لنک نہیں۔'],
  jn_st_open:['بانتظار الموظف · ينتهي {d}','Waiting · ends {d}','অপেক্ষমাণ · শেষ {d}','انتظار · ختم {d}'],
  jn_st_exp:['انتهت صلاحيته','Expired','মেয়াদ শেষ','میعاد ختم'],
  jn_st_sent:['وصلت البيانات · يُنشأ الملف','Received · creating the file','তথ্য এসেছে · ফাইল তৈরি হচ্ছে','موصول · فائل بن رہی ہے'],
  jn_st_done:['أُنشئ الملف','File created','ফাইল তৈরি হয়েছে','فائل بن گئی'],
  jn_open:['فتح الملف','Open file','ফাইল খুলুন','فائل کھولیں'],
  jn_needName:['اكتب اسم الموظف','Write the employee name','কর্মীর নাম লিখুন','ملازم کا نام لکھیں'],
  jn_made:['تم إنشاء الملف تلقائياً: {n}','File created automatically: {n}','স্বয়ংক্রিয়ভাবে ফাইল তৈরি: {n}','فائل خود بن گئی: {n}'],
  jn_alert:['ملف موظف جديد','New employee file','নতুন কর্মীর ফাইল','نئی ملازم فائل'],
  jn_note:['أُنشئ من رابط التعيين','Created from the joining link','যোগদানের লিংক থেকে তৈরি','شمولیت کے لنک سے بنی'],
  // the employee's page
  jn_welcome:['أهلاً {n}','Welcome {n}','স্বাগতম {n}','خوش آمدید {n}'],
  jn_intro:['أكمل بيانات ملفك الوظيفي. تصل للموارد البشرية فقط.','Complete your employee file. Only HR receives it.','আপনার কর্মী ফাইল পূরণ করুন। শুধু এইচআর পাবে।','اپنی ملازمت فائل مکمل کریں۔ صرف ایچ آر کو ملے گی۔'],
  jn_idPh:['صورة الهوية أو الإقامة','ID or Iqama photo','আইডি বা ইকামার ছবি','شناختی کارڈ یا اقامہ کی تصویر'],
  jn_passPh:['صورة الجواز','Passport photo','পাসপোর্টের ছবি','پاسپورٹ کی تصویر'],
  jn_selfPh:['صورة شخصية','Personal photo','নিজের ছবি','ذاتی تصویر'],
  jn_pick:['اختر صورة','Choose a photo','ছবি বাছুন','تصویر منتخب کریں'],
  jn_change:['تغيير','Change','বদলান','تبدیل'],
  jn_opt:['اختياري','optional','ঐচ্ছিক','اختیاری'],
  jn_phone:['رقم الجوال','Mobile number','মোবাইল নম্বর','موبائل نمبر'],
  jn_email:['البريد الإلكتروني','Email','ইমেইল','ای میل'],
  jn_iban:['رقم الآيبان','IBAN','আইবান','آئی بان'],
  jn_addr:['العنوان الوطني','National address','জাতীয় ঠিকানা','قومی پتہ'],
  jn_short:['العنوان المختصر','Short address','সংক্ষিপ্ত ঠিকানা','مختصر پتہ'],
  jn_bld:['رقم المبنى','Building no.','ভবন নং','عمارت نمبر'],
  jn_street:['الشارع','Street','রাস্তা','گلی'],
  jn_dist:['الحي','District','এলাকা','محلہ'],
  jn_city:['المدينة','City','শহর','شہر'],
  jn_zip:['الرمز البريدي','Postal code','পোস্ট কোড','پوسٹل کوڈ'],
  jn_extra:['الرقم الإضافي','Additional no.','অতিরিক্ত নং','اضافی نمبر'],
  jn_agree:['أوافق على حفظ هذه البيانات والصور في ملفي لدى الشركة','I agree to keep this data and these photos in my company file','আমি এই তথ্য ও ছবি কোম্পানির ফাইলে রাখতে সম্মত','میں یہ معلومات اور تصاویر کمپنی کی فائل میں رکھنے پر راضی ہوں'],
  jn_send:['إرسال','Send','পাঠান','بھیجیں'],
  jn_sending:['جارٍ الإرسال…','Sending…','পাঠানো হচ্ছে…','بھیجا جا رہا ہے…'],
  jn_need:['أكمل: {f}','Please complete: {f}','পূরণ করুন: {f}','مکمل کریں: {f}'],
  jn_badPhone:['رقم الجوال غير صحيح','The mobile number is not valid','মোবাইল নম্বর সঠিক নয়','موبائل نمبر درست نہیں'],
  jn_badEmail:['البريد الإلكتروني غير صحيح','The email is not valid','ইমেইল সঠিক নয়','ای میل درست نہیں'],
  jn_badIban:['رقم الآيبان غير صحيح','The IBAN is not valid','আইবান সঠিক নয়','آئی بان درست نہیں'],
  jn_thanks:['شكراً، وصلت بياناتك للموارد البشرية.','Thank you, HR has received your details.','ধন্যবাদ, এইচআর আপনার তথ্য পেয়েছে।','شکریہ، ایچ آر کو آپ کی معلومات مل گئیں۔'],
  jn_gone:['هذا الرابط غير صالح أو انتهت صلاحيته أو استُخدم من قبل. اطلب رابطاً جديداً من الموارد البشرية.','This link is not valid, has expired or was already used. Ask HR for a new one.','লিংকটি অবৈধ, মেয়াদোত্তীর্ণ বা আগে ব্যবহৃত। এইচআর থেকে নতুন লিংক নিন।','یہ لنک درست نہیں، میعاد ختم یا پہلے استعمال ہو چکا۔ ایچ آر سے نیا لنک لیں۔'],
  jn_loading:['جارٍ التحميل…','Loading…','লোড হচ্ছে…','لوڈ ہو رہا ہے…'],
  jn_fail:['تعذّر الإرسال، تأكد من الاتصال وحاول مرة أخرى','Could not send. Check the connection and try again','পাঠানো যায়নি, সংযোগ দেখে আবার চেষ্টা করুন','نہیں بھیجا جا سکا، کنکشن دیکھ کر دوبارہ کوشش کریں'],
  hr_email:['البريد الإلكتروني','Email','ইমেইল','ای میল'],
  hr_addr:['العنوان الوطني','National address','জাতীয় ঠিকানা','قومی پتہ']
});

const JN_DAYS=7,JN_FILES=['id','pass','photo'];
const jnMs=x=>x&&typeof x.toMillis==='function'?x.toMillis():+x||0;
const jnTok=()=>{const a=new Uint8Array(18);crypto.getRandomValues(a);return Array.from(a,b=>'abcdefghijkmnpqrstuvwxyz23456789'[b%32]).join('')};
const jnLink=tk=>location.origin+location.pathname+'?join='+tk;
const jnLive=x=>x.status==='open'&&jnMs(x.exp)>Date.now();
S.joinT=(new URLSearchParams(location.search).get('join')||'').replace(/[^a-z0-9]/g,'').slice(0,40)||null;

/* ---------- storage: Firestore when live, localStorage in demo ---------- */
const JN={
  async create(tk,d){
    if(S.fb)return db.doc('invites/'+tk).set(Object.assign({},d,{at:firebase.firestore.FieldValue.serverTimestamp(),exp:firebase.firestore.Timestamp.fromMillis(Date.now()+JN_DAYS*864e5)}));
    MEMSET('invites',MEM('invites').concat([Object.assign({},d,{id:tk,at:nowIso(),exp:Date.now()+JN_DAYS*864e5})]));xLoadDemo();render();
  },
  async get(tk){
    if(S.fb){const s=await db.doc('invites/'+tk).get();return s.exists?Object.assign({},s.data(),{id:tk}):null}
    return LS.get('mk.demo.invites',[]).find(x=>x.id===tk)||null;
  },
  async putFile(tk,k,data){
    const parts=[];for(let i=0;i<data.length;i+=EF_PART)parts.push(data.slice(i,i+EF_PART));
    if(S.fb){for(let i=0;i<parts.length;i++)await db.doc('invites/'+tk+'/files/'+k+'/parts/p'+i).set({data:parts[i]});
      return db.doc('invites/'+tk+'/files/'+k).set({type:'image/jpeg',parts:parts.length,at:firebase.firestore.FieldValue.serverTimestamp()})}
    LS.set('mk.demo.jnf.'+tk+'.'+k,data);
  },
  async getFile(tk,k){
    if(S.fb){const m=await db.doc('invites/'+tk+'/files/'+k).get();if(!m.exists)return'';let s='';
      for(let i=0;i<(m.data().parts||1);i++){const p=await db.doc('invites/'+tk+'/files/'+k+'/parts/p'+i).get();s+=p.exists?p.data().data:''}return s}
    return LS.get('mk.demo.jnf.'+tk+'.'+k,'')||'';
  },
  async dropFiles(tk){
    for(const k of JN_FILES){
      if(S.fb){const m=await db.doc('invites/'+tk+'/files/'+k).get().catch(()=>null);if(!m||!m.exists)continue;
        for(let i=0;i<(m.data().parts||1);i++)await db.doc('invites/'+tk+'/files/'+k+'/parts/p'+i).delete().catch(()=>{});
        await db.doc('invites/'+tk+'/files/'+k).delete().catch(()=>{})}
      else localStorage.removeItem('mk.demo.jnf.'+tk+'.'+k);
    }
  },
  async submit(tk,f){
    if(S.fb)return db.doc('invites/'+tk).update({status:'sent',f,sentAt:firebase.firestore.FieldValue.serverTimestamp()});
    LS.set('mk.demo.invites',LS.get('mk.demo.invites',[]).map(x=>x.id===tk?Object.assign({},x,{status:'sent',f,sentAt:nowIso()}):x));
  },
  async claim(tk){  // only one HR device wins
    if(S.fb){const ref=db.doc('invites/'+tk);
      return db.runTransaction(async tx=>{const s=await tx.get(ref);const d=s.exists?s.data():{};
        const stale=d.status==='proc'&&Date.now()-jnMs(d.procAt)>15*60*1000;
        if(d.status!=='sent'&&!stale)return false;tx.update(ref,{status:'proc',procAt:firebase.firestore.FieldValue.serverTimestamp()});return true})}
    const x=MEM('invites').find(v=>v.id===tk);if(!x||x.status!=='sent')return false;
    MEMSET('invites',MEM('invites').map(v=>v.id===tk?Object.assign({},v,{status:'proc'}):v));return true;
  },
  async upd(tk,patch){
    if(S.fb)return db.doc('invites/'+tk).update(patch);
    MEMSET('invites',MEM('invites').map(v=>v.id===tk?Object.assign({},v,patch):v));xLoadDemo();render();
  },
  async del(tk){
    await JN.dropFiles(tk);
    if(S.fb)return db.doc('invites/'+tk).delete();
    MEMSET('invites',MEM('invites').filter(v=>v.id!==tk));xLoadDemo();render();
  }
};

/* ---------- HR: the links sheet ---------- */
function jnSheet(){
  if(!S.jnOpen||S.role!=='hr')return'';
  const d=S.jnDraft||{};const list=[...(S.invites||[])].sort((a,b)=>jnMs(b.at)-jnMs(a.at)||String(b.at).localeCompare(String(a.at)));
  const made=S.jnMade&&list.find(x=>x.id===S.jnMade);
  const st=x=>x.status==='done'?t('jn_st_done'):x.status==='sent'||x.status==='proc'?t('jn_st_sent'):jnLive(x)?t('jn_st_open',{d:dmy(dayKey(jnMs(x.exp)))}):t('jn_st_exp');
  const share=x=>`<button class="btn" data-act="jnCopy" data-id="${esc(x.id)}">${t('jn_copy')}</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t('jn_msg',{n:x.name})+' '+jnLink(x.id))}">${t('jn_wa')}</a>`;
  const body=`<p class="hint">${esc(t('jn_hint'))}</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">
    <label><span class="hint">${t('hr_name')}</span><input class="field" id="jn-name" data-in="jnF" data-f="name" value="${esc(d.name||'')}"></label>
    <label><span class="hint">${t('hr_branch')}</span><select class="field" id="jn-branch" data-in="jnF" data-f="branch">${hrPlaces().map(p=>`<option value="${esc(p)}"${(d.branch||S.branches[0])===p?' selected':''}>${esc(placeL(p))}</option>`).join('')}</select></label>
    <label><span class="hint">${t('hr_job')}</span><input class="field" id="jn-job" data-in="jnF" data-f="job" value="${esc(d.job||'')}"></label>
  </div>
  <div class="row" style="margin:10px 0 16px"><button class="btn btn-sun" data-act="jnMake">${t('jn_make')}</button></div>
  ${made&&jnLive(made)?`<div class="note-bar" style="display:block"><div dir="ltr" style="word-break:break-all;margin-bottom:8px" class="num">${esc(jnLink(made.id))}</div><div class="row">${share(made)}</div></div>`:''}
  <div class="jn-list">${list.length?list.map(x=>`<div class="ef-row" style="flex-wrap:wrap;gap:8px">
    <div style="flex:1;min-width:160px"><b>${esc(x.name)}</b> <span class="hint">· ${esc(placeL(x.branch))}${x.job?' · '+esc(x.job):''}</span><div class="hint">${esc(st(x))}</div></div>
    <div class="row">${jnLive(x)?share(x)+`<button class="btn" data-act="jnDel" data-id="${esc(x.id)}">${t('jn_cancel')}</button>`:x.status==='done'&&x.emp&&empById(x.emp)?`<button class="btn" data-act="jnEmp" data-id="${esc(x.emp)}">${t('jn_open')}</button>`:x.status==='open'?`<button class="btn" data-act="jnDel" data-id="${esc(x.id)}">${t('del')}</button>`:''}</div>
  </div>`).join(''):`<div class="hint">${t('jn_none')}</div>`}</div>`;
  return hrSheetWrap(t('jn_title'),body,'');
}
EXT.sheets.push(jnSheet);
EXT.close.push(()=>{S.jnOpen=false;S.jnMade=null});
document.addEventListener('input',ev=>{const el=ev.target;if(el.dataset&&el.dataset.in==='jnF'){S.jnDraft=Object.assign({},S.jnDraft,{[el.dataset.f]:el.value})}});
document.addEventListener('change',ev=>{const el=ev.target;if(el.dataset&&el.dataset.in==='jnF'){S.jnDraft=Object.assign({},S.jnDraft,{[el.dataset.f]:el.value})}});
Object.assign(A,{
  jnOpen(){S.jnOpen=true;S.jnMade=null;S.jnDraft={branch:S.hrPlace||S.branches[0]||'@office'};render()},
  jnMake(){const d=S.jnDraft||{};const name=String(d.name||'').trim();if(!name){toast(t('jn_needName'));return}
    const tk=jnTok();
    guard(async()=>{await JN.create(tk,{name,branch:d.branch||S.branches[0]||'@office',job:String(d.job||'').trim(),by:S.userName||'hr',status:'open'});
      S.jnMade=tk;S.jnDraft={branch:d.branch};
      try{await navigator.clipboard.writeText(jnLink(tk));toast(t('jn_copied'))}catch(e){}},null);
  },
  async jnCopy(el){try{await navigator.clipboard.writeText(jnLink(el.dataset.id));toast(t('jn_copied'))}catch(e){prompt('',jnLink(el.dataset.id))}},
  jnDel(el){const id=el.dataset.id;if(S.confirm!=='jnDel'+id){S.confirm='jnDel'+id;toast(t('tm_sure'));render();return}
    S.confirm=null;guard(()=>JN.del(id),null)},
  jnEmp(el){S.jnOpen=false;A.tab({dataset:{k:'hr'}});A.hrOpen({dataset:{id:el.dataset.id}})}
});
/* the button beside «+ add employee» */
{const _v=hrEmpsView;hrEmpsView=function(){const h=_v();
  return h.replace('<button class="btn btn-sun" data-act="hrNew">',`<button class="btn" data-act="jnOpen">🔗 ${t('jn_btn')}</button><button class="btn btn-sun" data-act="hrNew">`)}}

/* ---------- HR: turn a received link into an employee file ---------- */
async function jnBuild(x){
  const f=x.f||{};const files={};for(const k of JN_FILES)files[k]=await JN.getFile(x.id,k);
  const read={};
  for(const k of ['id','pass'])if(files[k]&&typeof readIdAI==='function'&&S.fb){try{const r=await readIdAI(files[k]);if(r)for(const [a,b] of Object.entries(r))if(a!=='kind'&&a!=='name'&&a!=='job'&&b&&!read[a])read[a]=b}catch(e){}}
  const id='E-J'+x.id.slice(0,10).toUpperCase();
  if(!empById(id)){
    const draft=Object.assign({},read,{name:x.name,branch:x.branch,job:x.job||read.job||'',status:'active',
      phone:f.phone||'',email:f.email||'',iban:f.iban||'',addr:f.addr||'',note:t('jn_note'),hire:dayKey(Date.now())});
    await X.put('employees',id,empData(draft,id));
    const nm={id:t('jn_idPh'),pass:t('jn_passPh'),photo:t('jn_selfPh')},kd={id:'iqama',pass:'passport',photo:'other'};
    for(const k of JN_FILES)if(files[k])await EF.add(id,{kind:kd[k],name:nm[k]+'.jpg',type:'image/jpeg',size:Math.round(files[k].length*0.75)},files[k]);
  }
  await JN.dropFiles(x.id);
  await JN.upd(x.id,{status:'done',emp:id,f:{}});
  return id;
}
async function jnAuto(){
  if(S.role!=='hr'||S._jnBusy)return;
  const todo=(S.invites||[]).filter(x=>x.status==='sent'||(x.status==='proc'&&S.fb&&Date.now()-jnMs(x.procAt)>15*60*1000));
  if(!todo.length)return;
  if(S.fb&&!S._hrEmpsIn)return;  // wait for the employee list so a file is never made twice
  S._jnBusy=true;
  try{for(const x of todo){
    let ok=false;try{ok=await JN.claim(x.id)}catch(e){}
    if(!ok)continue;
    try{await jnBuild(x);const msg=t('jn_made',{n:x.name});toast(msg);if(typeof tmDevice==='function')tmDevice(t('jn_alert'),msg,'jn-'+x.id)}
    catch(e){try{await JN.upd(x.id,{status:'sent'})}catch(_){}}
  }}finally{S._jnBusy=false}
}
function jnLoadDemo(){if(S.joinT)return;S.invites=S.role==='hr'?MEM('invites'):[];if(S.role==='hr')setTimeout(jnAuto,0)}
function jnStart(u,onErr){if(S.role!=='hr')return;
  u.push(db.collection('invites').onSnapshot(s=>{S.invites=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render();jnAuto()},onErr))}
/* keep email and address when HR edits the file later */
{const _e=empData;empData=function(d,id){const r=_e(d,id);r.email=String(d.email??'').trim();r.addr=String(d.addr??'').trim();return r}}

/* ---------- the employee's page (opened from the link, no code) ---------- */
function jnShrink(file,max){return new Promise((res,rej)=>{const url=URL.createObjectURL(file);const i=new Image();
  i.onload=()=>{const sc=Math.min(1,max/Math.max(i.width,i.height));const c=document.createElement('canvas');c.width=Math.round(i.width*sc);c.height=Math.round(i.height*sc);
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',0.82))};
  i.onerror=e=>{URL.revokeObjectURL(url);rej(e)};i.src=url})}
async function jnLoad(){
  for(let i=0;i<120&&S.fb&&!(db&&S.uid);i++)await new Promise(r=>setTimeout(r,150));
  try{const x=await JN.get(S.joinT);S.jnInv=x&&x.status==='open'&&jnMs(x.exp)>Date.now()?x:false}catch(e){S.jnInv=false}
  render();
}
function jnView(){
  if(S.jnSent)return`<div class="card" style="max-width:560px;margin:30px auto;text-align:center"><h2>✓</h2><p>${esc(t('jn_thanks'))}</p></div>`;
  if(S.jnInv==null)return`<p class="hint" style="text-align:center;margin-top:40px">${t('jn_loading')}</p>`;
  if(!S.jnInv)return`<div class="card" style="max-width:560px;margin:30px auto"><p>${esc(t('jn_gone'))}</p></div>`;
  const x=S.jnInv,v=S.jnV||{},ph=S.jnPh||{};
  const inp=(k,l,type,opt)=>`<label><span class="hint">${esc(l)}${opt?` <small>(${t('jn_opt')})</small>`:''}</span><input class="field${type==='tel'?' num':''}" id="jv-${k}" data-in="jnV" data-f="${k}" type="${type||'text'}" value="${esc(v[k]||'')}"${['phone','email','iban','short','zip','bld','extra'].includes(k)?' dir="ltr"':''}></label>`;
  const pic=(k,l,opt)=>`<div class="card" style="padding:10px;text-align:center"><div class="hint" style="margin-bottom:6px">${esc(l)}${opt?` <small>(${t('jn_opt')})</small>`:''}</div>
    ${ph[k]?`<img src="${ph[k]}" alt="" style="max-width:100%;max-height:140px;border-radius:8px;display:block;margin:0 auto 6px">`:''}
    <label class="btn" style="cursor:pointer">${ph[k]?t('jn_change'):t('jn_pick')}<input type="file" accept="image/*" data-jnph="${k}" hidden></label></div>`;
  return`<div style="max-width:640px;margin:0 auto">
  <h2>${esc(t('jn_welcome',{n:x.name}))}</h2>
  <p class="hint">${esc(placeL(x.branch))}${x.job?' · '+esc(x.job):''}</p><p>${esc(t('jn_intro'))}</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:12px 0">${pic('id',t('jn_idPh'))}${pic('pass',t('jn_passPh'),1)}${pic('photo',t('jn_selfPh'))}</div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">${inp('phone',t('jn_phone'),'tel')}${inp('email',t('jn_email'),'email')}${inp('iban',t('jn_iban'))}</div>
  <h3 style="margin-top:16px">${t('jn_addr')}</h3>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">${inp('short',t('jn_short'),'text',1)}${inp('bld',t('jn_bld'),'tel')}${inp('street',t('jn_street'))}${inp('dist',t('jn_dist'))}${inp('city',t('jn_city'))}${inp('zip',t('jn_zip'),'tel')}${inp('extra',t('jn_extra'),'tel',1)}</div>
  <label class="row" style="margin:16px 0;gap:8px;align-items:flex-start"><input type="checkbox" id="jv-agree" data-in="jnV" data-f="agree"${v.agree?' checked':''}><span>${esc(t('jn_agree'))}</span></label>
  <button class="btn btn-sun" data-act="jnSend" style="width:100%"${S.jnBusy?' disabled':''}>${S.jnBusy?t('jn_sending'):t('jn_send')}</button>
  </div>`;
}
const jnDig=s=>String(s||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c));
document.addEventListener('input',ev=>{const el=ev.target;if(el.dataset&&el.dataset.in==='jnV')S.jnV=Object.assign({},S.jnV,{[el.dataset.f]:el.type==='checkbox'?el.checked:el.value})});
document.addEventListener('change',async ev=>{const el=ev.target;
  if(el.dataset&&el.dataset.in==='jnV'){S.jnV=Object.assign({},S.jnV,{[el.dataset.f]:el.type==='checkbox'?el.checked:el.value});if(el.type==='checkbox')render();return}
  const k=el.dataset&&el.dataset.jnph;if(!k||!el.files||!el.files[0])return;
  try{S.jnPh=Object.assign({},S.jnPh,{[k]:await jnShrink(el.files[0],S.fb?(k==='photo'?900:1800):900)})}catch(e){toast(t('m_photoFail'))}
  render();
});
A.jnSend=async function(){
  const v=S.jnV||{},ph=S.jnPh||{};const miss=[];
  if(!ph.id)miss.push(t('jn_idPh'));if(!ph.photo)miss.push(t('jn_selfPh'));
  [['phone','jn_phone'],['email','jn_email'],['iban','jn_iban'],['bld','jn_bld'],['street','jn_street'],['dist','jn_dist'],['city','jn_city'],['zip','jn_zip']].forEach(([k,l])=>{if(!String(v[k]||'').trim())miss.push(t(l))});
  if(!v.agree)miss.push(t('jn_agree'));
  if(miss.length){toast(t('jn_need',{f:miss.join('، ')}));return}
  const phone=jnDig(v.phone).replace(/[^\d+]/g,'');if(!/^\+?\d{9,15}$/.test(phone)){toast(t('jn_badPhone'));return}
  const email=String(v.email).trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){toast(t('jn_badEmail'));return}
  const iban=normIban(jnDig(v.iban));if(!ibanOk(iban)){toast(t('jn_badIban'));return}
  const c=s=>String(jnDig(s)||'').trim().slice(0,120);
  const addr=[c(v.short),[c(v.bld),c(v.street)].filter(Boolean).join(' '),c(v.dist),[c(v.city),c(v.zip)].filter(Boolean).join(' '),v.extra?t('jn_extra')+' '+c(v.extra):''].filter(Boolean).join('، ');
  S.jnBusy=true;render();
  try{for(const k of JN_FILES)if(ph[k])await JN.putFile(S.joinT,k,ph[k]);
    await JN.submit(S.joinT,{phone,email,iban,addr});
    S.jnSent=true;S.jnPh={};S.jnV={};
  }catch(e){toast(t('jn_fail'))}
  S.jnBusy=false;render();
};
/* the link replaces the whole app: no menu, no sign-in */
if(S.joinT){
  const _r=render;render=function(){
    applyLang();
    document.getElementById('tabs').hidden=true;document.getElementById('menuBtn').hidden=true;
    document.getElementById('layout').classList.add('no-nav');document.getElementById('app').classList.add('signin');
    ['who','logoutBox','cart','sheet'].forEach(i=>{const e=document.getElementById(i);if(e)e.innerHTML=''});
    const ae=document.activeElement,fid=ae&&ae.id;
    document.getElementById('main').innerHTML=jnView();
    if(fid){const e=document.getElementById(fid);if(e&&e!==document.activeElement)e.focus({preventScroll:true})}
  };
  setTimeout(jnLoad,0);
}

/* Maskob — the joining link: HR writes a new employee's name, branch and job and gets a one-time link (7 days).
   The employee opens it on their own phone without any code and sends: ID / Iqama photo, passport photo, a personal
   photo, IBAN, mobile, email and national address, with their consent. The first HR device that is open afterwards
   claims the submission, reads the ID and passport with Gemini (number, expiry, birth date, nationality), creates the
   employee file with the photos as attachments, removes the photos from the link and rings a device alert.
   Group link: HR names a batch and the expected count (≤200, 7 days); each employee also writes their name and picks
   their branch and job. Submissions wait in the links sheet; HR can change the branch or job, look at the photos,
   then approve (creates the file in that branch) or reject (removes the data). invites/{token}/subs/{id}.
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
  jn_thanksT:['تم الإرسال','Sent','পাঠানো হয়েছে','بھیج دیا گیا'],
  jn_prog:['اكتمل {d} من {n}','{d} of {n} done','{n} এর মধ্যে {d} সম্পূর্ণ','{n} میں سے {d} مکمل'],
  jn_s1:['بياناتك','Your details','আপনার তথ্য','آپ کی معلومات'],
  jn_s1hG:['اكتب اسمك كما في الهوية واختر فرعك','Write your name as on your ID and pick your branch','আইডির মতো নাম লিখুন ও শাখা বাছুন','شناختی کارڈ والا نام لکھیں اور برانچ چنیں'],
  jn_s2:['الصور','Photos','ছবি','تصاویر'],
  jn_s2h:['صوّر المستند كاملاً في مكان مضيء وبدون انعكاس','Photograph the whole document in good light, without glare','ভালো আলোতে পুরো কাগজের ছবি তুলুন','اچھی روشنی میں پوری دستاویز کی تصویر لیں'],
  jn_s3:['التواصل والبنك','Contact and bank','যোগাযোগ ও ব্যাংক','رابطہ اور بینک'],
  jn_s4h:['اختياري، يمكنك تركه','Optional, you can skip it','ঐচ্ছিক, বাদ দিতে পারেন','اختیاری، چھوڑ سکتے ہیں'],
  jn_ibanPh:['شهادة الآيبان','IBAN certificate','আইবান সার্টিফিকেট','آئی بان سرٹیفکیٹ'],
  jn_tap:['اضغط للتصوير أو الاختيار','Tap to take or choose','ছবি তুলতে বা বাছতে চাপুন','تصویر لینے یا چننے کے لیے دبائیں'],
  jn_ibanDiff:['تنبيه: الآيبان في الشهادة ({a}) يختلف عما كتبه الموظف','Check: the IBAN on the certificate ({a}) differs from the one the employee wrote','সতর্কতা: সার্টিফিকেটের আইবান ({a}) লেখা নম্বর থেকে আলাদা','توجہ: سرٹیفکیٹ کا آئی بان ({a}) لکھے گئے سے مختلف ہے'],
  jn_one:['لموظف واحد','One employee','একজন কর্মী','ایک ملازم'],
  jn_group:['رابط جماعي','Group link','গ্রুপ লিংক','گروپ لنک'],
  jn_hintG:['رابط واحد لعدة موظفين: كل موظف يكتب اسمه ويختار فرعه ووظيفته، وتظهر الطلبات هنا لتعتمدها فيُنشأ الملف في فرعه.','One link for several employees: each writes their name and picks their branch and job; requests show here and approving one creates the file in that branch.','একাধিক কর্মীর জন্য এক লিংক: প্রত্যেকে নাম, শাখা ও পদ দেয়; অনুমোদন করলে সেই শাখায় ফাইল তৈরি হয়।','کئی ملازمین کے لیے ایک لنک: ہر ایک نام، برانچ اور عہدہ دیتا ہے؛ منظوری پر اسی برانچ میں فائل بنتی ہے۔'],
  jn_gName:['اسم الدفعة (مثل: تعيينات ديسمبر)','Batch name (e.g. December hires)','ব্যাচের নাম','بیچ کا نام'],
  jn_max:['عدد الموظفين المتوقع','Expected number of employees','প্রত্যাশিত কর্মী সংখ্যা','متوقع ملازمین کی تعداد'],
  jn_needGName:['اكتب اسم الدفعة','Write the batch name','ব্যাচের নাম লিখুন','بیچ کا نام لکھیں'],
  jn_needMax:['اكتب عدد الموظفين من 1 إلى 200','Write a number of employees from 1 to 200','১ থেকে ২০০ এর মধ্যে সংখ্যা লিখুন','1 سے 200 تک تعداد لکھیں'],
  jn_st_grp:['استُخدم {u} من {m} · ينتهي {d}','{u} of {m} used · ends {d}','{m} এর মধ্যে {u} ব্যবহৃত · শেষ {d}','{m} میں سے {u} استعمال · ختم {d}'],
  jn_st_grpEnd:['انتهى · استُخدم {u} من {m}','Ended · {u} of {m} used','শেষ · {m} এর মধ্যে {u}','ختم · {m} میں سے {u}'],
  jn_msgG:['مرحباً، أكمل بيانات ملفك الوظيفي من هذا الرابط:','Hello, please complete your employee file at this link:','হ্যালো, এই লিংকে আপনার কর্মী ফাইল পূরণ করুন:','السلام علیکم، اس لنک سے اپنی ملازمت فائل مکمل کریں:'],
  jn_pend:['بانتظار الاعتماد','Waiting for approval','অনুমোদনের অপেক্ষায়','منظوری کا انتظار'],
  jn_photos:['عرض الصور','Show photos','ছবি দেখুন','تصاویر دیکھیں'],
  jn_ok:['اعتماد وإنشاء الملف','Approve and create file','অনুমোদন ও ফাইল তৈরি','منظور کریں اور فائل بنائیں'],
  jn_no:['رفض','Reject','প্রত্যাখ্যান','مسترد'],
  jn_rejected:['تم رفض الطلب وحذف بياناته','Request rejected and its data removed','অনুরোধ বাতিল ও তথ্য মুছে ফেলা হয়েছে','درخواست مسترد اور معلومات حذف'],
  jn_newSub:['طلب تعيين جديد','New joining request','নতুন যোগদানের অনুরোধ','نئی شمولیت کی درخواست'],
  jn_welcomeG:['أهلاً بك','Welcome','স্বাগতম','خوش آمدید'],
  jn_fullName:['الاسم الكامل','Full name','পূর্ণ নাম','پورا نام'],
  jn_myBranch:['الفرع الذي تعمل فيه','The branch you work in','আপনি যে শাখায় কাজ করেন','وہ برانچ جہاں آپ کام کرتے ہیں'],
  hr_email:['البريد الإلكتروني','Email','ইমেইল','ای میল'],
  hr_addr:['العنوان الوطني','National address','জাতীয় ঠিকানা','قومی پتہ']
});

const JN_DAYS=7,JN_FILES=['id','pass','photo','iban'];
const jnMs=x=>x&&typeof x.toMillis==='function'?x.toMillis():+x||0;
const jnTok=()=>{const a=new Uint8Array(24);crypto.getRandomValues(a);return Array.from(a,b=>'abcdefghijkmnpqrstuvwxyz23456789'[b%32]).join('')};
const jnLink=tk=>location.origin+location.pathname+'?join='+tk;
const jnLive=x=>x.status==='open'&&jnMs(x.exp)>Date.now()&&(x.kind!=='group'||(x.used||0)<x.max);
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
  // b = where the photos sit: 'invites/{token}' (one employee) or 'invites/{token}/subs/{id}' (group link)
  async putFile(b,k,data){
    const parts=[];for(let i=0;i<data.length;i+=EF_PART)parts.push(data.slice(i,i+EF_PART));
    if(S.fb){for(let i=0;i<parts.length;i++)await db.doc(b+'/files/'+k+'/parts/p'+i).set({data:parts[i]});
      return db.doc(b+'/files/'+k).set({type:'image/jpeg',parts:parts.length,at:firebase.firestore.FieldValue.serverTimestamp()})}
    LS.set('mk.demo.jnf.'+b+'.'+k,data);
  },
  async getFile(b,k){
    if(S.fb){const m=await db.doc(b+'/files/'+k).get();if(!m.exists)return'';let s='';
      for(let i=0;i<(m.data().parts||1);i++){const p=await db.doc(b+'/files/'+k+'/parts/p'+i).get();s+=p.exists?p.data().data:''}return s}
    return LS.get('mk.demo.jnf.'+b+'.'+k,'')||'';
  },
  async dropFiles(b){
    for(const k of JN_FILES){
      if(S.fb){const m=await db.doc(b+'/files/'+k).get().catch(()=>null);if(!m||!m.exists)continue;
        for(let i=0;i<(m.data().parts||1);i++)await db.doc(b+'/files/'+k+'/parts/p'+i).delete().catch(()=>{});
        await db.doc(b+'/files/'+k).delete().catch(()=>{})}
      else localStorage.removeItem('mk.demo.jnf.'+b+'.'+k);
    }
  },
  /* group link: one employee's submission + the link's count, in one write */
  async subAdd(tk,sid,d){
    if(S.fb){const b=db.batch();b.set(db.doc('invites/'+tk+'/subs/'+sid),Object.assign({},d,{status:'sent',at:firebase.firestore.FieldValue.serverTimestamp()}));
      b.update(db.doc('invites/'+tk),{used:firebase.firestore.FieldValue.increment(1)});return b.commit()}
    LS.set('mk.demo.jnsubs',LS.get('mk.demo.jnsubs',[]).concat([Object.assign({},d,{id:sid,inv:tk,status:'sent',at:nowIso()})]));
    LS.set('mk.demo.invites',LS.get('mk.demo.invites',[]).map(x=>x.id===tk?Object.assign({},x,{used:(x.used||0)+1}):x));
  },
  async subUpd(s,patch){
    if(S.fb)return db.doc('invites/'+s.inv+'/subs/'+s.id).update(patch);
    MEMSET('jnsubs',MEM('jnsubs').map(v=>v.id===s.id?Object.assign({},v,patch):v));xLoadDemo();render();
  },
  async subDel(s){
    await JN.dropFiles('invites/'+s.inv+'/subs/'+s.id);
    if(S.fb)return db.doc('invites/'+s.inv+'/subs/'+s.id).delete();
    MEMSET('jnsubs',MEM('jnsubs').filter(v=>v.id!==s.id));xLoadDemo();render();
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
    await JN.dropFiles('invites/'+tk);
    if(S.fb)return db.doc('invites/'+tk).delete();
    MEMSET('invites',MEM('invites').filter(v=>v.id!==tk));xLoadDemo();render();
  }
};

/* ---------- HR: the links sheet ---------- */
function jnSheet(){
  if(!S.jnOpen||S.role!=='hr')return'';
  const d=S.jnDraft||{};const list=[...(S.invites||[])].sort((a,b)=>jnMs(b.at)-jnMs(a.at)||String(b.at).localeCompare(String(a.at)));
  const made=S.jnMade&&list.find(x=>x.id===S.jnMade);
  const grp=x=>x.kind==='group';
  const st=x=>grp(x)?(jnLive(x)?t('jn_st_grp',{u:x.used||0,m:x.max,d:dmy(dayKey(jnMs(x.exp)))}):t('jn_st_grpEnd',{u:x.used||0,m:x.max})):x.status==='done'?t('jn_st_done'):x.status==='sent'||x.status==='proc'?t('jn_st_sent'):jnLive(x)?t('jn_st_open',{d:dmy(dayKey(jnMs(x.exp)))}):t('jn_st_exp');
  const share=x=>`<button class="btn" data-act="jnCopy" data-id="${esc(x.id)}">${t('jn_copy')}</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent((grp(x)?t('jn_msgG'):t('jn_msg',{n:x.name}))+' '+jnLink(x.id))}">${t('jn_wa')}</a>`;
  const G=d.mode==='group';
  const pend=(S.jnSubs||[]).filter(s=>s.status==='sent').sort((a,b)=>String(a.at&&a.at.seconds||a.at).localeCompare(String(b.at&&b.at.seconds||b.at)));
  const ed=S.jnEd||{},pv=S.jnPrev||{};
  const review=pend.length?`<h4 class="hr-sub">${t('jn_pend')} <span class="num">(${pend.length})</span></h4>${pend.map(s=>{const e=Object.assign({branch:s.branch,job:s.job},ed[s.id]);const f=s.f||{};return`<div class="card" style="padding:10px;margin-bottom:8px">
    <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:6px"><b>${esc(s.name)}</b><span class="hint" dir="ltr">${esc(f.phone||'')} · ${esc(f.email||'')}</span></div>
    <div class="hint">${esc(f.addr||'')}</div>
    ${pv[s.id]?`<div class="row" style="gap:6px;margin:6px 0">${pv[s.id].filter(Boolean).map(u=>`<img src="${u}" alt="" style="max-height:110px;max-width:32%;border-radius:6px">`).join('')}</div>`:''}
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:6px">
      <label><span class="hint">${t('hr_branch')}</span><select class="field" id="jr-b-${esc(s.id)}" data-in="jnR" data-id="${esc(s.id)}" data-f="branch">${hrPlaces().map(p=>`<option value="${esc(p)}"${e.branch===p?' selected':''}>${esc(placeL(p))}</option>`).join('')}</select></label>
      <label><span class="hint">${t('hr_job')}</span><input class="field" id="jr-j-${esc(s.id)}" data-in="jnR" data-id="${esc(s.id)}" data-f="job" value="${esc(e.job||'')}"></label>
    </div>
    <div class="row" style="margin-top:8px;gap:6px">${pv[s.id]?'':`<button class="btn" data-act="jnPrev" data-id="${esc(s.id)}">${t('jn_photos')}</button>`}<button class="btn btn-sun" data-act="jnOk" data-id="${esc(s.id)}">${t('jn_ok')}</button><button class="btn" data-act="jnNo" data-id="${esc(s.id)}">${t('jn_no')}</button></div>
  </div>`}).join('')}`:'';
  const body=`${review}<p class="hint">${esc(t('jn_hint'))}</p>
  <div class="row" style="gap:6px;margin-bottom:8px"><button class="btn${G?'':' btn-sun'}" data-act="jnMode" data-m="one">${t('jn_one')}</button><button class="btn${G?' btn-sun':''}" data-act="jnMode" data-m="group">${t('jn_group')}</button></div>
  ${G?`<p class="hint">${esc(t('jn_hintG'))}</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">
    <label><span class="hint">${t('jn_gName')}</span><input class="field" id="jn-name" data-in="jnF" data-f="name" value="${esc(d.name||'')}"></label>
    <label><span class="hint">${t('jn_max')}</span><input class="field num" type="number" min="1" max="200" id="jn-max" data-in="jnF" data-f="max" value="${esc(d.max||'')}"></label>
  </div>`:`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">
    <label><span class="hint">${t('hr_name')}</span><input class="field" id="jn-name" data-in="jnF" data-f="name" value="${esc(d.name||'')}"></label>
    <label><span class="hint">${t('hr_branch')}</span><select class="field" id="jn-branch" data-in="jnF" data-f="branch">${hrPlaces().map(p=>`<option value="${esc(p)}"${(d.branch||S.branches[0])===p?' selected':''}>${esc(placeL(p))}</option>`).join('')}</select></label>
    <label><span class="hint">${t('hr_job')}</span><input class="field" id="jn-job" data-in="jnF" data-f="job" value="${esc(d.job||'')}"></label>
  </div>`}
  <div class="row" style="margin:10px 0 16px"><button class="btn btn-sun" data-act="jnMake">${t('jn_make')}</button></div>
  ${made&&jnLive(made)?`<div class="note-bar" style="display:block"><div dir="ltr" style="word-break:break-all;margin-bottom:8px" class="num">${esc(jnLink(made.id))}</div><div class="row">${share(made)}</div></div>`:''}
  <div class="jn-list">${list.length?list.map(x=>`<div class="ef-row" style="flex-wrap:wrap;gap:8px">
    <div style="flex:1;min-width:160px"><b>${grp(x)?'👥 ':''}${esc(x.name)}</b> ${grp(x)?'':`<span class="hint">· ${esc(placeL(x.branch))}${x.job?' · '+esc(x.job):''}</span>`}<div class="hint">${esc(st(x))}</div></div>
    <div class="row">${jnLive(x)?share(x)+`<button class="btn" data-act="jnDel" data-id="${esc(x.id)}">${t('jn_cancel')}</button>`:x.status==='done'&&x.emp&&empById(x.emp)?`<button class="btn" data-act="jnEmp" data-id="${esc(x.emp)}">${t('jn_open')}</button>`:x.status==='open'?`<button class="btn" data-act="jnDel" data-id="${esc(x.id)}">${t('del')}</button>`:''}</div>
  </div>`).join(''):`<div class="hint">${t('jn_none')}</div>`}</div>`;
  return hrSheetWrap(t('jn_title'),body,'');
}
EXT.sheets.push(jnSheet);
EXT.close.push(()=>{S.jnOpen=false;S.jnMade=null});
document.addEventListener('input',ev=>{const el=ev.target;if(el.dataset&&el.dataset.in==='jnF'){S.jnDraft=Object.assign({},S.jnDraft,{[el.dataset.f]:el.value})}});
document.addEventListener('change',ev=>{const el=ev.target;if(el.dataset&&el.dataset.in==='jnF'){S.jnDraft=Object.assign({},S.jnDraft,{[el.dataset.f]:el.value})}});
['input','change'].forEach(n=>document.addEventListener(n,ev=>{const el=ev.target;if(!el.dataset||el.dataset.in!=='jnR')return;
  const E=S.jnEd||(S.jnEd={});E[el.dataset.id]=Object.assign({},E[el.dataset.id],{[el.dataset.f]:el.value})}));
Object.assign(A,{
  jnOpen(){S.jnOpen=true;S.jnMade=null;S.jnDraft={branch:S.hrPlace||S.branches[0]||'@office'};render()},
  jnMode(el){S.jnDraft=Object.assign({},S.jnDraft,{mode:el.dataset.m});render()},
  jnMake(){const d=S.jnDraft||{};const name=String(d.name||'').trim();const G=d.mode==='group';
    if(!name){toast(t(G?'jn_needGName':'jn_needName'));return}
    const max=Math.round(+d.max);if(G&&!(max>=1&&max<=200)){toast(t('jn_needMax'));return}
    const tk=jnTok();
    guard(async()=>{await JN.create(tk,G?{name,kind:'group',max,used:0,by:S.userName||'hr',status:'open'}:{name,branch:d.branch||S.branches[0]||'@office',job:String(d.job||'').trim(),by:S.userName||'hr',status:'open'});
      S.jnMade=tk;S.jnDraft={branch:d.branch,mode:d.mode};
      try{await navigator.clipboard.writeText(jnLink(tk));toast(t('jn_copied'))}catch(e){}},null);
  },
  async jnCopy(el){try{await navigator.clipboard.writeText(jnLink(el.dataset.id));toast(t('jn_copied'))}catch(e){prompt('',jnLink(el.dataset.id))}},
  jnDel(el){const id=el.dataset.id;if(S.confirm!=='jnDel'+id){S.confirm='jnDel'+id;toast(t('tm_sure'));render();return}
    S.confirm=null;guard(async()=>{for(const s of (S.jnSubs||[]).filter(s=>s.inv===id&&s.status==='sent'))await JN.subDel(s);await JN.del(id)},null)},
  async jnPrev(el){const s=(S.jnSubs||[]).find(v=>v.id===el.dataset.id);if(!s)return;const b='invites/'+s.inv+'/subs/'+s.id;
    S.jnPrev=Object.assign({},S.jnPrev,{[s.id]:await Promise.all(JN_FILES.map(k=>JN.getFile(b,k).catch(()=>'')))});render()},
  jnOk(el){const s=(S.jnSubs||[]).find(v=>v.id===el.dataset.id);if(!s)return;
    const e=Object.assign({branch:s.branch,job:s.job},(S.jnEd||{})[s.id]);
    guard(async()=>{await jnBuild({id:s.id,base:'invites/'+s.inv+'/subs/'+s.id,name:s.name,branch:e.branch,job:String(e.job||'').trim(),f:s.f,sub:s})},()=>t('jn_made',{n:s.name}))},
  jnNo(el){const id=el.dataset.id;if(S.confirm!=='jnNo'+id){S.confirm='jnNo'+id;toast(t('tm_sure'));render();return}
    const s=(S.jnSubs||[]).find(v=>v.id===id);S.confirm=null;if(s)guard(()=>JN.subDel(s),()=>t('jn_rejected'))},
  jnEmp(el){S.jnOpen=false;A.tab({dataset:{k:'hr'}});A.hrOpen({dataset:{id:el.dataset.id}})}
});
/* the button beside «+ add employee» */
{const _v=hrEmpsView;hrEmpsView=function(){const h=_v();
  const n=(S.jnSubs||[]).filter(s=>s.status==='sent').length;
  return h.replace('<button class="btn btn-sun" data-act="hrNew">',`<button class="btn" data-act="jnOpen">🔗 ${t('jn_btn')}${n?` <span class="badge num">${n}</span>`:''}</button><button class="btn btn-sun" data-act="hrNew">`)}}

/* ---------- HR: turn a received link into an employee file ---------- */
async function jnBuild(x){
  const base=x.base||'invites/'+x.id;
  const f=x.f||{};const files={};for(const k of JN_FILES)files[k]=await JN.getFile(base,k);
  const read={};
  for(const k of ['id','pass'])if(files[k]&&typeof readIdAI==='function'&&S.fb){try{const r=await readIdAI(files[k]);if(r)for(const [a,b] of Object.entries(r))if(a!=='kind'&&a!=='name'&&a!=='job'&&b&&!read[a])read[a]=b}catch(e){}}
  let bank='',note=t('jn_note');
  if(files.iban&&S.fb){try{const r=await jnReadIban(files.iban);if(r){bank=r.bank||'';if(r.iban&&r.iban!==normIban(f.iban||''))note+=' · '+t('jn_ibanDiff',{a:r.iban});if(!f.iban&&r.iban)f.iban=r.iban}}catch(e){}}
  const id='E-J'+x.id.slice(0,10).toUpperCase();
  if(!empById(id)){
    const draft=Object.assign({},read,{name:x.name,branch:x.branch,job:x.job||read.job||'',status:'active',
      phone:f.phone||'',email:f.email||'',iban:f.iban||'',addr:f.addr||'',bank,note,hire:dayKey(Date.now())});
    await X.put('employees',id,empData(draft,id));
    const nm={id:t('jn_idPh'),pass:t('jn_passPh'),photo:t('jn_selfPh'),iban:t('jn_ibanPh')},kd={id:'iqama',pass:'passport',photo:'other',iban:'other'};
    for(const k of JN_FILES)if(files[k])await EF.add(id,{kind:kd[k],name:nm[k]+'.jpg',type:'image/jpeg',size:Math.round(files[k].length*0.75)},files[k]);
  }
  await JN.dropFiles(base);
  if(x.sub)await JN.subUpd(x.sub,{status:'done',emp:id,f:{}});else await JN.upd(x.id,{status:'done',emp:id,f:{}});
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
/* a device alert for each new group-link submission waiting for approval */
function jnRingSubs(){if(typeof tmRing!=='function')return;tmRing('jnSubs',(S.jnSubs||[]).filter(s=>s.status==='sent'),s=>{
  if(typeof tmDevice==='function')tmDevice(t('jn_newSub'),s.name+' · '+placeL(s.branch),'jns-'+s.id)})}
function jnLoadDemo(){if(S.joinT)return;S.invites=S.role==='hr'?MEM('invites'):[];S.jnSubs=S.role==='hr'?MEM('jnsubs'):[];if(S.role==='hr'){jnRingSubs();setTimeout(jnAuto,0)}}
function jnStart(u,onErr){if(S.role!=='hr')return;
  u.push(db.collection('invites').onSnapshot(s=>{S.invites=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render();jnAuto()},onErr));
  u.push(db.collectionGroup('subs').onSnapshot(s=>{S.jnSubs=s.docs.map(d=>Object.assign({},d.data(),{id:d.id,inv:d.ref.parent.parent.id}));jnRingSubs();render()},onErr))}
/* read the IBAN certificate with Gemini: the IBAN and the bank's name */
const JN_IBAN_PROMPT='This photo is a bank IBAN certificate or bank letter from Saudi Arabia. Read it exactly as printed. Answer with JSON only, null for anything not printed: {"iban":string (the IBAN, letters and digits only),"bank":string (the bank name, in Arabic if printed in Arabic)}.';
async function jnReadIban(dataUrl){if(typeof aiModel!=='function'||!S.fb)return null;const data=dataUrl.split(',')[1];
  for(const name of AI_MODELS){if(typeof aiDead!=='undefined'&&aiDead[name])continue;
    try{const m=await aiModel(name);const res=await Promise.race([m.generateContent([JN_IBAN_PROMPT,{inlineData:{mimeType:'image/jpeg',data}}]),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),25000))]);
      const j=JSON.parse(res.response.text().replace(/^\s*\x60\x60\x60(?:json)?|\x60\x60\x60\s*$/g,''));
      const iban=j&&j.iban?normIban(jnDig(j.iban)):'';return{iban:ibanOk(iban)?iban:'',bank:j&&j.bank?String(j.bank).trim().slice(0,60):''}}
    catch(e){}}
  return null}
/* keep email and address when HR edits the file later */
{const _e=empData;empData=function(d,id){const r=_e(d,id);r.email=String(d.email??'').trim();r.addr=String(d.addr??'').trim();return r}}

/* ---------- the employee's page (opened from the link, no code) ---------- */
function jnShrink(file,max){return new Promise((res,rej)=>{const url=URL.createObjectURL(file);const i=new Image();
  i.onload=()=>{const sc=Math.min(1,max/Math.max(i.width,i.height));const c=document.createElement('canvas');c.width=Math.round(i.width*sc);c.height=Math.round(i.height*sc);
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',0.82))};
  i.onerror=e=>{URL.revokeObjectURL(url);rej(e)};i.src=url})}
async function jnLoad(){
  for(let i=0;i<120&&S.fb&&!(db&&S.uid);i++)await new Promise(r=>setTimeout(r,150));
  try{const x=await JN.get(S.joinT);S.jnInv=x&&jnLive(x)?x:false}catch(e){S.jnInv=false}
  render();
}
function jnView(){
  const wrap=h=>`<div class="jn"><div class="jn-hero">${h}</div></div>`;
  if(S.jnSent)return wrap(`<div class="jn-done">✓</div><h1>${esc(t('jn_thanksT'))}</h1><p>${esc(t('jn_thanks'))}</p>`);
  if(S.jnInv==null)return wrap(`<p class="hint">${t('jn_loading')}</p>`);
  if(!S.jnInv)return wrap(`<p>${esc(t('jn_gone'))}</p>`);
  const x=S.jnInv,v=S.jnV||{},ph=S.jnPh||{},G=x.kind==='group';
  const has=k=>!!String(v[k]||'').trim();
  const req1=G?['name','branch','job'].filter(has).length===3:true;
  const req2=!!(ph.id&&ph.photo&&ph.iban),req3=has('phone')&&has('email')&&has('iban');
  const all=[...(G?['name','branch','job'].map(has):[]),!!ph.id,!!ph.photo,!!ph.iban,has('phone'),has('email'),has('iban'),!!v.agree];
  const done=all.filter(Boolean).length,pct=Math.round(done/all.length*100);
  const inp=(k,l,type,opt)=>`<label class="jn-f"><span>${esc(l)}${opt?` <small>${t('jn_opt')}</small>`:''}</span><input class="field${type==='tel'?' num':''}" id="jv-${k}" data-in="jnV" data-f="${k}" type="${type||'text'}" value="${esc(v[k]||'')}"${['phone','email','iban','short','zip','bld','extra'].includes(k)?' dir="ltr"':''}${k==='iban'?' placeholder="SA00 0000 0000 0000 0000 0000"':''}${k==='phone'?' placeholder="05XXXXXXXX"':''} autocomplete="${{phone:'tel',email:'email',name:'name'}[k]||'off'}"></label>`;
  const pic=(k,l,ic,opt)=>`<label class="jn-tile${ph[k]?' has':''}">${ph[k]?`<img src="${ph[k]}" alt="">`:`<span class="jn-ti">${ic}</span>`}
    <span class="jn-tl">${esc(l)}${opt?` <small>${t('jn_opt')}</small>`:''}</span><span class="jn-ta">${ph[k]?t('jn_change'):t('jn_tap')}</span><input type="file" accept="image/*" data-jnph="${k}" hidden></label>`;
  const step=(n,ok,title,hint,body)=>`<section class="jn-step${ok?' ok':''}"><div class="jn-sh"><span class="jn-n">${ok?'✓':n}</span><div><h3>${esc(title)}</h3>${hint?`<p>${esc(hint)}</p>`:''}</div></div>${body}</section>`;
  const s1=G?`<div class="jn-g">${inp('name',t('jn_fullName'))}
      <label class="jn-f"><span>${t('jn_myBranch')}</span><select class="field" id="jv-branch" data-in="jnV" data-f="branch"><option value="">—</option>${hrPlaces().map(p=>`<option value="${esc(p)}"${v.branch===p?' selected':''}>${esc(placeL(p))}</option>`).join('')}</select></label>
      ${inp('job',t('hr_job'))}</div>`
    :`<div class="jn-who"><b>${esc(x.name)}</b><span>${esc(placeL(x.branch))}${x.job?' · '+esc(x.job):''}</span></div>`;
  return`<div class="jn">
  <div class="jn-hero">
    <h1>${esc(G?t('jn_welcomeG'):t('jn_welcome',{n:x.name}))}</h1><p>${esc(t('jn_intro'))}</p>
    <div class="jn-prog" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>
    <div class="jn-pl num">${esc(t('jn_prog',{d:done,n:all.length}))}</div></div>
  ${step(1,req1,t('jn_s1'),G?t('jn_s1hG'):'',s1)}
  ${step(2,req2,t('jn_s2'),t('jn_s2h'),`<div class="jn-tiles">${pic('id',t('jn_idPh'),'🪪')}${pic('iban',t('jn_ibanPh'),'🏦')}${pic('photo',t('jn_selfPh'),'🙂')}${pic('pass',t('jn_passPh'),'🛂',1)}</div>`)}
  ${step(3,req3,t('jn_s3'),'',`<div class="jn-g">${inp('phone',t('jn_phone'),'tel')}${inp('email',t('jn_email'),'email')}${inp('iban',t('jn_iban'))}</div>`)}
  ${step(4,false,t('jn_addr'),t('jn_s4h'),`<div class="jn-g sm">${inp('short',t('jn_short'),'text',1)}${inp('bld',t('jn_bld'),'tel',1)}${inp('street',t('jn_street'),'text',1)}${inp('dist',t('jn_dist'),'text',1)}${inp('city',t('jn_city'),'text',1)}${inp('zip',t('jn_zip'),'tel',1)}${inp('extra',t('jn_extra'),'tel',1)}</div>`)}
  <label class="jn-agree"><input type="checkbox" id="jv-agree" data-in="jnV" data-f="agree"${v.agree?' checked':''}><span>${esc(t('jn_agree'))}</span></label>
  <div class="jn-bar"><button class="btn btn-sun" data-act="jnSend"${S.jnBusy?' disabled':''}>${S.jnBusy?t('jn_sending'):t('jn_send')}</button></div>
  </div>`;
}
const jnDig=s=>String(s||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c));
document.addEventListener('input',ev=>{const el=ev.target;if(el.dataset&&el.dataset.in==='jnV')S.jnV=Object.assign({},S.jnV,{[el.dataset.f]:el.type==='checkbox'?el.checked:el.value})});
document.addEventListener('change',async ev=>{const el=ev.target;
  if(el.dataset&&el.dataset.in==='jnV'){S.jnV=Object.assign({},S.jnV,{[el.dataset.f]:el.type==='checkbox'?el.checked:el.value});render();return}
  const k=el.dataset&&el.dataset.jnph;if(!k||!el.files||!el.files[0])return;
  try{S.jnPh=Object.assign({},S.jnPh,{[k]:await jnShrink(el.files[0],S.fb?(k==='photo'?900:1800):700)})}catch(e){toast(t('m_photoFail'))}
  render();
});
A.jnSend=async function(){
  const v=S.jnV||{},ph=S.jnPh||{};const miss=[];const G=S.jnInv&&S.jnInv.kind==='group';
  if(G){if(!String(v.name||'').trim())miss.push(t('jn_fullName'));if(!v.branch)miss.push(t('jn_myBranch'));if(!String(v.job||'').trim())miss.push(t('hr_job'))}
  if(!ph.id)miss.push(t('jn_idPh'));if(!ph.iban)miss.push(t('jn_ibanPh'));if(!ph.photo)miss.push(t('jn_selfPh'));
  [['phone','jn_phone'],['email','jn_email'],['iban','jn_iban']].forEach(([k,l])=>{if(!String(v[k]||'').trim())miss.push(t(l))});
  if(!v.agree)miss.push(t('jn_agree'));
  if(miss.length){toast(t('jn_need',{f:miss.join('، ')}));return}
  const phone=jnDig(v.phone).replace(/[^\d+]/g,'');if(!/^\+?\d{9,15}$/.test(phone)){toast(t('jn_badPhone'));return}
  const email=String(v.email).trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){toast(t('jn_badEmail'));return}
  const iban=normIban(jnDig(v.iban));if(!ibanOk(iban)){toast(t('jn_badIban'));return}
  const c=s=>String(jnDig(s)||'').trim().slice(0,120);
  const addr=[c(v.short),[c(v.bld),c(v.street)].filter(Boolean).join(' '),c(v.dist),[c(v.city),c(v.zip)].filter(Boolean).join(' '),v.extra?t('jn_extra')+' '+c(v.extra):''].filter(Boolean).join('، ');
  S.jnBusy=true;render();
  try{if(G){const sid=jnTok();for(const k of JN_FILES)if(ph[k])await JN.putFile('invites/'+S.joinT+'/subs/'+sid,k,ph[k]);
      await JN.subAdd(S.joinT,sid,{name:String(v.name).trim().replace(/\s+/g,' ').slice(0,120),branch:v.branch,job:String(v.job).trim().slice(0,80),f:{phone,email,iban,addr}})}
    else{for(const k of JN_FILES)if(ph[k])await JN.putFile('invites/'+S.joinT,k,ph[k]);
      await JN.submit(S.joinT,{phone,email,iban,addr})}
    S.jnSent=true;S.jnPh={};S.jnV={};
  }catch(e){toast(t('jn_fail'))}
  S.jnBusy=false;render();
};
/* the link replaces the whole app: no menu, no sign-in */
if(S.joinT){
  const _r=render;render=function(){
    applyLang();
    document.getElementById('tabs').hidden=true;document.getElementById('menuBtn').hidden=true;
    document.getElementById('layout').classList.add('no-nav');document.getElementById('app').classList.remove('signin');document.documentElement.classList.remove('signin');document.getElementById('app').classList.add('jn-mode');
    ['who','logoutBox','cart','sheet'].forEach(i=>{const e=document.getElementById(i);if(e)e.innerHTML=''});
    const ae=document.activeElement,fid=ae&&ae.id;
    document.getElementById('main').innerHTML=jnView();
    if(fid){const e=document.getElementById(fid);if(e&&e!==document.activeElement)e.focus({preventScroll:true})}
  };
  setTimeout(jnLoad,0);
}

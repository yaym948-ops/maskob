/* Maskob — sign in with the fingerprint or face (passkey on this device) instead of typing the code.
   After a sign-in with the typed code, the app offers «تفعيل الدخول بالبصمة». Turning it on creates a passkey on the
   device (Face ID, Touch ID, fingerprint, Windows Hello) and asks it for a secret (the WebAuthn PRF extension); the code
   is encrypted with that secret (AES-GCM) and kept on the device. To sign in, the passkey is asked again after the
   fingerprint or face, the code is decrypted in memory and checked by the server exactly like a typed code.
   Devices whose passkeys give no such secret do not get the option (the code is never kept unencrypted).
   Every account may turn it on, each on its own devices; several accounts can be kept on one device.
   Stored on the device: localStorage mk.bio = [{id, salt, iv, ct, label, key, at}], mk.bioNo = accounts that said «later». */
Object.assign(T,{
  bio_offer:['ادخل المرة القادمة بالبصمة أو الوجه بدل كتابة الرمز.','Next time, sign in with your fingerprint or face instead of the code.','পরের বার কোডের বদলে আঙুলের ছাপ বা মুখ দিয়ে ঢুকুন।','اگلی بار کوڈ کے بجائے فنگر پرنٹ یا چہرے سے داخل ہوں۔'],
  bio_on:['تفعيل الدخول بالبصمة','Turn on fingerprint sign-in','আঙুলের ছাপে প্রবেশ চালু করুন','فنگر پرنٹ سے داخلہ آن کریں'],
  bio_later:['لاحقاً','Later','পরে','بعد میں'],
  bio_done:['تم. ادخل بالبصمة أو الوجه في المرة القادمة.','Done. Use your fingerprint or face next time.','হয়েছে। পরের বার আঙুলের ছাপ বা মুখ ব্যবহার করুন।','ہو گیا۔ اگلی بار فنگر پرنٹ یا چہرہ استعمال کریں۔'],
  bio_noPrf:['هذا الجهاز لا يدعم حفظ الرمز مشفراً بالبصمة، استمر بالرمز.','This device cannot keep the code encrypted with a fingerprint; keep using the code.','এই ডিভাইস আঙুলের ছাপে কোড এনক্রিপ্ট রাখতে পারে না; কোড ব্যবহার করুন।','یہ ڈیوائس فنگر پرنٹ سے کوڈ محفوظ نہیں رکھ سکتی؛ کوڈ استعمال کریں۔'],
  bio_cancel:['لم يكتمل التحقق بالبصمة.','The fingerprint check was not completed.','আঙুলের ছাপ যাচাই সম্পূর্ণ হয়নি।','فنگر پرنٹ کی تصدیق مکمل نہیں ہوئی۔'],
  bio_login:['الدخول بالبصمة','Sign in with fingerprint','আঙুলের ছাপে প্রবেশ','فنگر پرنٹ سے داخلہ'],
  bio_as:['الدخول بالبصمة — {n}','Fingerprint sign-in — {n}','আঙুলের ছাপে প্রবেশ — {n}','فنگر پرنٹ سے داخلہ — {n}'],
  bio_remove:['إيقاف البصمة لهذا الحساب','Turn off fingerprint for this account','এই অ্যাকাউন্টে আঙুলের ছাপ বন্ধ','اس اکاؤنٹ کے لیے فنگر پرنٹ بند'],
  bio_removed:['أُوقف الدخول بالبصمة لهذا الحساب على هذا الجهاز.','Fingerprint sign-in turned off for this account on this device.','এই ডিভাইসে এই অ্যাকাউন্টের আঙুলের ছাপ প্রবেশ বন্ধ।','اس ڈیوائس پر اس اکاؤنٹ کا فنگر پرنٹ داخلہ بند۔'],
  bio_stale:['تغيّر رمز هذا الحساب. ادخل بالرمز الجديد وفعّل البصمة من جديد.','This account\'s code changed. Sign in with the new code and turn fingerprint on again.','এই অ্যাকাউন্টের কোড বদলেছে। নতুন কোড দিয়ে ঢুকে আবার চালু করুন।','اس اکاؤنٹ کا کوڈ بدل گیا۔ نئے کوڈ سے داخل ہو کر دوبارہ آن کریں۔']
});
const BIO={
  b64:u=>btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),
  unb64:s=>{s=String(s).replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),c=>c.charCodeAt(0))},
  rnd:n=>crypto.getRandomValues(new Uint8Array(n)),
  list(){try{const L=JSON.parse(localStorage.getItem('mk.bio')||'[]');return Array.isArray(L)?L:[]}catch(e){return[]}},
  save(L){try{localStorage.setItem('mk.bio',JSON.stringify(L))}catch(e){}},
  no(){try{return JSON.parse(localStorage.getItem('mk.bioNo')||'[]')}catch(e){return[]}},
  /* a platform passkey that can verify the person (fingerprint, face, device PIN) */
  async can(){try{return!!(window.PublicKeyCredential&&window.isSecureContext&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())}catch(e){return false}},
  async keyOf(first){return crypto.subtle.importKey('raw',first,'AES-GCM',false,['encrypt','decrypt'])},
  /* ask the passkey (fingerprint or face) for its secret */
  async secret(id,salt){const a=await navigator.credentials.get({publicKey:{challenge:BIO.rnd(32),rpId:location.hostname,allowCredentials:[{type:'public-key',id:BIO.unb64(id)}],
      userVerification:'required',timeout:60000,extensions:{prf:{eval:{first:BIO.unb64(salt)}}}}});
    const r=a.getClientExtensionResults&&a.getClientExtensionResults(),f=r&&r.prf&&r.prf.results&&r.prf.results.first;return f||null}
};
/* the account behind a sign-in: the same code key the server checks */
const bioKey=()=>S._bioH||(S.auth&&S.auth.h)||'';
const bioLabel=()=>S.userName||(typeof roleL==='function'?roleL(S.role):S.role)+(S.branch?' — '+S.branch:'');
/* the typed code is kept in memory only until the offer is answered or the page reloads */
{const _l=loginOk;loginOk=function(r,h,br,user,name){const pin=S.pad&&/^[0-9]{4,6}$/.test(S.pad.val||'')?S.pad.val:null;_l.apply(this,arguments);S._bioH=h;
  S._bioPin=pin&&!S._bioUsing?pin:null;S._bioUsing=false;S._bioOffer=false;
  if(S._bioPin&&!BIO.list().some(x=>x.key===h)&&!BIO.no().includes(h))BIO.can().then(ok=>{if(ok&&S._bioPin){S._bioOffer=true;render()}})}}
{const _v=view;view=function(){const h=_v();if(!S._bioOffer||!S.role)return h;
  return`<div class="note-bar bio-offer" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px"><span style="flex:1;min-width:180px">${esc(t('bio_offer'))}</span>
    <button class="btn btn-sun rp-btn" data-act="bioOn">${esc(t('bio_on'))}</button><button class="btn btn-ghost rp-btn" data-act="bioLater">${esc(t('bio_later'))}</button></div>`+h}}
/* the sign-in screen: one button per account kept on this device */
{const _p=pinPad;pinPad=function(){const h=_p(),L=BIO.list();if(S.pad.step!=='enter'||!L.length||!window.PublicKeyCredential)return h;
  const b=`<div class="bio-box" style="display:grid;gap:6px;margin-bottom:4px;width:100%">${L.map((x,i)=>`<div style="display:flex;gap:6px"><button class="btn btn-navy" style="flex:1" data-act="bioGo" data-i="${i}" ${S._bioBusy?'disabled':''}>${typeof ico==='function'?ico('shield'):''} ${esc(L.length>1?t('bio_as',{n:x.label}):t('bio_login'))}</button>
    <button class="btn btn-ghost" data-act="bioDel" data-i="${i}" aria-label="${esc(t('bio_remove'))}" title="${esc(t('bio_remove'))}">×</button></div>`).join('')}</div>`;
  return h.replace('<div class="pad">',b+'<div class="pad">')}}
Object.assign(A,{
  bioLater(){const h=bioKey();if(h){const n=BIO.no();if(!n.includes(h)){n.push(h);try{localStorage.setItem('mk.bioNo',JSON.stringify(n))}catch(e){}}}S._bioOffer=false;S._bioPin=null;render()},
  async bioOn(){const pin=S._bioPin,h=bioKey();if(!pin||!h)return;S._bioOffer=false;render();
    try{const salt=BIO.rnd(32),uid=BIO.rnd(16),label=bioLabel();
      const c=await navigator.credentials.create({publicKey:{challenge:BIO.rnd(32),rp:{name:'مسكوب',id:location.hostname},user:{id:uid,name:label,displayName:label},
        pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],timeout:60000,attestation:'none',
        authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},extensions:{prf:{eval:{first:salt}}}}});
      const id=BIO.b64(c.rawId),r=c.getClientExtensionResults&&c.getClientExtensionResults();
      if(!(r&&r.prf&&(r.prf.enabled||r.prf.results))){toast(t('bio_noPrf'));S._bioPin=null;return}
      let first=r.prf.results&&r.prf.results.first;if(!first)first=await BIO.secret(id,BIO.b64(salt));
      if(!first){toast(t('bio_noPrf'));S._bioPin=null;return}
      const iv=BIO.rnd(12),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await BIO.keyOf(first),new TextEncoder().encode(pin));
      BIO.save(BIO.list().filter(x=>x.key!==h).concat([{id,salt:BIO.b64(salt),iv:BIO.b64(iv),ct:BIO.b64(ct),label,key:h,at:nowIso()}]));
      S._bioPin=null;toast(t('bio_done'))}
    catch(e){S._bioPin=null;toast(t('bio_cancel'))}},
  async bioGo(el){const x=BIO.list()[+el.dataset.i];if(!x||S._bioBusy||Date.now()<S.lockUntil)return;S._bioBusy=true;render();
    let pin=null;
    try{const first=await BIO.secret(x.id,x.salt);if(first)pin=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:BIO.unb64(x.iv)},await BIO.keyOf(first),BIO.unb64(x.ct)))}
    catch(e){}
    S._bioBusy=false;
    if(!pin||!/^[0-9]{4,6}$/.test(pin)){toast(t('bio_cancel'));render();return}
    /* the server checks the code as if it had been typed */
    const e=await findCode(pin);
    if(!e){BIO.save(BIO.list().filter(y=>y.id!==x.id));toast(t('bio_stale'));render();return}
    S._bioUsing=true;S.fails=0;if(typeof aclSet==='function')aclSet(e.acl||{});loginOk(e.role,e.h,e.branch,e.user,e.name);
    if(['manager','finance','branch'].includes(e.role)&&EXT.tabs.some(y=>y.k==='kpi'))S.tab='kpi';render()},
  bioDel(el){const L=BIO.list(),x=L[+el.dataset.i];if(!x)return;BIO.save(L.filter(y=>y!==x));toast(t('bio_removed'));render()}
});

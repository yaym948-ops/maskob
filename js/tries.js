/* Maskob — a sign-in attempt limit kept by the database, not the browser (2026-12).
   Before a typed code (or one opened with the fingerprint) is checked, the device records the attempt in
   tries/{uid} {n, since, at, hs}: hs are the code hashes this attempt may look up. The rules allow
   - at most TRY_MAX (30) attempts in a TRY_WIN window per signed-in device identity (a page refresh does not reset it),
   - reading codes/{h} only for a hash of the last attempt (within a minute), for your own session's code, or for the
     account managers who check that a new code is free,
   - a new session only for a hash of the last attempt (or the same code the session already has).
   The local lock (5 wrong codes → 30 seconds) is now kept on the device across a refresh as well.
   Limit: clearing the site's data gives a new anonymous identity; Firebase limits how fast those can be made, and
   App Check enforcement in the Firebase console would close it further. */
const TRY_MAX=30,TRY_WIN=10*60*1000;
Object.assign(T,{
  try_lock:['محاولات كثيرة من هذا الجهاز. انتظر حتى {t} ثم حاول مجدداً.','Too many attempts from this device. Wait until {t} and try again.','এই ডিভাইস থেকে অনেক চেষ্টা। {t} পর্যন্ত অপেক্ষা করুন।','اس ڈیوائس سے بہت زیادہ کوششیں۔ {t} تک انتظار کریں۔']
});
/* the lock survives a refresh */
S.lockUntil=Math.max(S.lockUntil||0,+(LS.get('mk.lock',0)||0));
const tryKeep=()=>LS.set('mk.lock',S.lockUntil||0);
{const _w=wrongCode;wrongCode=function(){_w();tryKeep()}}
const tryHM=ms=>{const d=new Date(ms);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
/* record one attempt; false when the database refuses (too many) */
async function tryBump(hs){
  if(!S.fb||!S.uid)return true;
  const ref=db.doc('tries/'+S.uid),ts=firebase.firestore.FieldValue.serverTimestamp();
  let cur=null;try{const s=await ref.get();cur=s.exists?s.data():null}catch(e){}
  const since=cur&&cur.since&&typeof cur.since.toMillis==='function'?cur.since:null;
  const fresh={n:1,since:ts,at:ts,hs},next=since?{n:(+cur.n||0)+1,since,at:ts,hs}:null;
  const first=!since||Date.now()-since.toMillis()>=TRY_WIN?fresh:next;
  try{await ref.set(first);S._triedHs=hs;return true}catch(e){}
  /* the device clock may disagree with the server about the window: try the other form once */
  const other=first===fresh?next:fresh;
  if(other)try{await ref.set(other);S._triedHs=hs;return true}catch(e){}
  S.lockUntil=Math.max(S.lockUntil||0,since?since.toMillis()+TRY_WIN:Date.now()+TRY_WIN);tryKeep();setTimeout(render,Math.max(0,S.lockUntil-Date.now())+200);
  return false}
/* every code check goes through the limit first */
/* Checks run one after another: the pad checks a 6-digit code after the 4th, 5th and 6th digit, and overlapping
   checks overwrote each other's attempt record, so the last (right) code was refused. A check whose digits were
   already typed past is skipped without counting an attempt. */
let tryChain=Promise.resolve();
{const _f=findCode;findCode=function(pin){if(!S.fb)return _f(pin);
  const run=async()=>{
    if(S.pad&&S.pad.val&&S.pad.val!==pin)return null;
    const keys=['u',...DEPTS,...(S.branches||[]).map(b=>'branch:'+b)];
    const hs=[...new Set(await Promise.all(keys.map(k=>hashPin(k,pin))))].slice(0,60);
    if(!await tryBump(hs)){if(S.pad)S.pad.err=t('try_lock',{t:tryHM(S.lockUntil)});return null}
    return _f(pin)};
  const p=tryChain.then(run,run);tryChain=p.catch(()=>{});return p}}
/* a session for a code not checked through findCode (first-time setup) records its own attempt */
{const _s=Store.fbTrySession.bind(Store);Store.fbTrySession=async function(role,branch,h,user,name){
  if(S.fb&&!(S._triedHs||[]).includes(h)&&!await tryBump([h]))return false;return _s(role,branch,h,user,name)}}
/* the lock message names the time it ends */
{const _p=pinPad;pinPad=function(){const h=_p();if(Date.now()<S.lockUntil&&S.lockUntil-Date.now()>40000)return h.replace(esc(t('tooMany')),esc(t('try_lock',{t:tryHM(S.lockUntil)})));return h}}

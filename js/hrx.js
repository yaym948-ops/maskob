/* Maskob — ideas board batch 5: human resources.
   - IBAN certificate: HR photographs the bank's IBAN certificate in the employee form; Gemini reads the IBAN, the bank and
     the account holder's name. A typed IBAN is checked (Saudi, mod-97) and names its bank from the bank code.
   - Attendance (الحضور والانصراف) from the fingerprint device: HR uploads the device's Excel export (one row per punch,
     or one row per day with in and out); each employee is matched by the fingerprint number (or the employee number, or
     the name) and each day is compared with the branch's weekly schedule, approved leave and approved excuses: late
     minutes, early leaving, absence. Branches and operations see their own branch.
       att/{emp}_{date}: {emp, empName, branch, date, in:'HH:MM', out:'HH:MM', n (punches), src:'fp', file, at, by} */
/* ---------- IBAN ---------- */
const SA_BANKS={'10':'البنك الأهلي السعودي','80':'مصرف الراجحي','20':'بنك الرياض','45':'البنك السعودي الأول (ساب)','55':'البنك السعودي الفرنسي','05':'مصرف الإنماء','15':'بنك البلاد',
  '30':'البنك العربي الوطني','60':'بنك الجزيرة','65':'البنك السعودي للاستثمار','40':'البنك الأهلي السعودي','50':'البنك السعودي الأول (ساب)','90':'بنك الخليج الدولي','95':'بنك الإمارات دبي الوطني'};
const ibanClean=v=>String(v||'').replace(/[\s-]/g,'').toUpperCase().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
function ibanValid(v){const s=ibanClean(v);if(!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)||(s.startsWith('SA')&&s.length!==24))return false;
  const r=(s.slice(4)+s.slice(0,4)).replace(/[A-Z]/g,c=>String(c.charCodeAt(0)-55));let m=0;for(const ch of r)m=(m*10+ +ch)%97;return m===1}
const ibanBank=v=>{const s=ibanClean(v);return s.startsWith('SA')&&s.length===24?SA_BANKS[s.slice(4,6)]||'':''};
const IBAN_PROMPT='This photo is a bank IBAN certificate (شهادة آيبان) or bank letter from Saudi Arabia. Read it exactly as printed. Answer with JSON only, null for anything not printed: '+
  '{"iban":string (the IBAN, starting SA, no spaces),"bank":string (bank name in Arabic if printed),"nameAr":string (account holder name in Arabic),"nameEn":string (account holder name in Latin letters),"account":string (account number)}';
async function readIbanAI(dataUrl){if(typeof aiModel!=='function'||!S.fb||!window.FIREBASE_CONFIG)throw new Error('offline');
  const data=dataUrl.split(',')[1];let last=null;
  for(const name of AI_MODELS){if(aiDead[name])continue;
    try{const m=await aiModel(name);
      const res=await Promise.race([m.generateContent([IBAN_PROMPT,{inlineData:{mimeType:'image/jpeg',data}}]),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),25000))]);
      const j=JSON.parse(res.response.text().replace(/^\s*\x60\x60\x60(?:json)?|\x60\x60\x60\s*$/g,''));if(j&&j.iban)return j}
    catch(e){last=e;if(/404|not found/i.test(String(e&&e.message)))aiDead[name]=true}}
  if(last)throw last;return null}
/* fills the form from a reading; the name only when the form has none */
function ibanApply(d,j){const ib=ibanClean(j.iban);if(!ibanValid(ib))return false;d.iban=ib;d.bank=ibanBank(ib)||String(j.bank||'').trim()||d.bank||'';
  if(!String(d.name||'').trim())d.name=String(j.nameAr||j.nameEn||'').trim();return true}
function ibanScanBlock(){const d=S.hrDraft||{},bad=d.iban&&!ibanValid(d.iban);
  return`<div class="id-scan"><label class="btn btn-navy rp-btn${S.ibBusy?' busy':''}" style="cursor:pointer">${typeof ico==='function'?ico('camera','b-ic'):''}${esc(t(S.ibBusy?'id_reading':'ib_scan'))}<input type="file" id="ibanScanIn" accept="image/*" hidden ${S.ibBusy?'disabled':''}></label>
    <span class="hint">${esc(t('ib_hint'))}</span>${bad?`<div class="hint mis">${esc(t('ib_bad'))}</div>`:''}</div>`}
document.addEventListener('change',async ev=>{const el=ev.target;if(!el)return;
  if(el.id==='hr-iban'&&S.hrDraft){const d=S.hrDraft,ib=ibanClean(el.value);if(ibanValid(ib)){d.iban=ib;const b=ibanBank(ib);if(b&&!String(d.bank||'').trim())d.bank=b}render();return}
  if(el.id!=='ibanScanIn'||!el.files||!el.files[0]||!S.hrDraft)return;
  S.ibBusy=true;render();
  try{const url=typeof phShrink==='function'?await phShrink(el.files[0]):null;const j=url?await readIbanAI(url):null;
    if(j&&ibanApply(S.hrDraft,j))toast(t('ib_done'));else toast(t('ib_fail'))}
  catch(e){toast(t(String(e&&e.message)==='offline'?'id_offline':'ib_fail'))}
  S.ibBusy=false;render()});

/* ---------- reading the fingerprint export ---------- */
const AT_GRACE=10;
const p2=n=>String(n).padStart(2,'0');
function atDT(v){const out={date:'',time:''};if(v==null||v==='')return out;
  if(typeof v==='number'){if(v>20000){const ms=Math.round((v-25569)*864e5),d=new Date(ms);out.date=d.toISOString().slice(0,10);const f=v%1;if(f>0.00001)out.time=d.toISOString().slice(11,16)}else if(v<1&&v>=0){const m=Math.round(v*1440);out.time=p2(Math.floor(m/60)%24)+':'+p2(m%60)}return out}
  if(v instanceof Date&&!isNaN(v)){out.date=v.toISOString().slice(0,10);out.time=v.toISOString().slice(11,16);return out}
  const s=String(v).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim();let m;
  if((m=/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s)))out.date=m[1]+'-'+p2(m[2])+'-'+p2(m[3]);
  else if((m=/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(s))){let a=+m[1],b=+m[2];const[dd,mm]=a>12?[a,b]:b>12?[b,a]:[a,b];out.date=m[3]+'-'+p2(mm)+'-'+p2(dd)}
  const tm=/(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm|ص|م)?/i.exec(s.replace(out.date?/^\S+\s*/:/^$/,'')||s);
  if(tm){let h=+tm[1];const ap=(tm[3]||'').toLowerCase();if((ap==='pm'||ap==='م')&&h<12)h+=12;if((ap==='am'||ap==='ص')&&h===12)h=0;out.time=p2(h)+':'+tm[2]}
  return out}
const AT_H={id:/^(ac[-. ]?no\.?|no\.?|id|user ?id|emp(loyee)? ?(no\.?|id|code)?|enroll(ment)? ?(no|id)?|badge|person ?id|رقم الموظف|الرقم الوظيفي|رقم البصمة|الرقم|رقم|كود|الكود)$/i,
  name:/name|الاسم|اسم/i,dt:/date ?\/? ?time|datetime|check ?time|punch ?time|التاريخ والوقت|وقت البصمة|^time$/i,date:/^date$|^التاريخ$|^اليوم$|^day$|^التاريخ /i,time:/^time$|^الوقت$/i,
  inn:/clock ?in|check ?in|on ?duty|^in$|دخول|حضور|الحضور/i,out:/clock ?out|check ?out|off ?duty|^out$|خروج|انصراف|الانصراف/i};
function atParse(aoa){let hi=-1,C={};
  for(let r=0;r<Math.min(15,aoa.length);r++){const H=(aoa[r]||[]).map(v=>String(v||'').trim());const c={};
    H.forEach((h,i)=>{if(!h)return;if(c.id==null&&AT_H.id.test(h))c.id=i;else if(c.name==null&&AT_H.name.test(h))c.name=i;else if(c.dt==null&&AT_H.dt.test(h)&&!AT_H.inn.test(h))c.dt=i;
      else if(c.date==null&&AT_H.date.test(h))c.date=i;else if(c.inn==null&&AT_H.inn.test(h))c.inn=i;else if(c.out==null&&AT_H.out.test(h))c.out=i;else if(c.time==null&&AT_H.time.test(h))c.time=i});
    if((c.id!=null||c.name!=null)&&(c.dt!=null||c.date!=null||c.inn!=null)){hi=r;C=c;break}}
  if(hi<0)return null;const G={};
  const key=(id,name,date)=>{const k=(id||name)+'|'+date;return G[k]||(G[k]={id,name,date,times:[],inn:'',out:''})};
  aoa.slice(hi+1).forEach(row=>{if(!row||!row.some(v=>String(v).trim()))return;const id=C.id!=null?String(row[C.id]).trim().replace(/^0+(?=\d)/,''):'',name=C.name!=null?String(row[C.name]).trim():'';if(!id&&!name)return;
    if(C.inn!=null||C.out!=null){const base=atDT(C.date!=null?row[C.date]:C.dt!=null?row[C.dt]:''),a=atDT(row[C.inn]),b=C.out!=null?atDT(row[C.out]):{};const date=base.date||a.date;if(!date)return;
      const g=key(id,name,date);if(a.time)g.times.push(a.time);if(b.time)g.times.push(b.time);if(a.time&&!g.inn)g.inn=a.time;if(b.time)g.out=b.time;return}
    const x=C.dt!=null?atDT(row[C.dt]):atDT(row[C.date]),y=C.time!=null?atDT(row[C.time]):{};const date=x.date,time=x.time||y.time;if(!date||!time)return;key(id,name,date).times.push(time)});
  return Object.values(G).map(g=>{const T=[...g.times].sort();return{id:g.id,name:g.name,date:g.date,in:g.inn||T[0]||'',out:g.out||(T.length>1?T[T.length-1]:''),n:T.length}}).filter(g=>g.in||g.out)}
const atNorm=s=>String(s||'').replace(/\s+/g,' ').trim().toLowerCase();
function atMatch(r){const E=S.emps||[],id=String(r.id||'').replace(/^0+(?=\d)/,'');
  return(id&&(E.find(e=>String(e.fp||'').replace(/^0+(?=\d)/,'')===id)||E.find(e=>String(e.no||'').replace(/^0+(?=\d)/,'')===id)))||(r.name&&E.find(e=>atNorm(e.name)===atNorm(r.name)))||null}

/* ---------- comparing with the schedule ---------- */
const atMin=hm=>{const m=/^(\d{1,2}):(\d{2})/.exec(hm||'');return m?+m[1]*60+ +m[2]:null};
/* the people of a place: HR has the employees, a branch and operations the staff copied from HR */
function atPeople(b){if(S.role==='hr')return(S.emps||[]).filter(e=>e.status!=='left'&&(!b||e.branch===b)).map(e=>({id:e.id,name:e.name,branch:e.branch,sid:'emp_'+e.id}));
  return(S.staff||[]).filter(x=>x.fromHR&&x.active!==false&&(!b||x.branch===b)).map(x=>({id:x.emp||String(x.id).replace(/^emp_/,''),name:x.name,branch:x.branch,sid:x.id}))}
function atSched(p,day){const wk=weekStart(day),doc=(S.shifts||[]).find(x=>x.id===p.branch+'_'+wk);if(!doc)return null;const code=((doc.cells||{})[p.sid]||{})[fromKey(day).getDay()];
  if(!code)return null;if(code==='off')return{code};const tt=String(Object.assign({},SHIFT_TIMES,doc.times||{})[code]||'').split('-');return{code,from:tt[0],to:tt[1]}}
function atDay(p,day){const a=(S.att||[]).find(x=>x.emp===p.id&&x.date===day),sc=atSched(p,day);
  const exc=(S.excuses||[]).find(x=>x.status==='approved'&&x.date===day&&(x.emp===p.id||x.staffId===p.sid));
  const lv=(S.leaves||[]).some(l=>l.emp===p.id&&l.status==='approved'&&l.from<=day&&l.to>=day)||(S.leaveReqs||[]).some(r=>r.status==='approved'&&r.staffId===p.sid&&r.from<=day&&r.to>=day);
  const o={day,a,sc,exc,lv,late:0,early:0,st:''};
  if(lv&&!a){o.st='leave';return o}
  if(!a){o.st=sc&&sc.code!=='off'?(exc?'excused':day<dayKey(Date.now())?'absent':''):'off';return o}
  o.st='present';if(sc&&sc.from){const f=atMin(sc.from),tt=atMin(sc.to),i=atMin(a.in),u=atMin(a.out);
    if(i!=null&&f!=null){let d=i-f;if(d<-720)d+=1440;if(d>AT_GRACE)o.late=d}
    if(u!=null&&tt!=null&&a.out){let d=tt-u;if(d<-720)d+=1440;if(d>720)d-=1440;if(d>0)o.early=d}
    if((o.late||o.early)&&exc)o.st='excused'}
  return o}
function atCalc(mk,b){const n=daysInMonth(mk),today=dayKey(Date.now()),days=[];for(let i=1;i<=n;i++){const d=mk+'-'+p2(i);if(d<=today)days.push(d)}
  return atPeople(b).map(p=>{const D=days.map(d=>atDay(p,d)),c=s=>D.filter(x=>x.st===s).length;
    return{p,D,present:c('present'),absent:c('absent'),excused:c('excused'),leave:c('leave'),late:D.reduce((s0,x)=>s0+(x.st==='present'?x.late:0),0),early:D.reduce((s0,x)=>s0+(x.st==='present'?x.early:0),0),lateDays:D.filter(x=>x.st==='present'&&x.late).length}})}

/* ---------- views ---------- */
function attendView(){const mk=S.atMonth||monthKey(Date.now()),hr=S.role==='hr',b=S.role==='branch'?S.branch:(S.atBranch||''),R=atCalc(mk,b).sort((x,y)=>y.absent-x.absent||y.late-x.late);
  const open=S.atEmp&&R.find(x=>x.p.id===S.atEmp);
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_attend')}</h2><div class="row" style="gap:8px;flex-wrap:wrap">
    <input class="field" type="month" id="atMonth" value="${esc(mk)}" style="width:auto">
    ${S.role!=='branch'?`<select class="field" id="atBranch" style="width:auto"><option value="">${t('f_all')}</option>${(S.branches||[]).map(x=>`<option ${b===x?'selected':''}>${esc(x)}</option>`).join('')}</select>`:''}
    ${hr?`<label class="btn btn-sun" style="cursor:pointer">${esc(t('at_import'))}<input type="file" class="at-imp" accept=".xlsx,.xls,.csv" hidden></label>`:''}</div></div>
  <p class="hint">${esc(t(hr?'at_hint':'at_hintBr',{g:AT_GRACE}))}</p>
  ${hr&&S.atPrev?atPreview():''}
  <div class="stats">${kpi(t('at_absent'),R.reduce((s0,x)=>s0+x.absent,0),R.some(x=>x.absent)?'warn':'')}${kpi(t('at_lateMin'),R.reduce((s0,x)=>s0+x.late,0))}${kpi(t('at_present'),R.reduce((s0,x)=>s0+x.present,0))}</div>
  ${open?atEmpDays(open):''}
  <div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('lv_emp')}</th><th>${t('r_branch')}</th><th>${t('at_present')}</th><th>${t('at_absent')}</th><th>${t('at_lateDays')}</th><th>${t('at_lateMin')}</th><th>${t('at_earlyMin')}</th><th>${t('at_excused')}</th><th>${t('at_leave')}</th></tr></thead><tbody>
  ${R.map(x=>`<tr><td><button class="link" data-act="atEmp" data-id="${esc(x.p.id)}">${esc(x.p.name)}</button></td><td>${esc(x.p.branch||'')}</td><td class="n">${x.present}</td><td class="n ${x.absent?'mis':''}">${x.absent}</td><td class="n">${x.lateDays}</td><td class="n ${x.late?'mis':''}">${x.late}</td><td class="n">${x.early}</td><td class="n">${x.excused}</td><td class="n">${x.leave}</td></tr>`).join('')||`<tr><td colspan="9" class="hint">${esc(t('at_none'))}</td></tr>`}</tbody></table></div>`}
function atEmpDays(x){
  return`<div class="box" style="margin-bottom:10px"><div class="row" style="justify-content:space-between"><b>${esc(x.p.name)}</b><button class="btn btn-ghost rp-btn" data-act="atEmp" data-id="">✕</button></div>
  <div class="scroll"><table class="tbl"><thead><tr><th>${t('sl_day')}</th><th>${t('at_sched')}</th><th>${t('at_in')}</th><th>${t('at_out')}</th><th>${t('at_late')}</th><th>${t('at_early')}</th><th>${t('ai_st')}</th></tr></thead><tbody>
  ${x.D.filter(d=>d.st&&d.st!=='off'||d.a).map(d=>`<tr><td>${esc(dateLabel(d.day))}</td><td>${d.sc?esc(d.sc.code==='off'?t('at_offDay'):d.sc.from+'–'+d.sc.to):'—'}</td><td class="num">${esc(d.a?d.a.in||'':'')}</td><td class="num">${esc(d.a?d.a.out||'':'')}</td><td class="n ${d.late?'mis':''}">${d.late||''}</td><td class="n">${d.early||''}</td>
    <td><span class="pill ${d.st==='absent'?'li-expired':d.st==='present'&&!d.late&&!d.early?'ms-done':'ms-progress'}">${esc(t('at_s_'+(d.st||'off')))}</span>${d.exc?' <span class="hint">'+esc(t('at_hasExc'))+'</span>':''}</td></tr>`).join('')}</tbody></table></div></div>`}
function atPreview(){const P=S.atPrev,ok=P.rows.filter(r=>r.e),bad=P.rows.filter(r=>!r.e),ids=[...new Set(bad.map(r=>r.id||r.name))];
  const dates=P.rows.map(r=>r.date).sort();
  return`<div class="box" style="margin-bottom:10px"><b>${esc(t('at_prevT',{f:P.file}))}</b>
    <div class="hint">${esc(t('at_prevN',{n:ok.length,e:new Set(ok.map(r=>r.e.id)).size,a:dates[0]||'',b:dates[dates.length-1]||''}))}</div>
    ${ids.length?`<div class="hint mis">${esc(t('at_unmatched',{n:ids.length}))}: ${esc(ids.slice(0,15).join('، '))}${ids.length>15?' …':''}</div><div class="hint">${esc(t('at_fpHint'))}</div>`:''}
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn btn-ghost rp-btn" data-act="atCancel">${t('io_cancel')}</button><button class="btn btn-sun rp-btn" data-act="atSave" ${!ok.length||S.busy?'disabled':''}>${esc(t('at_save',{n:ok.length}))}</button></div></div>`}

/* ---------- actions ---------- */
Object.assign(A,{
  atEmp(el){S.atEmp=el.dataset.id||null;render()},
  atCancel(){S.atPrev=null;render()},
  atSave(){const P=S.atPrev;if(!P)return;const L=P.rows.filter(r=>r.e),tm=nowIso(),by=S.userName||roleL(S.realRole||S.role);
    guard(async()=>{for(const r of L)await X.put('att',r.e.id+'_'+r.date,{emp:r.e.id,empName:r.e.name,branch:r.e.branch||'',date:r.date,in:r.in||'',out:r.out||'',n:r.n||0,src:'fp',file:P.file,at:tm,by});S.atPrev=null},()=>t('at_saved',{n:L.length}))}
});
async function atImport(file){await ensureXlsx();const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});let rows=null;
  for(const n of wb.SheetNames){rows=atParse(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''}));if(rows&&rows.length)break}
  if(!rows||!rows.length){toast(t('at_noRows'));return}
  S.atPrev={file:file.name,rows:rows.map(r=>Object.assign(r,{e:atMatch(r)}))};const m=rows.map(r=>r.date).sort().pop();if(m)S.atMonth=m.slice(0,7);render()}
document.addEventListener('change',ev=>{const el=ev.target;if(!el)return;
  if(el.id==='atMonth'&&/^\d{4}-\d{2}$/.test(el.value)){S.atMonth=el.value;render();return}if(el.id==='atBranch'){S.atBranch=el.value;render();return}
  if(el.classList&&el.classList.contains('at-imp')&&el.files&&el.files[0]){const f=el.files[0];el.value='';atImport(f).catch(()=>toast(t('at_noRows')))}});

/* ---------- data ---------- */
const atSince=()=>{const d=new Date();d.setMonth(d.getMonth()-4);return dayKey(d).slice(0,8)+'01'};
function atLoadDemo(){const r=S.role,L=MEM('att');S.att=r==='hr'||r==='manager'?L:r==='branch'?L.filter(x=>x.branch===S.branch):[];if(r==='hr')S.shifts=MEM('shifts')}
function atStart(u,onErr){const r=S.role;if(!['hr','manager','branch'].includes(r))return;
  let q=db.collection('att');if(r==='branch')q=q.where('branch','==',S.branch);q=q.where('date','>=',atSince());
  u.push(q.onSnapshot(s=>{S.att=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  if(r==='hr')u.push(db.collection('shifts').onSnapshot(s=>{S.shifts=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr))}

EXT.tabs.push({k:'attend',l:'tab_attend',roles:['hr','manager','branch'],view:attendView});

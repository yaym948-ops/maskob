/* Maskob — the inspector's report and swiping the side menu.
   - Inspector report (تقرير المفتش): from the branch logs page, the branch opens a clean page of its temperature
     readings and cleaning rounds for a period (last 7 or 30 days, this month or last month; 30 days by default) to show
     a municipal inspector: one table per device (day × reading times, outside the allowed range in red, missed times
     marked) and one per cleaning area (day × rounds with the time each was done), and how many checks were done on
     time. The logs of the period are read once when the page opens (the branch screen keeps only the last 7 days live).
     Print / Save as PDF uses the company letterhead.
   - Side menu on the phone: it follows the finger and closes when dragged towards its edge; dragging in from the
     screen edge on its side opens it. */

Object.assign(T,{
  br_btn:['عرض التقرير للمفتش','Report for the inspector','পরিদর্শকের জন্য রিপোর্ট','انسپکٹر کے لیے رپورٹ'],
  br_title:['سجل درجات الحرارة والنظافة','Temperature and cleaning log','তাপমাত্রা ও পরিচ্ছন্নতার লগ','درجہ حرارت اور صفائی کا ریکارڈ'],
  br_d7:['آخر 7 أيام','Last 7 days','শেষ ৭ দিন','آخری 7 دن'],br_d30:['آخر 30 يوماً','Last 30 days','শেষ ৩০ দিন','آخری 30 دن'],
  br_mThis:['هذا الشهر','This month','এই মাস','اس مہینے'],br_mLast:['الشهر الماضي','Last month','গত মাস','پچھلے مہینے'],
  br_loading:['يحمّل السجلات…','Loading the logs…','লগ লোড হচ্ছে…','ریکارڈ لوڈ ہو رہا ہے…'],
  br_fail:['تعذّر تحميل السجلات. تحقق من الاتصال.','Could not load the logs. Check the connection.','লগ লোড করা যায়নি। সংযোগ দেখুন।','ریکارڈ لوڈ نہیں ہو سکا۔ کنکشن چیک کریں۔'],
  br_branch:['الفرع','Branch','শাখা','برانچ'],br_period:['الفترة','Period','সময়কাল','مدت'],
  br_temp:['درجات الحرارة','Temperatures','তাপমাত্রা','درجہ حرارت'],br_clean:['النظافة','Cleaning','পরিচ্ছন্নতা','صفائی'],
  br_range:['المسموح: {a}° إلى {b}°','Allowed: {a}° to {b}°','অনুমোদিত: {a}° থেকে {b}°','اجازت: {a}° سے {b}°'],
  br_day:['اليوم','Day','দিন','دن'],br_onTime:['فحوصات مسجلة','Checks recorded','নথিভুক্ত পরীক্ষা','درج شدہ جانچ'],
  br_out:['قراءات خارج المسموح','Readings out of range','সীমার বাইরে রিডিং','حد سے باہر ریڈنگ'],br_missed:['لم تُسجَّل','Not recorded','নথিভুক্ত হয়নি','درج نہیں'],
  br_print:['طباعة / حفظ PDF','Print / Save PDF','প্রিন্ট / PDF সংরক্ষণ','پرنٹ / PDF محفوظ کریں'],
  br_foot:['سجل إلكتروني يُعبَّأ يومياً من نظام الفرع في أوقاته المحددة.','An electronic log filled daily from the branch system at its set times.','নির্ধারিত সময়ে শাখার সিস্টেম থেকে প্রতিদিন পূরণ করা ইলেকট্রনিক লগ।','برانچ کے نظام سے مقررہ اوقات پر روزانہ بھرا جانے والا الیکٹرانک ریکارڈ۔'],
  br_none:['لا توجد سجلات في هذه الفترة.','No logs in this period.','এই সময়ে কোনো লগ নেই।','اس مدت میں کوئی ریکارڈ نہیں۔']
});

/* ---------- the report ---------- */
function brRange(k){const today=dayKey(Date.now()),mk=monthKey(Date.now());
  if(k==='d7')return[addDays(today,-6),today];
  if(k==='mThis')return[mk+'-01',today];
  if(k==='mLast'){const d=fromKey(mk+'-01');d.setDate(0);const e=dayKey(d);return[e.slice(0,7)+'-01',e]}
  return[addDays(today,-29),today]}
async function brLoad(){const R=S.brRep;if(!R)return;const[from,to]=brRange(R.k),key=R.k+from+to;R.from=from;R.to=to;R.key=key;R.err=false;
  if(!S.fb){R.rows=(S.blogs||[]).filter(x=>x.branch===S.branch&&x.day>=from&&x.day<=to);R.loaded=key;render();return}
  R.rows=null;render();
  try{const s=await db.collection('blogs').where('branch','==',S.branch).where('day','>=',from).where('day','<=',to).get();
    if(S.brRep&&S.brRep.key===key){S.brRep.rows=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));S.brRep.loaded=key}}
  catch(e){if(S.brRep)S.brRep.err=true}render()}
const brHM=x=>{try{const d=new Date(x.at);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}catch(e){return''}};
/* the report's content: the same tables on screen and in print */
function brBody(R,print){const C=blCfg(),L=R.rows||[],today=dayKey(Date.now()),days=[];for(let d=R.from;d<=R.to;d=addDays(d,1))days.push(d);
  const nowHM=blNowHM(),past=(d,s)=>d<today||s<=nowHM;
  const dl=d=>print?dmy(d):dateLabel(d);
  const red=print?'style="color:#b42318;font-weight:700"':'class="kpi-v bad"',grn=print?'':'class="kpi-v ok"',mis=print?'style="color:#8a9ab0"':'class="hint"';
  let due=0,done=0,out=0;
  const temps=C.devices.map(dv=>{const rows=days.map(d=>`<tr><td>${esc(dl(d))}</td>${C.times.map(s=>{const x=L.find(y=>y.kind==='temp'&&y.device===dv.id&&y.day===d&&y.slot===s);
      if(past(d,s))due++;if(x){done++;const ok=blOk(dv,x.value);if(ok===false)out++;return`<td ${ok===false?red:grn}>${esc(x.value)}°</td>`}
      return`<td ${mis}>${past(d,s)?'✗':''}</td>`}).join('')}</tr>`).join('');
    return`<h3 style="margin:14px 0 4px">${esc(dv.name)} <span style="font-weight:400;font-size:12px">— <span dir="ltr">${esc(t('br_range',{a:dv.min,b:dv.max}))}</span></span></h3>
      <div class="${print?'':'scroll'}"><table class="${print?'':'tbl fn-tbl'}"><thead><tr><th>${t('br_day')}</th>${C.times.map(s=>`<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`}).join('');
  const cleans=C.areas.map(a=>{const T0=a.times||[];if(!T0.length)return'';const rows=days.map(d=>`<tr><td>${esc(dl(d))}</td>${T0.map(s=>{const x=L.find(y=>y.kind==='clean'&&y.area===a.id&&y.day===d&&y.slot===s);
      if(past(d,s))due++;if(x){done++;return`<td ${grn}>✓ ${esc(brHM(x))}</td>`}return`<td ${mis}>${past(d,s)?'✗':''}</td>`}).join('')}</tr>`).join('');
    return`<h3 style="margin:14px 0 4px">${esc(a.name)}</h3><div class="${print?'':'scroll'}"><table class="${print?'':'tbl fn-tbl'}"><thead><tr><th>${t('br_day')}</th>${T0.map(s=>`<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`}).join('');
  const pct=due?Math.round(Math.min(done,due)/due*100):0;
  const sum=print?`<table class="info"><tr><td>${t('br_branch')}</td><td>${esc(S.branch)}</td></tr><tr><td>${t('br_period')}</td><td>${dmy(R.from)} — ${dmy(R.to)}</td></tr>
      <tr><td>${t('br_onTime')}</td><td dir="ltr" style="text-align:right">${Math.min(done,due)} / ${due} · ${pct}%</td></tr><tr><td>${t('br_out')}</td><td>${out}</td></tr></table>`
    :`<div class="stats">${kpi(t('br_onTime'),'<span dir="ltr">'+Math.min(done,due)+' / '+due+' · '+pct+'%</span>',pct<90?'warn':'')}${kpi(t('br_out'),String(out),out?'warn':'')}</div>`;
  return sum+`<h2 style="margin:16px 0 0;font-size:${print?'16px':'20px'}">${t('br_temp')}</h2>${temps}<h2 style="margin:18px 0 0;font-size:${print?'16px':'20px'}">${t('br_clean')}</h2>${cleans}
    <p style="margin-top:12px;font-size:12px;color:#5b6b80">✗ = ${esc(t('br_missed'))} · ${esc(t('br_foot'))}</p>`}
function brSheet(){const R=S.brRep;if(!R)return'';if(R.loaded!==R.key&&R.rows==null&&!R.err&&!R._busy){R._busy=true;setTimeout(()=>{R._busy=false;brLoad()},0)}
  const co=coInfo(),chips=`<div class="filters" style="margin-bottom:10px">${[['d7','br_d7'],['d30','br_d30'],['mThis','br_mThis'],['mLast','br_mLast']].map(([k,l])=>`<button class="chip" aria-pressed="${R.k===k}" data-act="brK" data-k="${k}">${esc(t(l))}</button>`).join('')}</div>`;
  const head=`<div class="row" style="gap:12px;align-items:center;margin-bottom:8px">${co.logo?`<img src="${esc(co.logo)}" alt="" style="height:44px;width:auto">`:''}<div><b>${esc(co.name)}</b><div class="hint">${esc(t('br_branch'))}: ${esc(S.branch)}${R.from?' · '+esc(dateLabel(R.from))+' ← '+esc(dateLabel(R.to)):''}</div></div></div>`;
  const body=R.err?`<div class="eos-warn">${esc(t('br_fail'))}</div>`:R.rows==null?`<p class="hint">${esc(t('br_loading'))}</p>`:brBody(R,false);
  return hrSheetWrap(t('br_title'),chips+head+body,`<span class="spacer"></span><button class="btn btn-sun" data-act="brPrint" ${R.rows==null?'disabled':''}>${t('br_print')}</button>`)}
Object.assign(A,{
  brOpen(){S.brRep={k:'d30',rows:null};brLoad()},
  brK(el){if(!S.brRep)return;S.brRep.k=el.dataset.k;brLoad()},
  brPrint(){const R=S.brRep;if(!R||R.rows==null)return;
    printDoc('سجل درجات الحرارة والنظافة','Temperature and cleaning log',esc(S.branch)+' &nbsp;·&nbsp; '+dmy(R.from)+' — '+dmy(R.to),brBody(R,true),[['مدير الفرع / Branch manager','']])}
});
EXT.sheets.push(()=>S.brRep?brSheet():'');
EXT.close.push(()=>{S.brRep=null});
/* the button on the branch logs page (temperatures and cleaning tabs) */
if(typeof blogsView==='function'){const _v=blogsView;blogsView=function(){const h=_v();if(S.role!=='branch'||(S.blTab||'temp')==='cancel')return h;
  return h.replace(/(<h2>[^<]*<\/h2>)/,`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px">$1<button class="btn btn-navy rp-btn" data-act="brOpen">${esc(t('br_btn'))}</button></div>`)};
  const tb=EXT.tabs.find(x=>x.k==='blogs');if(tb)tb.view=blogsView}

/* ---------- the side menu follows the finger on the phone ---------- */
{let sw=null;const EDGE=24,MIN=60;
  const nav=()=>document.getElementById('tabs'),phone=()=>window.innerWidth<900,rtl=()=>document.documentElement.dir!=='ltr';
  const shut=()=>!(document.getElementById('app')||{classList:{contains:()=>false}}).classList.contains('menu-open');
  document.addEventListener('touchstart',ev=>{if(!phone()||ev.touches.length!==1)return;const n=nav();if(!n||n.hidden)return;const x=ev.touches[0].clientX,y=ev.touches[0].clientY,W=window.innerWidth;
    if(shut()){if(!S.role||(rtl()?x<W-EDGE:x>EDGE))return;sw={open:true,x0:x,y0:y,dx:0,go:false,w:n.offsetWidth||300}}
    else{const inside=ev.target.closest&&ev.target.closest('#tabs,#snVeil');if(!inside)return;sw={open:false,x0:x,y0:y,dx:0,go:false,w:n.offsetWidth||300}}},{passive:true});
  document.addEventListener('touchmove',ev=>{if(!sw)return;const x=ev.touches[0].clientX,y=ev.touches[0].clientY,dx=x-sw.x0,dy=y-sw.y0;
    if(!sw.go){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;if(Math.abs(dy)>Math.abs(dx)){sw=null;return}sw.go=true;nav().style.transition='none';if(sw.open){nav().style.transform=`translateX(${rtl()?'':'-'}105%)`;document.getElementById('app').classList.add('menu-dragging')}}
    /* towards the menu's own edge closes it: right in Arabic, left in English */
    const out=rtl()?dx:-dx;sw.dx=out;
    const off=sw.open?Math.max(0,sw.w+16-Math.max(0,-out)):Math.max(0,out);
    nav().style.transform=`translateX(${rtl()?off:-off}px)`},{passive:true});
  document.addEventListener('touchend',()=>{if(!sw)return;const s=sw;sw=null;const n=nav();if(!n||!s.go)return;n.style.transition='';n.style.transform='';document.getElementById('app').classList.remove('menu-dragging');
    if(s.open&&-s.dx>=MIN){S.menuOpen=true;render()}else if(!s.open&&s.dx>=MIN){S.menuOpen=false;render()}},{passive:true});
  document.addEventListener('touchcancel',()=>{if(!sw)return;const n=nav();sw=null;if(n){n.style.transition='';n.style.transform=''}document.getElementById('app').classList.remove('menu-dragging')},{passive:true})}

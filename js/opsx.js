/* Maskob — ideas board batch 6: operations and the guide.
   - Operations schedule (جدولة العمليات): meetings, visits, trainings and tasks on dates, each with its agenda, the meeting
     minutes and decisions (owner, due date, done), and photos of the signed minutes. A branch sees what concerns it.
       meet/{id}: {title, kind:'meeting'|'visit'|'training'|'task', date, time, branch, people, agenda, minutes,
                   decisions:[{text, owner, due, done}], status:'planned'|'done', photos, by, at, updatedAt}
   - The ideal branch (الفرع المثالي): each month, branches are ranked on performance (sales against target), waste (at
     cost, against net sales) and task compliance (the daily checklist), less the warnings and deductions of visits.
   - Employee files (ملفات الموظفين): which documents each employee has on file and which expire soon (HR).
   - Operating guide (الدليل التشغيلي): every product's ingredients and preparation method and the made items' recipes,
     food safety rules after the municipal requirements, and internal policies; operations writes methods and food
     safety, HR the policies. The system guide stays in «دليل الاستخدام».
       config/opsGuide: {methods:{'p:id'|'r:id': text}, food:[{t,b}], policy:[{t,b}], updatedAt} */
const MT_KINDS=['meeting','visit','training','task'];
function mtList(){const L=S.meets||[];return S.role==='branch'?L.filter(m=>!m.branch||m.branch===S.branch):L}
function opsCalView(){const today=dayKey(Date.now()),mgr=S.role==='manager',past=S.mtF==='done';
  const L=mtList().filter(m=>past?m.status==='done'||m.date<today:m.status!=='done'&&m.date>=today).sort((a,c)=>past?String(c.date).localeCompare(String(a.date)):String(a.date+a.time).localeCompare(String(c.date+c.time)));
  const late=mtList().filter(m=>m.status!=='done'&&m.date<today).length,open=mtList().flatMap(m=>(m.decisions||[]).filter(d=>!d.done)).length;
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_opsCal')}</h2>${mgr?`<button class="btn btn-sun" data-act="mtNew">+ ${t('mt_new')}</button>`:''}</div>
  <p class="hint">${esc(t('mt_hint'))}</p>
  <div class="stats">${kpi(t('mt_next'),mtList().filter(m=>m.status!=='done'&&m.date>=today).length)}${kpi(t('mt_noMin'),late,late?'warn':'')}${kpi(t('mt_openDec'),open)}</div>
  <div class="filters"><button class="chip" aria-pressed="${!past}" data-act="mtF" data-k="">${t('mt_upcoming')}</button><button class="chip" aria-pressed="${past}" data-act="mtF" data-k="done">${t('mt_past')}</button></div>
  <div class="list">${L.slice(0,100).map(m=>`<button class="oc" data-act="mtOpen" data-id="${esc(m.id)}"><span style="flex:1;min-width:0"><span class="t">${esc(m.title)} <span class="tag">${esc(t('mt_k_'+m.kind))}</span>${m.branch?` <span class="tag">${esc(m.branch)}</span>`:''}</span>
    <span class="s">${esc(dateLabel(m.date))}${m.time?' · '+esc(m.time):''}${m.people?' · '+esc(m.people):''}${(m.decisions||[]).length?' · '+esc(t('mt_decN',{n:(m.decisions||[]).filter(d=>!d.done).length,a:(m.decisions||[]).length})):''}</span></span>
    <span class="side"><span class="pill ${m.status==='done'?'ms-done':m.date<today?'li-expired':'ms-progress'}">${esc(m.status==='done'?t('mt_s_done'):m.date<today?t('mt_s_late'):t('mt_s_planned'))}</span></span></button>`).join('')||`<div class="empty">${esc(t('mt_none'))}</div>`}</div>`}
function mtSheet(){const isNew=S.mtOpen==='new',m=isNew?null:(S.meets||[]).find(x=>x.id===S.mtOpen);if(!isNew&&!m)return'';const mgr=S.role==='manager',d=S.mtDraft||{};
  if(!mgr){const body=`<div class="box"><b>${esc(m.title)}</b> · ${esc(t('mt_k_'+m.kind))}<div class="hint">${esc(dateLabel(m.date))} ${esc(m.time||'')}${m.people?' · '+esc(m.people):''}</div>${m.agenda?`<p style="white-space:pre-wrap">${esc(m.agenda)}</p>`:''}</div>
      ${m.minutes?`<h4 class="hr-sub">${t('mt_minutes')}</h4><p style="white-space:pre-wrap">${esc(m.minutes)}</p>`:''}
      ${(m.decisions||[]).length?`<h4 class="hr-sub">${t('mt_dec')}</h4>${m.decisions.map(x=>`<div class="hint">${x.done?'✓':'☐'} ${esc(x.text)}${x.owner?' — '+esc(x.owner):''}${x.due?' · '+esc(dateLabel(x.due)):''}</div>`).join('')}`:''}
      ${typeof phBlock==='function'&&m.photos?phBlock('meet',m.id,{readOnly:true,title:'mt_photos'}):''}`;
    return hrSheetWrap(t('tab_opsCal'),body,'')}
  const body=`<div class="sl-grid hr-grid">${hrIn('title',t('mt_title'))}${hrSel('kind',t('mt_kind'),MT_KINDS.map(k=>[k,t('mt_k_'+k)]))}${hrIn('date',t('sl_day'),'date')}${hrIn('time',t('mt_time'),'time')}
      ${hrSel('branch',t('r_branch'),[['',t('mt_allBr')],...(S.branches||[]).map(b=>[b,b])])}${hrIn('people',t('mt_people'))}</div>
    <label style="display:block;margin-top:8px"><span class="hint">${t('mt_agenda')}</span><textarea class="field" id="hr-agenda" rows="3" dir="auto" data-in="hrF" data-f="agenda">${esc(d.agenda||'')}</textarea></label>
    <label style="display:block;margin-top:8px"><span class="hint">${t('mt_minutes')}</span><textarea class="field" id="hr-minutes" rows="5" dir="auto" data-in="hrF" data-f="minutes">${esc(d.minutes||'')}</textarea></label>
    <h4 class="hr-sub">${t('mt_dec')}</h4>
    ${(d.decisions||[]).map((x,i)=>`<div class="row" style="gap:6px;margin-bottom:6px;flex-wrap:wrap"><input type="checkbox" id="mtd-d-${i}" data-in="mtDec" data-i="${i}" data-f="done" ${x.done?'checked':''} style="width:20px;height:20px" aria-label="${esc(t('mt_s_done'))}">
      <input class="field" id="mtd-t-${i}" data-in="mtDec" data-i="${i}" data-f="text" dir="auto" value="${esc(x.text||'')}" placeholder="${esc(t('mt_decText'))}" style="flex:3;min-width:160px">
      <input class="field" id="mtd-o-${i}" data-in="mtDec" data-i="${i}" data-f="owner" dir="auto" value="${esc(x.owner||'')}" placeholder="${esc(t('mt_owner'))}" style="flex:1;min-width:100px">
      <input class="field" type="date" id="mtd-u-${i}" data-in="mtDec" data-i="${i}" data-f="due" value="${esc(x.due||'')}" style="width:auto"><button class="x" data-act="mtDecDel" data-i="${i}" aria-label="${esc(t('del'))}">×</button></div>`).join('')}
    <button class="btn btn-ghost rp-btn" data-act="mtDecAdd">+ ${t('mt_decAdd')}</button>
    ${typeof phBlock==='function'?phBlock('meet',isNew?null:m.id,{title:'mt_photos'}):''}`;
  return hrSheetWrap(isNew?t('mt_new'):m.title,body,`${isNew?'':`<button class="btn btn-bad" data-act="mtDel">${S.confirm==='mtDel'?t('gl_sure'):t('del')}</button>`}<span class="spacer"></span>${isNew?'':`<button class="btn btn-navy" data-act="mtSave" data-k="done">${t('mt_close')}</button>`}<button class="btn btn-sun" data-act="mtSave" ${S.busy?'disabled':''}>${t('waSave')}</button>`)}

/* ---------- the ideal branch ---------- */
function bestCalc(mk){const cfg=finCfg(),cost=id=>typeof unitCostOf==='function'?unitCostOf(id):typeof itemCost==='function'?itemCost(id):0;
  const R=(S.branches||[]).map(b=>{const sales=(S.sales||[]).filter(r=>r.branch===b&&String(r.date).startsWith(mk)).reduce((s0,r)=>s0+(+r.sales||0),0),net=cfg.salesVat?sales/(1+VAT_RATE/100):sales;
    const tg=+((((S.targets||{})[b]||{}).m||{})[mk]||{}).sales||0,perf=tg>0?sales/tg*100:null;
    const waste=(S.bmoves||[]).filter(x=>x.branch===b&&x.kind==='waste'&&String(x.at).startsWith(mk)).reduce((s0,x)=>s0+Math.abs(+x.qty||0)*cost(x.item),0),wp=net>0?waste/net*100:null;
    const ck=(S.ckMonth||S.checks||[]).filter(c=>c.branch===b&&String(c.date).startsWith(mk)),comp=ck.length?ck.reduce((s0,c)=>s0+Math.min(1,(+c.done||0)/Math.max(1,+c.total||1)),0)/ck.length*100:null;
    const pen=(S.visits||[]).filter(v=>v.branch===b&&v.status==='closed'&&String(v.date).startsWith(mk)&&['warning','deduction'].includes(v.action)).length;
    const sP=perf==null?null:Math.min(40,perf/100*40*(perf>100?1:1)),sW=wp==null?null:Math.max(0,30-wp*6),sC=comp==null?null:comp*0.3;
    const parts=[[sP,40],[sW,30],[sC,30]].filter(x=>x[0]!=null),got=parts.reduce((s0,x)=>s0+x[0],0),max=parts.reduce((s0,x)=>s0+x[1],0);
    const score=max?Math.max(0,Math.round(got/max*100-pen*5)):null;return{b,sales:r2p(sales),perf:perf==null?null:Math.round(perf),wp:wp==null?null:Math.round(wp*10)/10,waste:r2p(waste),comp:comp==null?null:Math.round(comp),pen,score}});
  return R.sort((a,c)=>(c.score??-1)-(a.score??-1))}
function bestView(){const mk=S.bsMonth||monthKey(Date.now()),R=bestCalc(mk),top=R.find(x=>x.score!=null);const v=(x,suf)=>x==null?'—':x+(suf||'');
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_bestBr')}</h2><input class="field" type="month" id="bsMonth" value="${esc(mk)}" style="width:auto"></div>
  <p class="hint">${esc(t('bs_hint'))}</p>
  ${top?`<div class="box" style="margin-bottom:10px;text-align:center"><div class="hint">${esc(t('bs_top'))}</div><div style="font-size:1.6em;font-weight:700">🏆 ${esc(top.b)}</div><div class="hint">${esc(t('bs_score'))}: <b class="num">${top.score}</b> / 100</div></div>`:''}
  <div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>#</th><th>${t('r_branch')}</th><th>${t('bs_score')}</th><th>${t('bs_perf')}</th><th>${t('bs_waste')}</th><th>${t('bs_comp')}</th><th>${t('bs_pen')}</th><th>${t('rp_sales')}</th></tr></thead><tbody>
  ${R.map((x,i)=>`<tr><td class="n">${x.score==null?'':i+1}</td><td><b>${esc(x.b)}</b></td><td class="n"><b>${v(x.score)}</b></td><td class="n">${v(x.perf,'%')}</td><td class="n ${x.wp>3?'mis':''}">${v(x.wp,'%')}</td><td class="n ${x.comp!=null&&x.comp<80?'mis':''}">${v(x.comp,'%')}</td><td class="n ${x.pen?'mis':''}">${x.pen||''}</td><td class="n">${sar2(x.sales)}</td></tr>`).join('')}</tbody></table></div>`}

/* ---------- employee files ---------- */
const EFK=['iqama','passport','contract','health','cert'];
function empFilesView(){const E=(S.emps||[]).filter(e=>e.status!=='left').sort((a,b)=>String(a.name).localeCompare(String(b.name),'ar')),I=S.efIdx||{},today=dayKey(Date.now()),soon=addDays(today,30);
  const ex=v=>!isDay(v)?'<span class="hint">—</span>':`<span class="pill ${v<today?'li-expired':v<=soon?'ms-progress':'ms-done'}">${esc(dateLabel(v))}</span>`;
  const miss=E.filter(e=>I[e.id]&&EFK.slice(0,4).some(k=>!I[e.id].includes(k))).length;
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_empFiles')}</h2><button class="btn btn-sun" data-act="efScan" ${S.efScanning?'disabled':''}>${esc(t(S.efScanning?'ef_loading':'efx_scan'))}</button></div>
  <p class="hint">${esc(t('efx_hint'))}</p>
  <div class="stats">${kpi(t('efx_emps'),E.length)}${kpi(t('efx_missing'),S.efIdx?miss:'—',miss?'warn':'')}${kpi(t('efx_expSoon'),E.filter(e=>[e.idExp,e.healthExp,e.contractEnd].some(v=>isDay(v)&&v<=soon)).length)}</div>
  <div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('lv_emp')}</th><th>${t('hr_branch')}</th>${EFK.map(k=>`<th>${esc(t('ek_'+k))}</th>`).join('')}<th>${t('hr_idExp')}</th><th>${t('hr_health')}</th><th>${t('hr_contract')}</th></tr></thead><tbody>
  ${E.map(e=>{const f=I[e.id];return`<tr><td><button class="link" data-act="hrOpen" data-id="${esc(e.id)}">${esc(e.name)}</button></td><td>${esc(placeL(e.branch))}</td>${EFK.map(k=>`<td style="text-align:center">${f?(f.includes(k)?'✓':'<span class="mis">✗</span>'):'·'}</td>`).join('')}<td>${ex(e.idExp)}</td><td>${ex(e.healthExp)}</td><td>${ex(e.contractEnd)}</td></tr>`}).join('')||`<tr><td colspan="10" class="hint">${esc(t('at_none'))}</td></tr>`}</tbody></table></div>`}

/* ---------- operating guide ---------- */
const OG_FOOD=[
 ['النظافة الشخصية','شهادة صحية سارية لكل عامل، غسل اليدين 20 ثانية قبل العمل وبعد كل استراحة أو لمس نقود أو نفايات، زي نظيف وغطاء شعر، أظافر قصيرة بلا طلاء ولا مجوهرات، ويُمنع العمل لمن به إسهال أو حرارة أو جروح مكشوفة.','Valid health certificate for every worker; wash hands 20 seconds before work and after breaks, cash or waste; clean uniform and hair cover; short unpainted nails, no jewellery; no work with diarrhoea, fever or open wounds.'],
 ['درجات الحرارة','الثلاجات من 1 إلى 5°م، والمجمدات −18°م أو أقل، والحفظ الساخن 63°م أو أكثر، والطهي حتى 75°م في المركز. تُسجل الحرارة في سجلات الفرع حسب الجدول.','Fridges 1–5°C, freezers −18°C or colder, hot holding 63°C or more, cook to 75°C at the core. Record temperatures in the branch logs on schedule.'],
 ['التخزين والصلاحية','الوارد أولاً يُصرف أولاً، ملصق بتاريخ الفتح والانتهاء على كل عبوة مفتوحة، فصل النيء عن الجاهز، التخزين على ارتفاع 15 سم عن الأرض، وإتلاف المنتهي وتسجيله هدراً.','First in, first out; a label with opening and expiry date on every opened pack; raw apart from ready food; store 15 cm off the floor; discard expired goods and record them as waste.'],
 ['منع التلوث','ألواح وأدوات بألوان مختلفة لكل نوع، تعقيم الأسطح بعد كل استخدام، عدم إعادة استخدام الزيت المحروق، وتغطية الطعام دائماً.','Colour-coded boards and tools per food type, sanitise surfaces after each use, do not reuse burnt oil, keep food covered.'],
 ['النظافة والمكافحة','جدول تنظيف يومي وأسبوعي يشمل دورات المياه، عقد مكافحة حشرات ساري مع زيارات موثقة، حاويات نفايات مغطاة تُفرغ يومياً، ومغاسل أيدي مجهزة بالصابون والمناديل.','Daily and weekly cleaning plan including restrooms, a valid pest-control contract with recorded visits, covered bins emptied daily, hand sinks with soap and towels.'],
 ['المسببات للحساسية والمياه','معرفة مكونات كل منتج (الحليب، المكسرات، الغلوتين…) وإبلاغ العميل عند السؤال، واستخدام مياه صالحة للشرب وتغيير فلاتر الماء في موعدها.','Know each product’s allergens (milk, nuts, gluten…) and tell customers when asked; use drinking water and change water filters on time.']];
const OG_POLICY=[
 ['الدوام والحضور','الحضور قبل الوردية بـ10 دقائق، والبصمة دخولاً وخروجاً، والتأخير والغياب بعذر يُرفع عبر صفحة الأعذار، وغيره يُخصم حسب اللائحة.','Arrive 10 minutes before the shift, fingerprint in and out; lateness and absence with an excuse go through the excuses page, otherwise deducted per the rules.'],
 ['النقد والكاشير','عدّ الصندوق في بداية ونهاية الوردية، لا خصومات إلا بالصلاحية، تسليم النقد يومياً عبر العهدة، وأي عجز يُسجل ويُحقق فيه.','Count the till at the start and end of each shift; no discounts without authority; hand over cash daily through custody; any shortage is recorded and investigated.'],
 ['الإجازات','تُطلب الإجازة قبل أسبوعين على الأقل عبر النظام، والإجازة المرضية بتقرير طبي.','Request leave at least two weeks ahead in the system; sick leave needs a medical report.'],
 ['المظهر والسلوك','الالتزام بالزي، والتعامل اللبق مع العملاء، ومنع استخدام الجوال أثناء الخدمة.','Wear the uniform, be courteous to customers, no phone use during service.']];
const ogCfg=()=>S.opsGuide||{};
const ogList=k=>{const c=ogCfg()[k];return Array.isArray(c)&&c.length?c:(k==='food'?OG_FOOD:OG_POLICY).map(([a,ar,en])=>({t:a,b:LANG==='ar'?ar:en}))};
const ogCanEdit=k=>k==='policy'?['hr','manager','admin'].includes(S.role):S.role==='manager'||S.role==='admin';
function opsGuideView(){const tab=S.ogTab||'recipes';
  const head=`<h2>${t('tab_opsGuide')}</h2><div class="filters">${['recipes','food','policy'].map(k=>`<button class="chip" aria-pressed="${tab===k}" data-act="ogTab" data-k="${k}">${esc(t('og_t_'+k))}</button>`).join('')}<button class="chip" data-act="tab" data-k="guide">${esc(t('og_t_sys'))}</button></div>`;
  if(tab!=='recipes'){const L=ogList(tab),ed=ogCanEdit(tab);
    return head+`<p class="hint">${esc(t('og_h_'+tab))}</p>${ed?`<div class="row" style="justify-content:flex-end;margin-bottom:8px"><button class="btn btn-navy rp-btn" data-act="ogSec" data-k="${tab}" data-i="new">+ ${t('og_secAdd')}</button></div>`:''}
    ${L.map((x,i)=>`<div class="box" style="margin-bottom:8px"><div class="row" style="justify-content:space-between;gap:8px"><b>${i+1}. ${esc(x.t)}</b>${ed?`<button class="btn btn-ghost rp-btn" data-act="ogSec" data-k="${tab}" data-i="${i}">${t('edit')}</button>`:''}</div><p style="white-space:pre-wrap;margin:6px 0 0">${esc(x.b)}</p></div>`).join('')}`}
  const q=String(S.ogQ||'').trim().toLowerCase(),M=ogCfg().methods||{},ed=ogCanEdit('recipes');
  const P=(S.products||[]).filter(p=>!q||String(p.name).toLowerCase().includes(q)),Rc=(S.recipes||[]).filter(r=>!q||String(r.name).toLowerCase().includes(q));
  const ing=lines=>(lines||[]).map(l=>`${esc(typeof invItem==='function'?invItem(l.item).name:l.item)} <span class="num">${esc(invFmt(l.qty))}</span> ${esc(typeof invRUnit==='function'?invRUnit(l.item):'')}`).join(' · ');
  const card=(key,name,lines,extra)=>`<div class="box" style="margin-bottom:8px"><div class="row" style="justify-content:space-between;gap:8px"><b>${esc(name)}</b>${ed?`<button class="btn btn-ghost rp-btn" data-act="ogMethod" data-k="${esc(key)}">${t(M[key]?'edit':'og_addMethod')}</button>`:''}</div>
    ${extra||''}${(lines||[]).length?`<div class="hint" style="margin-top:4px">${t('og_ing')}: ${ing(lines)}</div>`:''}${M[key]?`<div style="margin-top:6px"><span class="hint">${t('og_method')}</span><p style="white-space:pre-wrap;margin:2px 0 0">${esc(M[key])}</p></div>`:''}</div>`;
  const groups=typeof menuGroups==='function'?menuGroups(P):[['',P]];
  return head+`<p class="hint">${esc(t('og_h_recipes'))}</p><input class="field" id="ogQ" data-in="ogQ" placeholder="${esc(t('og_search'))}" value="${esc(S.ogQ||'')}" style="margin-bottom:10px">
  ${groups.map(([c,L])=>`<div class="rp-sec"><h3>${esc(c||t('rp_noCat'))}</h3>${L.map(p=>card('p:'+p.id,p.name,p.lines)).join('')}</div>`).join('')}
  ${Rc.length?`<div class="rp-sec"><h3>${t('og_made')}</h3>${Rc.map(r=>card('r:'+r.id,r.name,r.lines,`<div class="hint">${esc(t('og_yield'))}: ${esc(invFmt(r.yield))} ${esc(typeof invItem==='function'?invItem(r.out).unit:'')}</div>`)).join('')}</div>`:''}
  ${!P.length&&!Rc.length?`<div class="empty">${esc(t('og_none'))}</div>`:''}`}
function ogSheet(){const o=S.ogEdit;if(!o)return'';const d=S.hrDraft||{};
  if(o.k==='method'){const name=o.key.startsWith('p:')?((S.products||[]).find(p=>'p:'+p.id===o.key)||{}).name:((S.recipes||[]).find(r=>'r:'+r.id===o.key)||{}).name;
    return hrSheetWrap(t('og_method')+' — '+(name||''),`<p class="hint">${esc(t('og_methodHint'))}</p><textarea class="field" id="hr-b" rows="10" dir="auto" data-in="hrF" data-f="b">${esc(d.b||'')}</textarea>`,`<span class="spacer"></span><button class="btn btn-sun" data-act="ogSave" ${S.busy?'disabled':''}>${t('waSave')}</button>`)}
  return hrSheetWrap(t('og_t_'+o.k),`${hrIn('t',t('og_secTitle'))}<label style="display:block;margin-top:8px"><span class="hint">${t('og_secBody')}</span><textarea class="field" id="hr-b" rows="8" dir="auto" data-in="hrF" data-f="b">${esc(d.b||'')}</textarea></label>`,
    `${o.i!=='new'?`<button class="btn btn-bad" data-act="ogDel">${S.confirm==='ogDel'?t('gl_sure'):t('del')}</button>`:''}<span class="spacer"></span><button class="btn btn-sun" data-act="ogSave" ${S.busy?'disabled':''}>${t('waSave')}</button>`)}
async function ogPut(patch){const data=Object.assign({},ogCfg(),patch,{updatedAt:nowIso()});delete data.id;
  if(S.fb)await db.doc('config/opsGuide').set(data);else{MEMSET('opsGuide',data);opsLoadDemo()}}

/* ---------- actions ---------- */
const mtNewDraft=()=>({title:'',kind:'meeting',date:dayKey(Date.now()),time:'10:00',branch:'',people:'',agenda:'',minutes:'',decisions:[]});
Object.assign(A,{
  mtF(el){S.mtF=el.dataset.k;render()},
  mtNew(){S.mtOpen='new';S.mtDraft=mtNewDraft();S.hrDraft=S.mtDraft;S.confirm=null;render()},
  mtOpen(el){const m=(S.meets||[]).find(x=>x.id===el.dataset.id);if(!m)return;S.mtOpen=m.id;S.mtDraft=Object.assign(mtNewDraft(),JSON.parse(JSON.stringify(m)));S.hrDraft=S.mtDraft;S.confirm=null;render()},
  mtDecAdd(){S.mtDraft.decisions=(S.mtDraft.decisions||[]).concat([{text:'',owner:'',due:'',done:false}]);render()},
  mtDecDel(el){S.mtDraft.decisions.splice(+el.dataset.i,1);render()},
  mtSave(el){const d=S.mtDraft||{};if(!String(d.title||'').trim()){toast(t('mt_needTitle'));return}if(!isDay(d.date)){toast(t('gl_needDate'));return}
    const isNew=S.mtOpen==='new',id=isNew?hrId('MT'):S.mtOpen,done=el&&el.dataset&&el.dataset.k==='done',old=isNew?{}:(S.meets||[]).find(x=>x.id===id)||{};
    if(done&&!String(d.minutes||'').trim()){toast(t('mt_needMin'));return}
    const ph=typeof phCount==='function'?phCount('meet',isNew?null:id):null;
    const data={title:String(d.title).trim(),kind:MT_KINDS.includes(d.kind)?d.kind:'meeting',date:d.date,time:String(d.time||''),branch:d.branch||'',people:String(d.people||'').trim(),agenda:String(d.agenda||'').trim(),minutes:String(d.minutes||'').trim(),
      decisions:(d.decisions||[]).filter(x=>String(x.text||'').trim()).map(x=>({text:String(x.text).trim(),owner:String(x.owner||'').trim(),due:isDay(x.due)?x.due:'',done:!!x.done})),status:done?'done':(old.status||'planned'),by:old.by||S.userName||roleL(S.realRole||S.role),at:old.at||nowIso(),updatedAt:nowIso()};
    if(ph!=null)data.photos=ph;
    guard(async()=>{await X.put('meet',id,data);if(typeof phCommit==='function')await phCommit('meet',isNew?null:id,id,'');S.mtOpen=null;S.mtDraft=null;S.hrDraft=null},()=>t('st_saved'))},
  mtDel(){if(S.confirm!=='mtDel'){S.confirm='mtDel';render();return}const id=S.mtOpen;guard(async()=>{await X.del('meet',id);S.mtOpen=null;S.mtDraft=null;S.confirm=null},()=>t('st_saved'))},
  efScan(){const E=(S.emps||[]).filter(e=>e.status!=='left');S.efScanning=true;render();
    (async()=>{const I={};for(const e of E){try{I[e.id]=(await EF.list(e.id)).map(f=>f.kind)}catch(err){I[e.id]=[]}}S.efIdx=I;S.efScanning=false;render()})()},
  ogTab(el){S.ogTab=el.dataset.k;render()},
  ogMethod(el){S.ogEdit={k:'method',key:el.dataset.k};S.hrDraft={b:(ogCfg().methods||{})[el.dataset.k]||''};render()},
  ogSec(el){const k=el.dataset.k,i=el.dataset.i,L=ogList(k);S.ogEdit={k,i};S.hrDraft=i==='new'?{t:'',b:''}:Object.assign({},L[+i]);S.confirm=null;render()},
  ogSave(){const o=S.ogEdit,d=S.hrDraft||{};if(!o)return;
    if(o.k==='method'){const M=Object.assign({},ogCfg().methods||{});const b=String(d.b||'').trim();if(b)M[o.key]=b;else delete M[o.key];guard(async()=>{await ogPut({methods:M});S.ogEdit=null;S.hrDraft=null},()=>t('st_saved'));return}
    if(!String(d.t||'').trim()){toast(t('og_needTitle'));return}const L=ogList(o.k).map(x=>({t:x.t,b:x.b})),x={t:String(d.t).trim(),b:String(d.b||'').trim()};if(o.i==='new')L.push(x);else L[+o.i]=x;
    guard(async()=>{await ogPut({[o.k]:L});S.ogEdit=null;S.hrDraft=null},()=>t('st_saved'))},
  ogDel(){if(S.confirm!=='ogDel'){S.confirm='ogDel';render();return}const o=S.ogEdit,L=ogList(o.k).map(x=>({t:x.t,b:x.b}));L.splice(+o.i,1);
    guard(async()=>{await ogPut({[o.k]:L});S.ogEdit=null;S.hrDraft=null;S.confirm=null},()=>t('st_saved'))}
});
document.addEventListener('input',ev=>{const el=ev.target;if(!el||!el.dataset)return;
  if(el.dataset.in==='mtDec'&&S.mtDraft){const x=(S.mtDraft.decisions||[])[+el.dataset.i];if(x)x[el.dataset.f]=el.type==='checkbox'?el.checked:el.value}
  if(el.dataset.in==='ogQ'){S.ogQ=el.value;clearTimeout(S._ogT);S._ogT=setTimeout(render,250)}});
document.addEventListener('change',ev=>{const el=ev.target;if(!el)return;
  if(el.dataset&&el.dataset.in==='mtDec'&&S.mtDraft){const x=(S.mtDraft.decisions||[])[+el.dataset.i];if(x)x[el.dataset.f]=el.type==='checkbox'?el.checked:el.value}
  if(el.id==='bsMonth'&&/^\d{4}-\d{2}$/.test(el.value)){S.bsMonth=el.value;render()}});

/* ---------- data ---------- */
function opsLoadDemo(){const r=S.role,L=MEM('meet');S.meets=r==='manager'?L:r==='branch'?L.filter(m=>!m.branch||m.branch===S.branch):[];
  const g=MEM('opsGuide');S.opsGuide=g&&!Array.isArray(g)?g:{};if(r==='manager')S.ckMonth=MEM('checks')}
function opsStart(u,onErr){const r=S.role;u.push(db.doc('config/opsGuide').onSnapshot(s=>{S.opsGuide=s.exists?s.data():{};render()},onErr));
  if(r==='manager'){u.push(db.collection('meet').onSnapshot(s=>{S.meets=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
    const d=new Date();d.setMonth(d.getMonth()-3);u.push(db.collection('checks').where('date','>=',dayKey(d).slice(0,8)+'01').onSnapshot(s=>{S.ckMonth=s.docs.map(x=>Object.assign({},x.data(),{id:x.id}));render()},onErr))}
  if(r==='branch'){const set={};const put=(k,s)=>{set[k]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));S.meets=[...(set.a||[]),...(set.b||[])];render()};
    u.push(db.collection('meet').where('branch','==',S.branch).onSnapshot(s=>put('a',s),onErr));u.push(db.collection('meet').where('branch','==','').onSnapshot(s=>put('b',s),onErr))}}

EXT.tabs.push({k:'opsCal',l:'tab_opsCal',roles:['manager'],view:opsCalView,badge:()=>{const n=(S.meets||[]).filter(m=>m.status!=='done'&&m.date<dayKey(Date.now())).length;return n?{b:n,late:true}:0}},
  {k:'opsCal',l:'tab_opsCal',roles:['branch'],view:opsCalView},
  {k:'bestBr',l:'tab_bestBr',roles:['manager'],view:bestView},
  {k:'empFiles',l:'tab_empFiles',roles:['hr'],view:empFilesView},
  {k:'opsGuide',l:'tab_opsGuide',roles:['branch','manager','hr','admin','cashier','kitchen'],view:opsGuideView});
EXT.sheets.push(()=>S.mtOpen?mtSheet():'',()=>S.ogEdit?ogSheet():'');
EXT.close.push(()=>{S.mtOpen=null;S.mtDraft=null;S.ogEdit=null});

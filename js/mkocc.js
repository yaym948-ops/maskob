/* Maskob — marketing: occasions calendar and paid-ads performance.
   - Occasions (تقويم المناسبات): national days, Islamic occasions (Umm al-Qura, computed for each year), world days for
     coffee and food, and trading seasons; marketing adds its own and hides any. An occasion within 14 days with no
     content planned for it (a post in the 14 days before it with its name in the title) shows in the bell; one tap
     makes a content draft for it. The occasions of the month also show over the content calendar.
       config/mkOcc: {items:[{id, name, date:'MM-DD' or 'YYYY-MM-DD', kind, note}], hidden:[keys]}
   - Ads performance (أداء الإعلانات): what each platform reports (spend, impressions, reach, clicks, conversions and
     their window) set against the real sales of the branches it targeted: the expected sales from the same weekdays of
     the 4 weeks before, adjusted by a control branch when one is chosen (the change there is what would have happened
     anyway). The gap is the incremental sales; incremental ROAS = incremental sales ÷ spend. Warnings follow the
     ads-performance-analytics method: platforms claim more than happened, frequency fatigue, short noisy periods,
     before/after without a control, undefined conversion windows, and calling a zero lift zero. A Gemini advisor
     reads one campaign with the same method.
       ads/{id}: {name, platform, from, to, branches:[], control, spend, impr, reach, clicks, conv, win, view, note, at, by, advice, adviceAt} */
/* ---------- occasions ---------- */
const OCC_KINDS=['nat','isl','world','season','own'];
const OCC_FIXED=[
  ['founding','02-22','nat'],['flag','03-11','nat'],['national','09-23','nat'],
  ['coffee','10-01','world'],['tea','05-21','world'],['choco','07-07','world'],['food','10-16','world'],['milk','06-01','world'],['women','03-08','world'],
  ['mother','03-21','world'],['happy','03-20','world'],['friend','07-30','world'],['teacher','10-05','world'],['kind','11-13','world'],['child','11-20','world'],
  ['arabic','12-18','world'],['health','04-07','world'],['env','06-05','world'],
  ['summer','06-20','season'],['school','08-23','season'],['riyadh','10-10','season'],['s1111','11-11','season'],['newyear','12-31','season']];
const OCC_HIJRI=[['ramadan',9,1],['fitr',10,1],['arafah',12,9],['adha',12,10],['hijri',1,1]];
/* the last Friday of November */
const occWhiteFriday=y=>{const d=new Date(y,10,30);while(d.getDay()!==5)d.setDate(d.getDate()-1);return dayKey(d)};
function occList(fromDay,toDay){const cfg=S.mkOcc||{},hid=new Set(cfg.hidden||[]),out=[],y0=+fromDay.slice(0,4),y1=+toDay.slice(0,4);
  const add=(key,name,date,kind,note,own)=>{if(date&&date>=fromDay&&date<=toDay&&!hid.has(key.replace(/@\d{4}$/,'')))out.push({key,name,date,kind,note:note||'',own:!!own})};
  for(let y=y0;y<=y1;y++){OCC_FIXED.forEach(([k,md,kind])=>add(k+'@'+y,t('oc_'+k),y+'-'+md,kind,t('oc_n_'+k)));add('white@'+y,t('oc_white'),occWhiteFriday(y),'season',t('oc_n_white'));
    if(typeof hijriToG==='function')for(const hy of [y-580,y-579,y-578])OCC_HIJRI.forEach(([k,m,d])=>add(k+'@'+hy,t('oc_'+k),hijriToG(hy,m,d),'isl',t('oc_n_'+k)));
    (cfg.items||[]).forEach(x=>{const dt=/^\d{4}-\d{2}-\d{2}$/.test(x.date)?x.date:/^\d{2}-\d{2}$/.test(x.date)?y+'-'+x.date:'';if(dt&&(dt.slice(0,4)===String(y)))add(x.id+'@'+y,x.name,dt,'own',x.note,true)})}
  const seen=new Set();return out.filter(o=>{const k=o.key+o.date;if(seen.has(k))return false;seen.add(k);return true}).sort((a,c)=>a.date.localeCompare(c.date))}
/* content planned for an occasion: in the 14 days up to it, with its name in the title */
const occContent=o=>(typeof ctList==='function'?ctList():[]).filter(c=>isDay(c.date)&&c.date<=o.date&&c.date>=addDays(o.date,-14)&&String(c.title||'').includes(o.name));
let occSoon=()=>{const today=dayKey(Date.now());return occList(today,addDays(today,14)).filter(o=>!occContent(o).length)};
const occLeft=o=>dayDiff(dayKey(Date.now()),o.date);
function mkOccView(){const today=dayKey(Date.now()),f=S.ocF||'',L=occList(today,addDays(today,365)).filter(o=>!f||o.kind===f),soon=occSoon(),mgr=S.role==='marketing';
  const byM={};L.forEach(o=>(byM[o.date.slice(0,7)]||(byM[o.date.slice(0,7)]=[])).push(o));
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_mkOcc')}</h2>${mgr?`<button class="btn btn-sun" data-act="ocNew">+ ${t('oc_new')}</button>`:''}</div>
  <p class="hint">${esc(t('oc_hint'))}</p>
  ${soon.length?`<div class="note-bar" style="margin-bottom:8px">${esc(t('oc_soonN',{n:soon.length}))}: ${soon.map(o=>esc(o.name)+' ('+esc(t('oc_left',{n:occLeft(o)}))+')').join('، ')}</div>`:''}
  <div class="filters"><button class="chip" aria-pressed="${!f}" data-act="ocF" data-k="">${t('f_all')}</button>${OCC_KINDS.map(k=>`<button class="chip" aria-pressed="${f===k}" data-act="ocF" data-k="${k}">${esc(t('oc_k_'+k))}</button>`).join('')}</div>
  ${Object.keys(byM).length?Object.entries(byM).map(([m,os])=>`<div class="rp-sec"><h3>${esc(monthName(m))}</h3><div class="list">${os.map(o=>{const c=occContent(o),left=occLeft(o);return`<div class="oc"><span style="flex:1;min-width:0"><span class="t">${esc(o.name)} <span class="tag">${esc(t('oc_k_'+o.kind))}</span></span>
      <span class="s">${esc(dateLabel(o.date))} · ${esc(left===0?t('ex_today'):t('oc_left',{n:left}))}${o.note?' · '+esc(o.note):''}</span></span>
      <span class="side">${c.length?`<span class="pill ms-done">${esc(t('oc_planned',{n:c.length}))}</span>`:left<=14?`<span class="pill ms-progress">${esc(t('oc_noContent'))}</span>`:''}
      ${mgr?`<button class="btn btn-ghost rp-btn" data-act="ocIdea" data-k="${esc(o.key)}" data-d="${esc(o.date)}">${t('oc_idea')}</button><button class="btn btn-ghost rp-btn" data-act="ocHide" data-k="${esc(o.key)}" data-own="${o.own?1:''}" title="${esc(t(o.own?'del':'oc_hide'))}">×</button>`:''}</span></div>`}).join('')}</div></div>`).join(''):`<div class="empty">${esc(t('oc_none'))}</div>`}
  ${mgr&&(S.mkOcc||{}).hidden&&(S.mkOcc.hidden.length)?`<p class="hint" style="margin-top:10px">${esc(t('oc_hiddenN',{n:S.mkOcc.hidden.length}))} <button class="btn btn-ghost rp-btn" data-act="ocUnhide">${t('oc_unhide')}</button></p>`:''}`}
function ocSheet(){const d=S.ocDraft||{};
  const body=`<div class="sl-grid hr-grid"><label><span class="hint">${t('oc_name')}</span><input class="field" id="oc-name" data-in="ocF" data-f="name" dir="auto" value="${esc(d.name||'')}"></label>
    <label><span class="hint">${t('oc_date')}</span><input class="field" type="date" id="oc-date" data-in="ocF" data-f="date" value="${esc(d.date||'')}"></label>
    <label><span class="hint">${t('oc_yearly')}</span><select class="field" id="oc-yearly" data-in="ocF" data-f="yearly"><option value="1" ${d.yearly!=='0'?'selected':''}>${esc(t('oc_y1'))}</option><option value="0" ${d.yearly==='0'?'selected':''}>${esc(t('oc_y0'))}</option></select></label>
    <label><span class="hint">${t('hr_note')}</span><input class="field" id="oc-note" data-in="ocF" data-f="note" dir="auto" value="${esc(d.note||'')}"></label></div>`;
  return hrSheetWrap(t('oc_new'),body,`<span class="spacer"></span><button class="btn btn-sun" data-act="ocSave" ${S.busy?'disabled':''}>${t('waSave')}</button>`)}
async function ocPut(cfg){if(S.fb)await db.doc('config/mkOcc').set(cfg);else{MEMSET('mkOcc',cfg);xLoadDemo();render()}}
/* the month's occasions over the content calendar */
if(typeof contentView==='function'){const _cv=contentView;contentView=function(){const h=_cv(),mk=S.ctMonth||monthKey(Date.now()),L=occList(mk+'-01',mk+'-'+String(daysInMonth(mk)).padStart(2,'0'));if(!L.length)return h;
  const strip=`<div class="box" style="margin:8px 0"><b>${esc(t('oc_month'))}:</b> ${L.map(o=>`<span class="tag" title="${esc(o.note)}">${esc(dateLabel(o.date))} · ${esc(o.name)}</span>`).join(' ')}</div>`;
  const i=h.indexOf('<div class="scroll"><table class="tbl ct-cal">');return i<0?h+strip:h.slice(0,i)+strip+h.slice(i)}}

/* ---------- ads performance ---------- */
const AD_PLAT=['meta','snap','tiktok','google','x','other'];
const AD_WIN=['1c','7c','7c1v','28c','30c1v','unk'];
const adList=()=>[...(S.ads||[])].sort((a,c)=>String(c.from).localeCompare(String(a.from)));
/* the daily sales of some branches (all when empty) between two days */
function adDays(br,from,to){const R=(S.sales||[]).filter(r=>r.date>=from&&r.date<=to&&(!br.length||br.includes(r.branch))),m={};R.forEach(r=>{const x=m[r.date]||(m[r.date]={s:0,i:0});x.s+=+r.sales||0;x.i+=+r.invoices||0});return m}
/* expected sales for each day of the campaign: the average of the same weekday in the 28 days before it */
function adExpect(br,from,to){const pre=adDays(br,addDays(from,-28),addDays(from,-1)),wd={};Object.entries(pre).forEach(([d,x])=>{const k=fromKey(d).getDay(),w=wd[k]||(wd[k]={s:0,i:0,n:0});w.s+=x.s;w.i+=x.i;w.n++});
  let s=0,i=0,n=0,miss=0;for(let d=from;d<=to;d=addDays(d,1)){const w=wd[fromKey(d).getDay()];if(w&&w.n){s+=w.s/w.n;i+=w.i/w.n}else miss++;n++}return{s,i,n,miss,preDays:Object.keys(pre).length}}
const adSum=(m)=>Object.values(m).reduce((a,x)=>({s:a.s+x.s,i:a.i+x.i,n:a.n+1}),{s:0,i:0,n:0});
function adCalc(a){const br=a.branches||[],to=a.to<dayKey(Date.now())?a.to:dayKey(Date.now()),days=a.from&&to>=a.from?dayDiff(a.from,to)+1:0;
  const act=adSum(adDays(br,a.from,to)),exp=adExpect(br,a.from,to);let factor=1,ctl=null;
  if(a.control){const ca=adSum(adDays([a.control],a.from,to)),ce=adExpect([a.control],a.from,to);if(ce.s>0){factor=ca.s/ce.s;ctl={act:ca.s,exp:ce.s,chg:Math.round((factor-1)*1000)/10}}}
  const expS=exp.s*factor,expI=exp.i*factor,incS=act.s-expS,incI=act.i-expI,spend=+a.spend||0,impr=+a.impr||0,reach=+a.reach||0,clicks=+a.clicks||0,conv=+a.conv||0;
  const avgT=act.i?act.s/act.i:0;
  const m={days,act:act.s,actI:act.i,exp:expS,expI,inc:incS,incI,lift:expS?Math.round(incS/expS*1000)/10:null,iroas:spend?incS/spend:null,ctl,
    ctr:impr?clicks/impr*100:null,cpc:clicks?spend/clicks:null,cpm:impr?spend/impr*1000:null,freq:reach?impr/reach:null,cpa:conv?spend/conv:null,proas:spend&&conv?conv*avgT/spend:null,
    claim:conv&&incI>0?conv/incI:null,noData:!act.n||exp.preDays<14};
  const W=[];
  if(m.noData)W.push(['bad','ad_w_noData']);
  if(days&&days<7)W.push(['warn','ad_w_short']);
  if(!a.control)W.push(['warn','ad_w_noCtl']);
  if(!a.win||a.win==='unk')W.push(['warn','ad_w_win']);
  if(m.freq!=null&&m.freq>4)W.push(['warn','ad_w_freq']);
  if(+a.view>=40)W.push(['warn','ad_w_view']);
  if(conv&&m.incI<=0)W.push(['bad','ad_w_claimAll']);else if(m.claim!=null&&m.claim>1.3)W.push(['warn','ad_w_claim']);
  if(!m.noData&&m.lift!=null&&Math.abs(m.lift)<3)W.push(['warn','ad_w_noise']);
  if(!m.noData&&incS<=0&&spend)W.push(['bad','ad_w_zero']);
  m.W=W;m.verdict=m.noData?'unknown':incS<=0?'stop':m.iroas!=null&&m.iroas>=3?'scale':m.iroas!=null&&m.iroas>=1?'hold':'test';return m}
function mkAdsView(){const L=adList(),mgr=S.role==='marketing',mk=monthKey(Date.now()),M=L.filter(a=>String(a.from).startsWith(mk)||String(a.to).startsWith(mk));
  const C=M.map(a=>({a,m:adCalc(a)})),spend=C.reduce((s0,x)=>s0+(+x.a.spend||0),0),conv=C.reduce((s0,x)=>s0+(+x.a.conv||0),0),inc=C.reduce((s0,x)=>s0+Math.max(0,x.m.inc),0);
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_mkAds')}</h2>${mgr?`<button class="btn btn-sun" data-act="adOpen" data-id="new">+ ${t('ad_new')}</button>`:''}</div>
  <p class="hint">${esc(t('ad_hint'))}</p>
  <div class="stats">${kpi(t('ad_spendM'),sar(spend)+' '+t('sar'))}${kpi(t('ad_convM'),sar(conv))}${kpi(t('ad_incM'),sar(inc)+' '+t('sar'))}${kpi(t('ad_iroasM'),spend?sar2(inc/spend):'—')}</div>
  <div class="list">${L.length?L.map(a=>{const m=adCalc(a);return`<button class="oc" data-act="adOpen" data-id="${esc(a.id)}"><span style="flex:1;min-width:0"><span class="t">${esc(a.name||'')} <span class="tag">${esc(t('ad_p_'+a.platform))}</span></span>
    <span class="s">${esc(dateLabel(a.from))} ← ${esc(dateLabel(a.to))} · ${esc(t('ad_spend'))} ${esc(sar(a.spend))} · ${esc(t('ad_inc'))} ${esc(sar(Math.round(m.inc)))}${m.lift!=null?' ('+(m.lift>0?'+':'')+m.lift+'%)':''}${m.W.length?' · ⚠ '+m.W.length:''}</span></span>
    <span class="side"><span class="pill ${m.verdict==='scale'?'ms-done':m.verdict==='stop'?'li-expired':'ms-progress'}">${esc(t('ad_v_'+m.verdict))}</span></span></button>`}).join(''):`<div class="empty">${esc(t('ad_none'))}</div>`}</div>
  <details class="box" style="margin-top:12px"><summary><b>${t('ad_rulesT')}</b></summary><ol style="margin:8px 0 0;padding-inline-start:20px">${[1,2,3,4,5,6,7,8].map(i=>`<li class="hint" style="margin:4px 0">${esc(t('ad_rule'+i))}</li>`).join('')}</ol></details>`}
function adSheet(){const o=S.adOpen;if(!o)return'';const mgr=S.role==='marketing';const a=o==='new'?null:(S.ads||[]).find(x=>x.id===o);const d=S.adDraft||{};
  const inp=(f,l,type,extra)=>`<label><span class="hint">${esc(l)}</span><input class="field${type==='number'?' num':''}" type="${type==='date'?'date':'text'}" id="ad-${f}" data-in="adF" data-f="${f}" value="${esc(d[f]??'')}" ${type==='number'?'dir="ltr" inputmode="decimal"':'dir="auto"'} ${extra||''} ${mgr?'':'disabled'}></label>`;
  const sel=(f,l,opts)=>`<label><span class="hint">${esc(l)}</span><select class="field" id="ad-${f}" data-in="adF" data-f="${f}" ${mgr?'':'disabled'}>${opts.map(([v,x])=>`<option value="${esc(v)}" ${String(d[f]??'')===String(v)?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
  const brs=S.allBranches||S.branches||[];
  const form=`<div class="sl-grid hr-grid">${inp('name',t('ad_name'))}${sel('platform',t('ad_platform'),AD_PLAT.map(k=>[k,t('ad_p_'+k)]))}${inp('from',t('lv_from'),'date')}${inp('to',t('lv_to'),'date')}
      ${inp('spend',t('ad_spend'),'number')}${inp('impr',t('ad_impr'),'number')}${inp('reach',t('ad_reach'),'number')}${inp('clicks',t('ad_clicks'),'number')}${inp('conv',t('ad_conv'),'number')}
      ${sel('win',t('ad_win'),AD_WIN.map(k=>[k,t('ad_w_'+k)]))}${inp('view',t('ad_view'),'number','placeholder="%"')}${sel('control',t('ad_control'),[['',t('ad_noCtl')],...brs.map(b=>[b,b])])}</div>
    <div style="margin-top:8px"><span class="hint">${t('ad_branches')}</span><div class="filters" style="margin-top:4px">${brs.map(b=>`<button class="chip" aria-pressed="${(d.branches||[]).includes(b)}" data-act="adBr" data-k="${esc(b)}" ${mgr?'':'disabled'}>${esc(b)}</button>`).join('')}</div><p class="hint">${esc(t('ad_brHint'))}</p></div>
    ${inp('note',t('hr_note'))}`;
  if(!a)return hrSheetWrap(t('ad_new'),form,`<span class="spacer"></span><button class="btn btn-sun" data-act="adSave" ${S.busy?'disabled':''}>${t('waSave')}</button>`);
  const m=adCalc(a),n=v=>v==null?'—':sar2(v);
  const res=`<div class="stats">${kpi(t('ad_act'),sar(Math.round(m.act))+' '+t('sar'))}${kpi(t('ad_exp'),sar(Math.round(m.exp))+' '+t('sar'))}${kpi(t('ad_inc'),sar(Math.round(m.inc))+' '+t('sar')+(m.lift!=null?' ('+(m.lift>0?'+':'')+m.lift+'%)':''),m.inc<=0?'warn':'')}${kpi(t('ad_iroas'),n(m.iroas))}</div>
    <div class="stats">${kpi('CTR',m.ctr==null?'—':sar2(m.ctr)+'%')}${kpi('CPC',n(m.cpc))}${kpi('CPM',n(m.cpm))}${kpi(t('ad_freq'),m.freq==null?'—':sar2(m.freq))}${kpi(t('ad_cpa'),n(m.cpa))}${kpi(t('ad_proas'),n(m.proas))}</div>
    ${m.ctl?`<p class="hint">${esc(t('ad_ctlLine',{b:a.control,c:(m.ctl.chg>0?'+':'')+m.ctl.chg}))}</p>`:''}
    <div class="box" style="margin:8px 0"><b>${esc(t('ad_verdict'))}: ${esc(t('ad_v_'+m.verdict))}</b><div class="hint">${esc(t('ad_vh_'+m.verdict))}</div></div>
    ${m.W.length?`<div class="rp-sec"><h3>${t('ad_warnT')}</h3>${m.W.map(([lv,k])=>`<div class="${lv==='bad'?'eos-warn':'note-bar'}" style="margin:4px 0">${esc(t(k,{x:m.claim?sar2(m.claim):''}))}</div>`).join('')}</div>`:''}
    <div class="rp-sec"><div class="row" style="justify-content:space-between;gap:8px"><h3 style="margin:0">${t('ad_advisor')}</h3>${mgr?`<button class="btn btn-navy rp-btn" data-act="adAsk" ${S.adBusy?'disabled':''}>${esc(t(S.adBusy?'id_reading':'ad_ask'))}</button>`:''}</div>
      ${a.advice?`<div class="box" style="white-space:pre-wrap;margin-top:6px">${esc(a.advice)}</div><p class="hint">${esc(when(a.adviceAt))}</p>`:`<p class="hint">${esc(t('ad_askHint'))}</p>`}</div>`;
  return hrSheetWrap(a.name||t('tab_mkAds'),res+(mgr?`<details style="margin-top:10px"><summary>${t('ad_edit')}</summary>${form}</details>`:''),
    mgr?`<button class="btn btn-bad" data-act="adDel">${S.confirm==='adDel'?t('li_delConfirm'):t('del')}</button><span class="spacer"></span><button class="btn btn-sun" data-act="adSave" ${S.busy?'disabled':''}>${t('waSave')}</button>`:'')}

/* the advisor: the method of the ads-performance-analytics skill, applied to one campaign */
const AD_METHOD=`You are a paid-media analyst mentor for a Saudi coffee chain. Judge the campaign with this method:
- Platform dashboards are optimised to make the platform look effective: conversion windows differ (Meta 7-day click + 1-day view, Google 30-day click), view-through and modelled conversions inflate counts, and every platform claims the same sale, so the sum of platforms exceeds reality. Never treat platform conversions as fact.
- The single source of truth is the chain's own sales. What matters is incremental sales: actual minus what would have happened anyway.
- Before/after comparisons are weak (seasons, salaries, weather, holidays confound them); a control branch (geo holdout) is much stronger. Say how strong the evidence is.
- Short periods (under 7 days) and small lifts (a few %) are noise; do not scale on noise.
- Frequency above about 4 signals fatigue; a rising CPM with flat reach signals saturation.
- ROAS on day one hides lifetime value; for a café, repeat visits matter, so a modest first-period return can still be fine if it brings new regulars — but say it is unproven.
- Have the courage to call it incremental zero when the evidence shows no lift.
Answer in Arabic, under 180 words, plain text, with: الحكم (زيادة/إبقاء/إيقاف/اختبار أولاً), لماذا (2-3 points with numbers), ما الذي لا نعرفه, and الاختبار التالي (one concrete test, e.g. a control branch, a switchback week, or stopping in one branch).`;
async function adAdvice(a,m){if(typeof aiModel!=='function'||!S.fb||!window.FIREBASE_CONFIG)throw new Error('offline');
  const data={campaign:a.name,platform:a.platform,from:a.from,to:a.to,days:m.days,branches:(a.branches||[]).length?a.branches:'all',control_branch:a.control||'none',
    spend_sar:+a.spend||0,impressions:+a.impr||0,reach:+a.reach||0,clicks:+a.clicks||0,platform_conversions:+a.conv||0,conversion_window:a.win||'unknown',view_through_share_pct:+a.view||null,
    actual_sales_sar:Math.round(m.act),expected_sales_sar:Math.round(m.exp),incremental_sales_sar:Math.round(m.inc),lift_pct:m.lift,incremental_roas:m.iroas&&Math.round(m.iroas*100)/100,
    incremental_invoices:Math.round(m.incI),frequency:m.freq&&Math.round(m.freq*10)/10,ctr_pct:m.ctr&&Math.round(m.ctr*100)/100,cpm:m.cpm&&Math.round(m.cpm*100)/100,
    platform_claims_x_real:m.claim&&Math.round(m.claim*10)/10,control_change_pct:m.ctl?m.ctl.chg:null,note:a.note||''};
  let last=null;for(const name of AI_MODELS){if(aiDead[name])continue;
    try{const md=await aiModel(name);const res=await Promise.race([md.generateContent([AD_METHOD+'\n\nCampaign data (JSON):\n'+JSON.stringify(data)]),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),30000))]);
      return String(res.response.text()||'').trim()}catch(e){last=e;if(/404|not found/i.test(String(e&&e.message)))aiDead[name]=true}}
  if(last)throw last;return''}
async function adPut(id,data){await X.put('ads',id,data)}

/* ---------- actions ---------- */
Object.assign(A,{
  ocF(el){S.ocF=el.dataset.k;render()},
  ocNew(){S.ocOpen=true;S.ocDraft={name:'',date:'',yearly:'1',note:''};render()},
  ocSave(){const d=S.ocDraft||{},name=String(d.name||'').trim();if(!name||!isDay(d.date)){toast(t('oc_need'));return}
    const cfg=Object.assign({items:[],hidden:[]},S.mkOcc||{}),it={id:'O'+Date.now().toString(36),name,date:d.yearly==='0'?d.date:d.date.slice(5),kind:'own',note:String(d.note||'').trim()};
    guard(async()=>{await ocPut(Object.assign({},cfg,{items:[...(cfg.items||[]),it]}));S.ocOpen=false;S.ocDraft=null},()=>t('st_saved'))},
  ocHide(el){const cfg=Object.assign({items:[],hidden:[]},S.mkOcc||{}),k=el.dataset.k.replace(/@\d{4}$/,'');
    guard(async()=>{await ocPut(el.dataset.own?Object.assign({},cfg,{items:(cfg.items||[]).filter(x=>x.id!==k)}):Object.assign({},cfg,{hidden:[...new Set([...(cfg.hidden||[]),k])]}))},()=>t('st_saved'))},
  ocUnhide(){const cfg=Object.assign({items:[]},S.mkOcc||{});guard(async()=>{await ocPut(Object.assign({},cfg,{hidden:[]}))},()=>t('st_saved'))},
  ocIdea(el){const o=occList(el.dataset.d,el.dataset.d).find(x=>x.key===el.dataset.k);if(!o||typeof ctNewDraft!=='function')return;
    const day=o.date>dayKey(Date.now())?addDays(o.date,-1)>=dayKey(Date.now())?addDays(o.date,-1):o.date:o.date;
    S.ctOpen='new';S.hrDraft=Object.assign(ctNewDraft(),{title:o.name+' — ',date:day,caption:o.note||'',status:'idea'});S.tab='content';render()},
  adOpen(el){const id=el.dataset.id;S.adOpen=id;S.confirm=null;const a=(S.ads||[]).find(x=>x.id===id);
    S.adDraft=a?Object.assign({},a,{branches:[...(a.branches||[])]}):{name:'',platform:'meta',from:addDays(dayKey(Date.now()),-7),to:dayKey(Date.now()),spend:'',impr:'',reach:'',clicks:'',conv:'',win:'7c1v',view:'',control:'',branches:[],note:''};render()},
  adBr(el){const d=S.adDraft;if(!d)return;const b=el.dataset.k;d.branches=(d.branches||[]).includes(b)?d.branches.filter(x=>x!==b):[...(d.branches||[]),b];if(d.control===b)d.control='';render()},
  adSave(){const d=S.adDraft||{},name=String(d.name||'').trim();if(!name||!isDay(d.from)||!isDay(d.to)||d.to<d.from){toast(t('ad_need'));return}
    if(d.control&&(d.branches||[]).includes(d.control)){toast(t('ad_ctlIn'));return}
    const id=S.adOpen==='new'?hrId('AD'):S.adOpen,old=(S.ads||[]).find(x=>x.id===id)||{},nm=v=>v===''||v==null?0:num(v);
    const data={name,platform:AD_PLAT.includes(d.platform)?d.platform:'other',from:d.from,to:d.to,branches:d.branches||[],control:d.control||'',spend:nm(d.spend),impr:nm(d.impr),reach:nm(d.reach),clicks:nm(d.clicks),conv:nm(d.conv),
      win:AD_WIN.includes(d.win)?d.win:'unk',view:nm(d.view),note:String(d.note||'').trim(),at:old.at||nowIso(),by:old.by||(S.userName||roleL(S.realRole||S.role)),advice:old.advice||'',adviceAt:old.adviceAt||''};
    guard(async()=>{await adPut(id,data);S.adOpen=id;S.adDraft=Object.assign({},data,{id})},()=>t('st_saved'))},
  adDel(){const id=S.adOpen;if(S.confirm!=='adDel'){S.confirm='adDel';render();return}guard(async()=>{await X.del('ads',id);S.adOpen=null;S.confirm=null},()=>t('li_deleted'))},
  async adAsk(){const a=(S.ads||[]).find(x=>x.id===S.adOpen);if(!a)return;S.adBusy=true;render();
    try{const txt=await adAdvice(a,adCalc(a));if(txt){await X.upd('ads',a.id,{advice:txt,adviceAt:nowIso()});toast(t('ad_asked'))}else toast(t('ad_askFail'))}
    catch(e){toast(t(String(e&&e.message)==='offline'?'id_offline':'ad_askFail'))}S.adBusy=false;render()}
});
document.addEventListener('input',ev=>{const el=ev.target;if(!el||!el.dataset)return;if(el.dataset.in==='ocF'&&S.ocDraft){S.ocDraft[el.dataset.f]=el.value;return}if(el.dataset.in==='adF'&&S.adDraft)S.adDraft[el.dataset.f]=el.value});
document.addEventListener('change',ev=>{const el=ev.target;if(!el||!el.dataset)return;if(el.dataset.in==='ocF'&&S.ocDraft)S.ocDraft[el.dataset.f]=el.value;if(el.dataset.in==='adF'&&S.adDraft){S.adDraft[el.dataset.f]=el.value;if(el.dataset.f==='control')render()}});

/* ---------- data and pages ---------- */
function ocLoadDemo(){if(S.role!=='marketing'){S.ads=[];return}const c=MEM('mkOcc');S.mkOcc=c&&!Array.isArray(c)?c:{};S.ads=MEM('ads')}
function ocStart(u,onErr){if(S.role!=='marketing')return;const lst=(c,k)=>u.push(db.collection(c).onSnapshot(s=>{S[k]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  lst('products','products');lst('recipes','recipes');u.push(db.doc('config/costs').onSnapshot(s=>{S.costs=s.exists&&s.data().items?s.data().items:{};render()},onErr));u.push(db.doc('config/mkOcc').onSnapshot(s=>{S.mkOcc=s.exists?s.data():{};render()},onErr));
  u.push(db.collection('ads').onSnapshot(s=>{S.ads=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr))}
{const i=EXT.tabs.findIndex(x=>x.k==='content');EXT.tabs.splice(i<0?EXT.tabs.length:i+1,0,
  {k:'mkOcc',l:'tab_mkOcc',roles:['marketing'],view:mkOccView,badge:()=>{const L=occSoon();return L.length?{b:L.length,late:L.some(o=>occLeft(o)<=3)}:0}},
  {k:'mkAds',l:'tab_mkAds',roles:['marketing'],view:mkAdsView})}
EXT.sheets.push(()=>S.ocOpen?ocSheet():'',()=>S.adOpen?adSheet():'');
EXT.close.push(()=>{S.ocOpen=false;S.ocDraft=null;S.adOpen=null;S.adDraft=null});
if(typeof NAV_ICON!=='undefined')Object.assign(NAV_ICON,{mkOcc:'cal',mkAds:'target'});
/* the offers calculator sits with the marketing pages, after ads performance */
{const i=EXT.tabs.findIndex(x=>x.k==='offers'&&x.roles.includes('marketing'));if(i>=0){const[o]=EXT.tabs.splice(i,1),j=EXT.tabs.findIndex(x=>x.k==='mkAds');EXT.tabs.splice(j<0?EXT.tabs.length:j+1,0,o)}}
/* the menu badge asks on every screen: keep the answer for the day until the settings or the content change */
{const _s=occSoon;let key='',val=null;occSoon=()=>{const k=dayKey(Date.now())+'|'+JSON.stringify(S.mkOcc||{})+'|'+JSON.stringify(ctList().map(c=>[c.date,c.title]));
  if(k!==key||!val){key=k;val=_s()}return val}}

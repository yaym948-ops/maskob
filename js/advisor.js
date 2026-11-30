/* Maskob — early warning (الإنذار المبكر) and the offer calculator (حاسبة العروض), from the book's rules.
   Early warning: ten signals worked out from the records, for finance and the general manager; three or more red
   signals call for a 90-day recovery plan.
   Offer calculator: before a discount or longer hours, how much more must be sold to cover it. */
const warnState=(v,warnIf,badIf)=>v==null?'na':badIf(v)?'bad':warnIf(v)?'warn':'ok';
/* invoices and average ticket: the last 28 days against the 28 before */
function warnPeriods(){const today=dayKey(Date.now()),sum=(a,b)=>(S.sales||[]).filter(r=>r.date>a&&r.date<=b).reduce((x,r)=>({s:x.s+(+r.sales||0),i:x.i+(+r.invoices||0)}),{s:0,i:0});
  return{now:sum(addDays(today,-28),today),before:sum(addDays(today,-56),addDays(today,-28))}}
const pctChange=(a,b)=>b>0?(a-b)/b*100:null;
function warnSignals(){const today=dayKey(Date.now()),mk=(()=>{const d=fromKey(today.slice(0,7)+'-01');d.setMonth(d.getMonth()-1);return monthKey(d)})();
  const P=warnPeriods(),orders=pctChange(P.now.i,P.before.i),ticket=P.now.i&&P.before.i?pctChange(P.now.s/P.now.i,P.before.s/P.before.i):null;
  let cover=null,negWeek=null,hasCash=false;
  if(typeof cfCalc==='function'){const C=cfCalc();hasCash=C.start.amount!=null&&C.start.amount!=='';
    if(hasCash){const daily=C.weeks.reduce((s0,w)=>s0+w.out,0)/(C.weeks.length*7);cover=daily>0?(+C.start.amount||0)/daily:null;const i=C.weeks.findIndex(w=>w.bal<0);negWeek=i<0?99:i}}
  let prime=null,rent=null,net=null;
  if(typeof kpiCalc==='function'){const R=kpiCalc(mk).filter(r=>r.labourV!=null),sales=R.reduce((s0,r)=>s0+r.sales,0);
    /* nothing recorded (no goods, pay or rent) means no data, not a healthy 0% */
    const costs=R.reduce((s0,r)=>s0+(+r.cogsV||0)+(+r.labourV||0),0),rentSum=R.reduce((s0,r)=>s0+(+r.rentV||0),0);
    if(sales>0&&costs>0){prime=costs/sales*100;net=R.reduce((s0,r)=>s0+(+r.netV||0),0)/sales*100}
    if(sales>0&&rentSum>0)rent=rentSum/sales*100}
  const late=(S.supInv||[]).filter(i=>typeof supRemain==='function'&&supRemain(i)>0&&i.due&&i.due<today),lateAmt=late.reduce((s0,i)=>s0+supRemain(i),0),oldest=late.map(i=>i.due).sort()[0];
  const emps=S.emps||[],active=emps.filter(e=>e.status!=='left').length,left=emps.filter(e=>e.status==='left'&&e.endDate&&e.endDate>=addDays(today,-90)).length;
  const turn=active?left/active*100:null;
  const off=['dash','manager'].includes(S.role)&&typeof menuOffAll==='function'?menuOffAll().length:null;
  const f=(v,u)=>v==null?'—':sar2(v)+(u||'');
  return[
    {k:'cover',v:cover==null?'—':sar2(cover)+' '+t('wr_days'),s:warnState(cover,v=>v<60,v=>v<45)},
    {k:'forecast',v:negWeek==null?'—':negWeek>=99?t('wr_noNeg'):t('wr_week',{n:negWeek+1}),s:warnState(negWeek,v=>v<99,v=>v<4)},
    {k:'orders',v:f(orders,'%'),s:warnState(orders,v=>v<-3,v=>v<-10)},
    {k:'ticket',v:f(ticket,'%'),s:warnState(ticket,v=>v<-3,v=>v<-8)},
    {k:'prime',v:f(prime,'%'),s:warnState(prime,v=>v>56,v=>v>65)},
    {k:'rent',v:f(rent,'%'),s:warnState(rent,v=>v>18,v=>v>20)},
    {k:'net',v:f(net,'%'),s:warnState(net,v=>v<8,v=>v<0)},
    {k:'late',v:late.length?t('wr_lateV',{n:late.length,a:sar2(lateAmt)}):t('wr_none'),s:late.length?(oldest<addDays(today,-30)?'bad':'warn'):'ok'},
    {k:'turnover',v:f(turn,'%'),s:warnState(turn,v=>v>8,v=>v>15)},
    {k:'off',v:off==null?'—':sar(off),s:warnState(off,v=>v>0,v=>v>=5)}]}
function warnView(){const L=warnSignals(),bad=L.filter(x=>x.s==='bad').length,warn=L.filter(x=>x.s==='warn').length;
  return`<h2>${t('tab_warn')}</h2><p class="hint">${esc(t('wr_hint'))}</p>
  <div class="stats">${kpi(t('wr_bad'),bad,bad?'bad':'')}${kpi(t('wr_warnC'),warn)}${kpi(t('wr_ok'),L.filter(x=>x.s==='ok').length)}</div>
  ${bad>=3?`<div class="box" style="border-color:var(--late)"><b>${esc(t('wr_rescue',{n:bad}))}</b><p class="hint">${esc(t('wr_rescueHint'))}</p></div>`:''}
  <div class="list">${L.map(x=>`<div class="oc" style="cursor:default"><span style="min-width:0;flex:1"><span class="t">${esc(t('wr_'+x.k))}</span><span class="s">${esc(t('wr_'+x.k+'H'))}</span></span>
    <span class="side"><b class="num" dir="ltr">${esc(x.v)}</b><span class="pill ${x.s==='ok'?'ms-done':x.s==='bad'?'li-expired':x.s==='warn'?'ms-progress':''}">${esc(t('wr_s_'+x.s))}</span></span></div>`).join('')}</div>`}
/* the general manager's own copy of the money figures (allowed for that account only) */
function warnStart(u,onErr){if(S.role!=='dash')return;
  const list=(col,key)=>u.push(db.collection(col).onSnapshot(s=>{S[key]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  for(const[col,key]of[['expenses','expenses'],['supInvoices','supInv'],['payroll','payroll'],['advances','advances'],['leaves','leaves'],['assets','assets'],['products','products'],['obligations','obligations']])list(col,key);
  u.push(db.doc('config/finance').onSnapshot(s=>{S.finCfg=s.exists?s.data():{};render()},onErr));
  u.push(db.collection('menuOff').onSnapshot(s=>{const m={};s.docs.forEach(d=>m[d.id]=d.data().items||{});S.menuOff=m;render()},onErr))}
function warnLoadDemo(){if(S.role!=='dash')return;S.expenses=MEM('expenses');S.supInv=MEM('supInvoices');S.payroll=MEM('payroll');S.advances=MEM('advances');S.assets=MEM('assets');S.products=MEM('products');S.obligations=MEM('obligations');
  const f=MEM('fincfg');S.finCfg=f&&!Array.isArray(f)?f:{};const o=MEM('menuOff');S.menuOff=o&&!Array.isArray(o)?o:{}}

/* ---------- offer calculator ---------- */
const ofD=()=>S.offer||(S.offer={pid:'',price:'',cost:'',disc:'15',qty:'',days:'14',hours:'3',staff:'2',wage:'20',other:'0',margin:'70'});
function offerCalc(d){const price=num(d.price),cost=num(d.cost),disc=num(d.disc),qty=num(d.qty),days=num(d.days)||1;
  const net=price/(1+VAT_RATE/100),m0=net-cost,m1=net*(1-disc/100)-cost,need=m1>0&&qty>0?m0*qty/m1:null;
  return{net,m0,m1,need,up:need!=null&&qty>0?(need/qty-1)*100:null,extra:need!=null?(need-qty)*days:null}}
function hoursCalc(d){const cost=num(d.hours)*num(d.staff)*num(d.wage)+num(d.other),m=num(d.margin)/100;return{cost,sales:m>0?cost/m*(1+VAT_RATE/100):null}}
function offerView(){const d=ofD(),P=(S.products||[]),r=offerCalc(d),h=hoursCalc(d),r2=v=>v==null?'—':sar2(v);
  const inp=(k,l,extra)=>`<label><span class="hint">${esc(t(l))}</span><input class="field num" id="of-${k}" data-in="of" data-f="${k}" inputmode="decimal" dir="ltr" value="${esc(d[k]??'')}" ${extra||''}></label>`;
  return`<h2>${t('tab_offers')}</h2><p class="hint">${esc(t('of_hint'))}</p>
  <div class="box"><b>${t('of_disc')}</b><div class="sl-grid hr-grid" style="margin-top:8px"><label><span class="hint">${t('of_pick')}</span><select class="field" id="of-pid" data-in="of" data-f="pid"><option value="">${esc(t('inv_pick'))}</option>${P.map(p=>`<option value="${esc(p.id)}" ${d.pid===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label>
    ${inp('price','of_price')}${inp('cost','of_cost')}${inp('disc','of_pct')}${inp('qty','of_qty')}${inp('days','of_days')}</div>
    <div class="stats" style="margin-top:10px">${kpi(t('of_m0'),r2(r.m0))}${kpi(t('of_m1'),r2(r.m1),r.m1<=0?'bad':'')}${kpi(t('of_need'),r.need==null?'—':sar2(Math.ceil(r.need)))}${kpi(t('of_up'),r.up==null?'—':sar2(r.up)+'%')}</div>
    <p class="hint">${esc(r.m1<=0&&num(d.price)>0?t('of_loss'):r.need!=null?t('of_result',{n:sar2(Math.ceil(r.need)),u:sar2(r.up),e:sar2(Math.ceil(r.extra||0))}):t('of_fill'))}</p></div>
  <div class="box"><b>${t('of_hours')}</b><div class="sl-grid hr-grid" style="margin-top:8px">${inp('hours','of_h')}${inp('staff','of_staff')}${inp('wage','of_wage')}${inp('other','of_other')}${inp('margin','of_margin')}</div>
    <div class="stats" style="margin-top:10px">${kpi(t('of_costDay'),r2(h.cost)+' '+t('sar'))}${kpi(t('of_salesNeed'),h.sales==null?'—':sar2(h.sales)+' '+t('sar'))}</div><p class="hint">${esc(t('of_hoursHint'))}</p></div>`}
function ofPick(pid){const d=ofD(),p=(S.products||[]).find(x=>x.id===pid);if(!p)return;d.price=String(p.price??'');if(typeof prodCost==='function')d.cost=String(Math.round(prodCost(p)*100)/100)}
document.addEventListener('input',ev=>{const el=ev.target;if(!(el.dataset&&el.dataset.in==='of'))return;ofD()[el.dataset.f]=el.value;if(el.dataset.f==='pid')ofPick(el.value);clearTimeout(S._ofT);S._ofT=setTimeout(render,el.dataset.f==='pid'?0:350)});

EXT.tabs.push({k:'warn',l:'tab_warn',roles:['finance'],g:'rep',view:warnView,badge:()=>{const n=warnSignals().filter(x=>x.s==='bad').length;return n?{b:n,late:true}:0}},
  {k:'warn',l:'tab_warn',roles:['dash'],view:warnView,badge:()=>{const n=warnSignals().filter(x=>x.s==='bad').length;return n?{b:n,late:true}:0}},
  {k:'offers',l:'tab_offers',roles:['manager'],g:'rep',view:offerView},{k:'offers',l:'tab_offers',roles:['finance'],g:'rep',view:offerView});

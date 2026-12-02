/* Maskob — decisions: suggested quantities, the general manager's weekly report, the true profit of each branch.
   - Suggested quantities: the order history forecast of a branch (forecastBranch) is scaled by the branch's sales trend
     (last 14 days against the 4 weeks before, kept between −20% and +25%) and the coming occasions (national +20%,
     Islamic +15%, seasons and own +10%, world days +8%, the largest one in the order cycle). The same factor suggests a
     branch's central kitchen order (its average week of the last 4) and the kitchen's production for the week (branch
     demand + waiting orders − stock, in whole batches).
   - Weekly report (Sunday to Saturday) for the general manager: sales against target per branch, best and weakest
     branch, waste at cost, cost of goods against sales, lateness and absence from the fingerprint and the schedule,
     large purchases and what needs attention; printable.
   - Branch profit: the P&L of each branch with the central kitchen's products at their cost in the branch that received
     them, head office and warehouse spread by sales, and the break-even of each branch. */
const OCC_UP={nat:.2,isl:.15,season:.1,own:.1,world:.08};
function sfFactor(b,days){days=Math.max(1,Math.round(days||7));const today=dayKey(Date.now()),R=(S.sales||[]).filter(r=>!b||r.branch===b);
  const avgD=(from,to)=>{const L=R.filter(r=>r.date>=from&&r.date<=to),n=new Set(L.map(r=>r.date+'|'+r.branch)).size;return n>=5?L.reduce((s0,r)=>s0+(+r.sales||0),0)/n:null};
  const rec=avgD(addDays(today,-14),addDays(today,-1)),old=avgD(addDays(today,-42),addDays(today,-15)),trend=rec&&old?Math.min(1.25,Math.max(0.8,rec/old)):1;
  let up=0,top=null;(typeof occList==='function'?occList(today,addDays(today,days)):[]).forEach(o=>{const u=OCC_UP[o.kind]||0;if(u>up){up=u;top=o}});
  const why=[];if(Math.abs(trend-1)>=0.03)why.push(t('sf_trend',{p:(trend>1?'+':'')+Math.round((trend-1)*100)}));if(top)why.push(t('sf_occ',{n:top.name,d:dayDiff(today,top.date),p:Math.round(up*100)}));
  return{f:Math.round(trend*(1+up)*100)/100,why:why.join(' · ')}}
/* the branch supply order forecast, scaled */
if(typeof forecastBranch==='function'){const _fb=forecastBranch;forecastBranch=function(b){const fc=_fb(b);if(!fc||!fc.ready)return fc;const F=sfFactor(b,fc.cycle||7);if(F.f===1)return Object.assign({},fc,{factor:1,why:''});
  const items=fc.items.map(x=>Object.assign({},x,{f:roundQty(x.id,x.f*F.f)})).filter(x=>x.f>0),map={};items.forEach(x=>map[x.id]=x);return Object.assign({},fc,{items,map,factor:F.f,why:F.why})}}
if(typeof fcCard==='function'){const _fc=fcCard;fcCard=function(fc){const h=_fc(fc);if(!fc||!fc.why)return h;const i=h.lastIndexOf('</div>');return h.slice(0,i)+`<div class="hint" style="margin-top:4px">${esc(t('sf_adj',{f:Math.round((fc.factor-1)*100)}))}: ${esc(fc.why)}</div>`+h.slice(i)}}
/* a branch's average week of kitchen products over the last 4 weeks */
function ckWeekly(branch){const since=addDays(dayKey(Date.now()),-28),m={};(S.ckOrders||[]).filter(o=>(!branch||o.branch===branch)&&(o.status==='sent'||o.status==='received')&&String(o.sentAt||o.at).slice(0,10)>=since)
  .forEach(o=>(o.lines||[]).forEach(l=>{const q=l.recv!=null?+l.recv:+l.sent||0;m[l.item]=(m[l.item]||0)+q}));Object.keys(m).forEach(k=>m[k]=m[k]/4);return m}
const ckRound=q=>Math.ceil(q*2)/2;
function ckSugOrder(){const W=ckWeekly(S.branch),F=sfFactor(S.branch,7);return{lines:ckProds().filter(p=>W[p.id]>0).map(p=>({item:p.id,qty:String(ckRound(W[p.id]*F.f))})),F}}
function ckSugProd(){const W=ckWeekly(''),F=sfFactor('',7),wait={};(S.ckOrders||[]).filter(o=>o.status==='req').forEach(o=>(o.lines||[]).forEach(l=>wait[l.item]=(wait[l.item]||0)+(+l.qty||0)));
  return{F,rows:ckProds().map(p=>{const need=Math.max(0,(wait[p.id]||0)+(W[p.id]||0)*F.f-ckQ(p.id)),y=+p.yield||0;return{p,wait:wait[p.id]||0,week:(W[p.id]||0)*F.f,have:ckQ(p.id),need,n:y?Math.ceil(need/y-1e-9):0}}).filter(x=>x.n>0)}}
if(typeof ckSheet==='function'){const _cs=ckSheet;ckSheet=function(){const h=_cs(),o=S.ckOpen;if(!o||o.k!=='ord'||o.id!=='new'||S.role!=='branch')return h;
  const i=h.indexOf('<div class="st-lines">');return i<0?h:h.slice(0,i)+`<div class="row" style="gap:6px;margin-bottom:6px"><button class="btn btn-navy rp-btn" data-act="ckSugFill">${t('sf_fill')}</button></div>`+h.slice(i)}}
if(typeof ckProdView==='function'){const _pv=ckProdView;ckProdView=function(){const h=_pv();if(S.role!=='central')return h;const R=ckSugProd();if(!R.rows.length)return h;
  const box=`<div class="rp-sec"><h3>${t('sf_prodT')}</h3><p class="hint">${esc(t('sf_prodHint'))}${R.F.why?' · '+esc(R.F.why):''}</p><div class="scroll"><table class="tbl"><thead><tr><th>${t('kc_product')}</th><th>${t('sf_wait')}</th><th>${t('sf_week')}</th><th>${t('kc_avail')}</th><th>${t('kc_batches')}</th><th></th></tr></thead><tbody>
    ${R.rows.map(x=>`<tr><td>${esc(x.p.name)}</td><td class="n">${esc(invFmt(x.wait))}</td><td class="n">${esc(invFmt(Math.round(x.week*10)/10))}</td><td class="n">${esc(invFmt(x.have))}</td><td class="n"><b>${x.n}</b></td><td><button class="btn btn-ghost rp-btn" data-act="ckSugBatch" data-id="${esc(x.p.id)}" data-n="${x.n}">${t('kc_produce')}</button></td></tr>`).join('')}</tbody></table></div></div>`;
  const i=h.indexOf('<div class="list">');return i<0?h+box:h.slice(0,i)+box+h.slice(i)}}

/* ---------- branch profit: the kitchen's products cost the branch that received them ---------- */
if(typeof pnlCalc==='function'){const _pc=pnlCalc;pnlCalc=function(from,to){const R=_pc(from,to),inP=d=>R.months.includes(String(d||'').slice(0,7));let add=0;
  (S.ckOrders||[]).filter(o=>(o.status==='sent'||o.status==='received')&&inP(o.sentAt||o.at)).forEach(o=>{const x=R.P[o.branch];if(!x)return;const c=(o.lines||[]).reduce((s0,l)=>s0+(+l.sent||0)*(+l.cost||0),0);x.cogsGoods+=c;x.cogs+=c;x.gross-=c;x.net-=c;add+=c});
  if(add){R.C.cogsGoods+=add;R.C.cogs+=add;R.C.gross-=add;R.C.net-=add}return R}}
function brProfitCalc(from,to){const R0=pnlCalc(from,to),R=typeof pnlAllocate==='function'?pnlAllocate(R0):R0,days=dayDiff(from+'-01',to+'-'+String(daysInMonth(to)).padStart(2,'0'))+1;
  const rows=S.branches.filter(b=>R.P[b]).map(b=>{const x=R.P[b],exp=x.exp||{},sum=o=>Object.values(o||{}).reduce((s0,v)=>s0+v,0);
    const cogs=x.cogsGoods+x.cogsCash,rev=x.sales+x.otherInc,gross=rev-cogs,deliv=exp.delivery||0,rent=(exp.rent||0)+(exp.staffHousing||0),people=x.pay+x.gosi+x.eos,other=sum(exp)-deliv-rent,opex=people+rent+deliv+other+x.dep,net=gross-opex;
    const variable=cogs+deliv,fixed=opex-deliv,cm=x.sales>0?1-variable/x.sales:0,be=cm>0?fixed/cm:null;
    return{b,sales:x.sales,rev,cogs,gross,gp:rev?gross/rev*100:0,pay:x.pay,gosi:x.gosi,eos:x.eos,rent,deliv,other,dep:x.dep,net,np:rev?net/rev*100:0,be,beDay:be!=null?be/days:null,day:x.sales/days,cover:be?x.sales/be*100:null}});
  return{rows,days,from,to}}
function brProfitView(){const def=monthKey(fromKey(addDays(monthKey(Date.now())+'-01',-1))),from=S.bpFrom||def,to=S.bpTo&&S.bpTo>=from?S.bpTo:from,R=brProfitCalc(from,to);
  const T=R.rows.reduce((a,x)=>{for(const k of ['sales','rev','cogs','gross','pay','gosi','eos','rent','deliv','other','dep','net'])a[k]=(a[k]||0)+x[k];return a},{});
  const col=(l,f,cls)=>`<tr${cls?` class="${cls}"`:''}><td>${esc(t(l))}</td>${R.rows.map(x=>`<td class="n${typeof f(x)==='number'&&f(x)<0?' mis':''}">${f(x)==null?'—':typeof f(x)==='string'?f(x):sar(Math.round(f(x)))}</td>`).join('')}<td class="n"><b>${f(T)==null?'—':typeof f(T)==='string'?f(T):sar(Math.round(f(T)))}</b></td></tr>`;
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_brProfit')}</h2><div class="row" style="gap:6px"><input class="field" type="month" id="bpFrom" value="${esc(from)}" style="width:auto"><span>←</span><input class="field" type="month" id="bpTo" value="${esc(to)}" style="width:auto"><button class="btn btn-ghost rp-btn" data-act="bpPrint">${t('fm_print')}</button></div></div>
  <p class="hint">${esc(t('bp_hint'))}</p>
  ${R.rows.length?`<div class="stats">${R.rows.slice().sort((a,c)=>c.net-a.net).map(x=>kpi(x.b,sar(Math.round(x.net))+' '+t('sar')+` <span class="hint ${x.net<0?'mis':''}">(${sar2(x.np)}%)</span>`,x.net<0?'warn':'')).join('')}</div>
  <div class="scroll" id="bpTbl"><table class="tbl fn-tbl"><thead><tr><th></th>${R.rows.map(x=>`<th>${esc(x.b)}</th>`).join('')}<th>${t('pr_total')}</th></tr></thead><tbody>
    ${col('bp_sales',x=>x.rev)}${col('bp_cogs',x=>-x.cogs)}${col('bp_gross',x=>x.gross,'tot')}${col('bp_gp',x=>x.rev?sar2(x.gross/x.rev*100)+'%':'—')}
    ${col('bp_pay',x=>-x.pay)}${col('bp_gosi',x=>-x.gosi)}${col('bp_eos',x=>-x.eos)}${col('bp_rent',x=>-x.rent)}${col('bp_deliv',x=>-x.deliv)}${col('bp_other',x=>-x.other)}${col('bp_dep',x=>-x.dep)}
    ${col('bp_net',x=>x.net,'tot')}${col('bp_np',x=>x.rev?sar2(x.net/x.rev*100)+'%':'—')}
    ${col('bp_be',x=>x.be==null?null:x.be)}${col('bp_beDay',x=>x.beDay==null?null:x.beDay)}${col('bp_day',x=>x.day)}${col('bp_cover',x=>x.cover==null?null:sar2(x.cover)+'%')}</tbody></table></div>`:`<div class="empty">${esc(t('kc_noData'))}</div>`}`}

/* ---------- the general manager's weekly report ---------- */
const wkStartOf=d=>{const x=fromKey(d);x.setDate(x.getDate()-x.getDay());return dayKey(x)};
function weekData(ws){const we=addDays(ws,6),today=dayKey(Date.now()),end=we<today?we:today,pws=addDays(ws,-7),pwe=addDays(ws,-1),inW=(d,a,b)=>{d=String(d||'').slice(0,10);return d>=a&&d<=b};
  const salesOf=(b,a,z)=>(S.sales||[]).filter(r=>r.branch===b&&inW(r.date,a,z)).reduce((s0,r)=>s0+(+r.sales||0),0);
  const tgt=b=>{let s=0;for(let d=ws;d<=we;d=addDays(d,1)){const mk=d.slice(0,7),tg=typeof tgFor==='function'?tgFor(b,mk):{};s+=(+tg.sales||0)/daysInMonth(mk)}return s};
  const cost=id=>typeof unitCostOf==='function'?unitCostOf(id):(+itemCost(id)||0);
  const rows=S.branches.map(b=>{const s=salesOf(b,ws,end),p=salesOf(b,pws,pwe),tg=tgt(b),
      waste=(S.bmoves||[]).filter(m=>m.branch===b&&m.kind==='waste'&&inW(m.at,ws,end)).reduce((s0,m)=>s0+Math.abs(+m.qty||0)*cost(m.item),0),
      goods=(S.orders||[]).filter(o=>o.branch===b&&o.kind!=='return'&&['shipped','received'].includes(o.status)&&inW(o.shippedAt,ws,end)).reduce((s0,o)=>s0+(o.lines||[]).reduce((a,l)=>a+(+l.sent||0)*(+l.cost||itemCost(l.id)),0),0)
        +(S.ckOrders||[]).filter(o=>o.branch===b&&(o.status==='sent'||o.status==='received')&&inW(o.sentAt,ws,end)).reduce((s0,o)=>s0+(+o.total||0),0);
    let late=0,absent=0;if(typeof atPeople==='function'&&typeof atDay==='function'&&(S.att||[]).length)atPeople(b).forEach(pp=>{for(let d=ws;d<=end;d=addDays(d,1)){const x=atDay(pp,d);if(x.st==='absent')absent++;if(x.st==='present'&&x.late)late++}});
    const net=s/(1+VAT_RATE/100);return{b,s,p,tg,ach:tg?s/tg*100:null,chg:p?(s-p)/p*100:null,waste,goods,cogsPct:net?goods/net*100:null,late,absent}});
  const big=[...(S.supInv||[]).filter(i=>inW(i.date,ws,end)).map(i=>({who:i.supplier,amt:+i.amount||0,ref:i.number||'',d:i.date})),
    ...(S.expenses||[]).filter(e=>inW(e.date,ws,end)&&e.kind!=='income').map(e=>({who:e.payee||t('ec_'+(e.cat||'other')),amt:+e.amount||0,ref:e.place||'',d:e.date}))].filter(x=>x.amt>=1000).sort((a,c)=>c.amt-a.amt).slice(0,8);
  let alerts=[];try{alerts=typeof morningData==='function'?(morningData().items||[]):[]}catch(e){}
  const ranked=rows.filter(r=>r.s>0).sort((a,c)=>(c.ach??c.chg??0)-(a.ach??a.chg??0));
  return{ws,we,end,rows,big,alerts,best:ranked[0],worst:ranked.length>1?ranked[ranked.length-1]:null}}
function weekHtml(W){const pc=v=>v==null?'—':(v>0?'+':'')+sar2(v)+'%',T=W.rows.reduce((a,r)=>{a.s+=r.s;a.p+=r.p;a.tg+=r.tg;a.waste+=r.waste;a.goods+=r.goods;a.late+=r.late;a.absent+=r.absent;return a},{s:0,p:0,tg:0,waste:0,goods:0,late:0,absent:0});
  const tn=T.s/(1+VAT_RATE/100);
  return`<h3>${t('wk_sales')}</h3><div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('r_branch')}</th><th>${t('wk_s')}</th><th>${t('wk_tg')}</th><th>${t('wk_ach')}</th><th>${t('wk_vsPrev')}</th><th>${t('wk_waste')}</th><th>${t('wk_cogs')}</th><th>${t('wk_late')}</th><th>${t('wk_absent')}</th></tr></thead><tbody>
    ${W.rows.map(r=>`<tr><td><b>${esc(r.b)}</b></td><td class="n">${sar(Math.round(r.s))}</td><td class="n">${r.tg?sar(Math.round(r.tg)):'—'}</td><td class="n ${r.ach!=null&&r.ach<90?'mis':''}">${r.ach==null?'—':sar2(r.ach)+'%'}</td><td class="n ${r.chg!=null&&r.chg<0?'mis':''}">${pc(r.chg)}</td><td class="n">${sar(Math.round(r.waste))}</td><td class="n">${r.cogsPct==null?'—':sar2(r.cogsPct)+'%'}</td><td class="n">${r.late||'—'}</td><td class="n">${r.absent||'—'}</td></tr>`).join('')}
    <tr class="tot"><td><b>${t('pr_total')}</b></td><td class="n"><b>${sar(Math.round(T.s))}</b></td><td class="n">${T.tg?sar(Math.round(T.tg)):'—'}</td><td class="n">${T.tg?sar2(T.s/T.tg*100)+'%':'—'}</td><td class="n">${T.p?pc((T.s-T.p)/T.p*100):'—'}</td><td class="n">${sar(Math.round(T.waste))}</td><td class="n">${tn?sar2(T.goods/tn*100)+'%':'—'}</td><td class="n">${T.late||'—'}</td><td class="n">${T.absent||'—'}</td></tr></tbody></table></div>
  <h3>${t('wk_big')}</h3>${W.big.length?`<div class="scroll"><table class="tbl"><thead><tr><th>${t('sl_day')}</th><th>${t('wk_who')}</th><th>${t('wk_ref')}</th><th>${t('wk_amt')}</th></tr></thead><tbody>${W.big.map(x=>`<tr><td>${esc(dateLabel(x.d))}</td><td>${esc(x.who||'')}</td><td>${esc(x.ref||'')}</td><td class="n">${sar(Math.round(x.amt))}</td></tr>`).join('')}</tbody></table></div>`:`<p class="hint">${esc(t('wk_noBig'))}</p>`}
  <h3>${t('wk_alerts')}</h3>${W.alerts.length?`<ul>${W.alerts.map(a=>`<li>${esc(t(a.key,{n:a.n}))} <b class="num">${a.n}</b></li>`).join('')}</ul>`:`<p class="hint">${esc(t('home_ok'))}</p>`}`}
function weekRepView(){const ws=S.wkStart||wkStartOf(dayKey(Date.now())),W=weekData(ws);
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_weekRep')}</h2><div class="row" style="gap:6px"><button class="btn btn-ghost rp-btn" data-act="wkShift" data-n="-7">‹ ${t('wk_prev')}</button><b>${esc(dateLabel(W.ws))} – ${esc(dateLabel(W.we))}</b><button class="btn btn-ghost rp-btn" data-act="wkShift" data-n="7" ${addDays(ws,7)>dayKey(Date.now())?'disabled':''}>${t('wk_next')} ›</button><button class="btn btn-ghost rp-btn" data-act="wkPrint">${t('fm_print')}</button></div></div>
  ${W.end<W.we?`<p class="hint">${esc(t('wk_partial',{d:dateLabel(W.end)}))}</p>`:''}
  <div class="stats">${W.best?kpi(t('wk_best'),esc(W.best.b)+(W.best.ach!=null?' · '+sar2(W.best.ach)+'%':'')):''}${W.worst?kpi(t('wk_worst'),esc(W.worst.b)+(W.worst.ach!=null?' · '+sar2(W.worst.ach)+'%':''),'warn'):''}</div>
  <div class="rp-sec">${weekHtml(W)}</div>`}

/* ---------- actions ---------- */
Object.assign(A,{
  ckSugFill(){const R=ckSugOrder();if(!R.lines.length){toast(t('sf_none'));return}S.kcDraft.lines=R.lines;render();toast(t('sf_filled',{n:R.lines.length})+(R.F.why?' — '+R.F.why:''))},
  ckSugBatch(el){A.ckOpen({dataset:{k:'batch',id:'new'}});S.kcDraft.item=el.dataset.id;S.kcDraft.n=el.dataset.n;render()},
  wkShift(el){const ws=addDays(S.wkStart||wkStartOf(dayKey(Date.now())),+el.dataset.n);if(ws>dayKey(Date.now()))return;S.wkStart=ws;render()},
  wkPrint(){const W=weekData(S.wkStart||wkStartOf(dayKey(Date.now())));printDoc('التقرير الأسبوعي للمدير العام','Weekly report',esc(W.ws)+' – '+esc(W.we),
    `${W.best?`<div class="para">أعلى فرع / Best: <b>${esc(W.best.b)}</b>${W.worst?' — أدنى فرع / Weakest: <b>'+esc(W.worst.b)+'</b>':''}</div>`:''}${weekHtml(W)}`,[['المدير العام / General manager','']],window.open('','_blank'))},
  bpPrint(){const el=document.getElementById('bpTbl');if(!el)return;printDoc('ربحية الفروع','Branch profit',esc(S.bpFrom||'')+' – '+esc(S.bpTo||S.bpFrom||''),el.innerHTML,[['المالية / Finance',''],['المدير العام / General manager','']],window.open('','_blank'))}
});
document.addEventListener('change',ev=>{const el=ev.target;if(!el)return;if(el.id==='bpFrom'&&/^\d{4}-\d{2}$/.test(el.value)){S.bpFrom=el.value;if(!S.bpTo||S.bpTo<el.value)S.bpTo=el.value;render()}if(el.id==='bpTo'&&/^\d{4}-\d{2}$/.test(el.value)){S.bpTo=el.value;render()}});

/* ---------- data: the general manager's report and the branch profit read a little more ---------- */
function insLoadDemo(){if(S.role!=='dash')return;S.expenses=MEM('expenses');S.payroll=MEM('payroll');S.supInv=MEM('supInvoices');S.bmoves=MEM('bmoves');S.att=MEM('att');S.staff=MEM('staff');S.shifts=MEM('shifts');S.excuses=MEM('excuses');S.advances=MEM('advances');S.orders=S.orders&&S.orders.length?S.orders:MEM('orders')}
function insStart(u,onErr){if(S.role!=='dash')return;const since=(()=>{const d=new Date();d.setMonth(d.getMonth()-4);return dayKey(d)})(),list=(q,key)=>u.push(q.onSnapshot(s=>{S[key]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  list(db.collection('expenses'),'expenses');list(db.collection('payroll'),'payroll');list(db.collection('supInvoices'),'supInv');list(db.collection('assets'),'assets');list(db.collection('advances'),'advances');
  list(db.collection('bmoves').where('at','>=',since),'bmoves');list(db.collection('att').where('date','>=',since),'att');list(db.collection('staff'),'staff');list(db.collection('shifts').where('week','>=',since),'shifts');list(db.collection('excuses'),'excuses');
  u.push(db.doc('config/finance').onSnapshot(s=>{S.finCfg=s.exists?s.data():{};render()},onErr))}
EXT.tabs.push({k:'weekRep',l:'tab_weekRep',roles:['dash'],view:weekRepView},
  {k:'brProfit',l:'tab_brProfit',roles:['dash','finance'],g:'rep',view:brProfitView});
if(typeof NAV_MAP!=='undefined')NAV_MAP.finance.brProfit='rep';
if(typeof NAV_ICON!=='undefined')Object.assign(NAV_ICON,{weekRep:'fileText',brProfit:'pie'});
if(typeof CK_READ!=='undefined'&&!CK_READ.includes('dash'))CK_READ.push('dash');

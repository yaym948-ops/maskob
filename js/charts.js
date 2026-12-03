/* Maskob — charts on top of the pages that hold numbers over time or across branches (2026-12).
   Monthly figures show the last 12 months, daily figures the last 30 days; hovering or touching a point shows the
   exact number. One chart helper for the whole app: a smooth line with a soft shaded area (one series), smooth lines
   for two or three series (one axis), columns with rounded tops, horizontal bars for comparing branches, suppliers or
   groups. Above each chart a headline figure with its change against the previous period (▲ / ▼).
   On opening a page the chart draws itself once (columns rise, the line draws, about half a second); not again while
   the page stays open, and never for people who ask the system for reduced motion.
   Colours (validated for colour-blind separation): navy, orange, aqua; their dark-mode steps are in app.css
   (--c1..--c3). Every value is also in the page's table. Loaded before bmerge.js, so the chips of a merged page stay
   above the chart. */
const CH_W=480,CH_H=200,CH_T=12,CH_B=24,CH_L=46,CH_R=8;
let chUid=0;
const chSer=i=>'var(--c'+(i+1)+')';
const chMoney=v=>sar(Math.round(v))+' '+t('sar');
const chNum=v=>sar(Math.round(v));
const chAx=v=>{const a=Math.abs(v);return a>=1e6?(Math.round(v/1e5)/10)+'M':a>=1e4?Math.round(v/1e3)+'K':a>=1e3?(Math.round(v/100)/10)+'K':String(Math.round(v))};
const chTip=(h,rows)=>` data-tip-h="${esc(h)}" data-tip="${esc(JSON.stringify(rows))}" tabindex="0"`;
function chNice(max){if(!(max>0))return 1;const p=Math.pow(10,Math.floor(Math.log10(max))),n=max/p;return(n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p}
/* the headline: a figure, its change against the period before (pct), what it is (cap) and against what (vs).
   inv: a rise is bad news (costs); flat: a rise is neither good nor bad (payroll) */
function chHead(cur,prev,cap,vs,o){o=o||{};const f=o.fmt||chMoney;const pct=prev?((cur-prev)/Math.abs(prev))*100:null;return{v:f(cur),cap,vs,pct:isFinite(pct)?pct:null,inv:o.inv,flat:o.flat}}
function chHeadHtml(h){if(!h)return'';let d='';
  if(h.pct!=null){const up=h.pct>=0,cls=h.flat||Math.abs(h.pct)<0.05?'eq':(up!==!!h.inv?'up':'dn');
    d=`<span class="chx-kd ${cls}"><span aria-hidden="true">${up?'▲':'▼'}</span> ${esc(Math.abs(h.pct).toFixed(1))}%</span>${h.vs?`<span class="chx-kc">${esc(h.vs)}</span>`:''}`}
  return`<div class="chx-k"><span class="chx-kv num">${esc(h.v)}</span>${d}${h.cap?`<span class="chx-kp">${esc(h.cap)}</span>`:''}</div>`}
/* a smooth curve through the points that never overshoots them (monotone cubic) */
function chCurve(P){const n=P.length;if(n<2)return n?`M${P[0][0]},${P[0][1]}`:'';const d=[],m=[];
  for(let i=0;i<n-1;i++)d.push((P[i+1][1]-P[i][1])/(P[i+1][0]-P[i][0]));
  m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:(d[i-1]+d[i])/2;
  for(let i=0;i<n-1;i++){if(!d[i]){m[i]=m[i+1]=0;continue}const a=m[i]/d[i],b=m[i+1]/d[i],s=a*a+b*b;if(s>9){const k=3/Math.sqrt(s);m[i]=k*a*d[i];m[i+1]=k*b*d[i]}}
  const r=v=>Math.round(v*10)/10;let p=`M${r(P[0][0])},${r(P[0][1])}`;
  for(let i=0;i<n-1;i++){const h=(P[i+1][0]-P[i][0])/3;p+=`C${r(P[i][0]+h)},${r(P[i][1]+m[i]*h)} ${r(P[i+1][0]-h)},${r(P[i+1][1]-m[i+1]*h)} ${r(P[i+1][0])},${r(P[i+1][1])}`}return p}
/* over time: x = labels, series = [{n, v:[...]}]. kind: 'col' (columns, the default for one series), 'area' (one smooth
   line with a shaded area under it) or 'line'; two or three series are always lines. hl: the point/column in orange */
function chTime(o){const S0=o.series.filter(s=>s.v.some(v=>v));if(!S0.length)return'';const xs=o.x,n=xs.length,u=++chUid;
  const kind=S0.length>1?'line':o.kind==='line'||o.kind==='area'?o.kind:'col',line=kind!=='col';
  const all=S0.flatMap(s=>s.v),lo=Math.min(0,...all),hi=chNice(Math.max(0,...all)*1.05)||1,lo2=lo<0?-chNice(-lo*1.05):0;
  const cw=(CH_W-CH_L-CH_R)/n,ch=CH_H-CH_T-CH_B,y=v=>CH_T+ch-((v-lo2)/(hi-lo2))*ch,x=i=>CH_L+cw*i+cw/2,f=o.fmt||chMoney;
  let g=`<defs><linearGradient id="chA${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--c1);stop-opacity:.26"/><stop offset="1" style="stop-color:var(--c1);stop-opacity:0"/></linearGradient>`+
    `<linearGradient id="chC${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--c1)"/><stop offset="1" style="stop-color:var(--c1);stop-opacity:.62"/></linearGradient>`+
    `<linearGradient id="chH${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--c2)"/><stop offset="1" style="stop-color:var(--c2);stop-opacity:.62"/></linearGradient></defs>`;
  for(let k=0;k<=4;k++){const v=lo2+(hi-lo2)*k/4,yy=y(v);g+=`<line x1="${CH_L}" x2="${CH_W-CH_R}" y1="${yy}" y2="${yy}" class="ch-grid${v===0?' ch-base':''}"/><text x="${CH_L-8}" y="${yy+4}" class="ch-ax" text-anchor="end">${esc(chAx(v))}</text>`}
  const every=Math.ceil(n/(o.ticks||8));xs.forEach((l,i)=>{if(i%every===0||i===n-1)g+=`<text x="${x(i)}" y="${CH_H-6}" class="ch-ax" text-anchor="middle">${esc(l)}</text>`});
  const ys=S0.map(s=>s.v.map(v=>Math.round(y(v)*10)/10));
  /* partial: the last point is a period still running, joined by a dashed segment so a low figure doesn't read as a fall */
  if(line){const pt=o.partial&&n>2;S0.forEach((s,si)=>{const P=s.v.map((v,i)=>[x(i),ys[si][i]]),c=chCurve(pt?P.slice(0,-1):P),last=P[n-1],sw=kind==='area'?2.5:2;
      if(kind==='area'){const b=Math.round(y(Math.max(0,lo2))*10)/10;g+=`<path d="${c}${pt?`L${last[0]},${last[1]}`:''}L${Math.round(x(n-1)*10)/10},${b}L${Math.round(x(0)*10)/10},${b}Z" fill="url(#chA${u})" class="ch-area"/>`}
      g+=`<path d="${c}" pathLength="1" fill="none" stroke="${chSer(si)}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" class="ch-ln"/>`;
      if(pt)g+=`<path d="M${P[n-2][0]},${P[n-2][1]}L${last[0]},${last[1]}" fill="none" stroke="${chSer(si)}" stroke-width="${sw}" stroke-dasharray="3 4" stroke-linecap="round" class="ch-lnp"/>`});
    if(kind==='area'&&o.hl!=null&&S0[0].v[o.hl]!=null)g+=`<circle cx="${x(o.hl)}" cy="${ys[0][o.hl]}" r="4.5" fill="var(--c2)" stroke="var(--card)" stroke-width="2" class="ch-pt"/>`}
  else{const bw=Math.max(3,Math.min(24,cw*.62));S0[0].v.forEach((v,i)=>{const y0=y(0),yv=y(v),h=Math.max(v?2:0,Math.abs(y0-yv)),top=v>=0?y0-h:y0;
      g+=`<path d="${chBarPath(x(i)-bw/2,top,bw,h,v>=0)}" fill="url(#${o.hl===i?'chH':'chC'}${u})" class="ch-col${v<0?' ch-neg':''}" style="--d:${i}"/>`})}
  /* hit columns: the whole height of each x, so the pointer only has to be near the date */
  xs.forEach((l,i)=>{g+=`<rect x="${CH_L+cw*i}" y="${CH_T}" width="${cw}" height="${ch}" class="ch-hit"${line?` data-ys="${ys.map(a=>a[i]).join(',')}"`:''}${chTip(o.xFull?o.xFull[i]:l,S0.map((s,si)=>[s.n,f(s.v[i]),si]))}/>`});
  g+=`<line class="ch-cross" x1="0" x2="0" y1="${CH_T}" y2="${CH_T+ch}" visibility="hidden"/>`;
  if(line)S0.forEach((s,si)=>{g+=`<circle class="ch-dot" r="4.5" cx="0" cy="0" fill="${chSer(si)}" stroke="var(--card)" stroke-width="2" visibility="hidden"/>`});
  return chBox(o.title,`<svg viewBox="0 0 ${CH_W} ${CH_H}" class="chx-svg" role="img" aria-label="${esc(o.title)}">${g}</svg>`,S0.length>1?S0.map(s=>s.n):null,o.note,o.head)}
/* a column with its data end rounded (5px) and its baseline end square */
function chBarPath(x,y,w,h,up){const r=Math.min(5,w/2,h);if(!(h>0))return'';
  return up?`M${x},${y+h}V${y+r}Q${x},${y} ${x+r},${y}H${x+w-r}Q${x+w},${y} ${x+w},${y+r}V${y+h}Z`:`M${x},${y}V${y+h-r}Q${x},${y+h} ${x+r},${y+h}H${x+w-r}Q${x+w},${y+h} ${x+w},${y+h-r}V${y}Z`}
/* horizontal bars, biggest first: items = [{l, v}] (negative values point the other way, in orange) */
function chBars(o){let L=o.items.filter(x=>x.v);if(!L.length)return'';L=L.sort((a,b)=>b.v-a.v);const max=o.max||10;
  if(L.length>max){const rest=L.slice(max-1).reduce((s0,x)=>s0+x.v,0);L=L.slice(0,max-1).concat([{l:t('ch_other'),v:rest}])}
  const f=o.fmt||chMoney,hi=Math.max(0,...L.map(x=>x.v)),lo=Math.min(0,...L.map(x=>x.v)),span=(hi-lo)||1,z=-lo/span*100;
  const rows=L.map((x,i)=>{const w=Math.abs(x.v)/span*100,st=x.v>=0?`inset-inline-start:${z}%;width:${w}%`:`inset-inline-start:${z-w}%;width:${w}%`;
    return`<div class="chb-row"${chTip(x.l,[[o.title,f(x.v),x.v<0?1:0]])}><span class="chb-l">${esc(x.l)}</span><span class="chb-track"><i class="chb-bar${x.v<0?' neg':''}" style="${st};--d:${i}"></i></span><span class="chb-v num">${esc(f(x.v))}</span></div>`}).join('');
  const head=o.total?chHead(L.reduce((s0,x)=>s0+x.v,0),null,o.total,'',{fmt:f}):null;
  return chBox(o.title,`<div class="chb">${rows}</div>`,null,o.note,head)}
function chBox(title,body,legend,note,head){const svg=body.startsWith('<svg');return`<div class="chx${svg?' chx-wide':''}"><div class="chx-h"><b class="chx-t">${esc(title)}</b>${legend?`<span class="chx-lg">${legend.map((n,i)=>`<span><i style="background:${chSer(i)}"></i>${esc(n)}</span>`).join('')}</span>`:''}</div>${chHeadHtml(head)}<div class="chx-b"${svg?' dir="ltr"':''}>${body}</div>${note?`<div class="hint">${esc(note)}</div>`:''}</div>`}
/* the tooltip: one box, filled with textContent (names come from data); on lines a dot follows the pointer */
(function(){let tip=null;const hide=()=>{if(tip)tip.hidden=true;document.querySelectorAll('.ch-cross,.ch-dot').forEach(l=>l.setAttribute('visibility','hidden'));document.querySelectorAll('.chb-row.on').forEach(r=>r.classList.remove('on'))};
  const show=(el,cx,cy)=>{if(!tip){tip=document.createElement('div');tip.className='ch-tip';tip.setAttribute('role','tooltip');document.body.appendChild(tip)}
    hide();tip.textContent='';const h=document.createElement('div');h.className='ch-tip-h';h.textContent=el.getAttribute('data-tip-h')||'';tip.appendChild(h);
    let rows=[];try{rows=JSON.parse(el.getAttribute('data-tip')||'[]')}catch(e){}
    rows.forEach(([n,v,si])=>{const r=document.createElement('div');r.className='ch-tip-r';const k=document.createElement('i');k.style.background=chSer(si||0);const b=document.createElement('b');b.textContent=v;const s=document.createElement('span');s.textContent=n;r.append(k,b,s);tip.appendChild(r)});
    tip.hidden=false;const W=tip.offsetWidth,H=tip.offsetHeight;tip.style.left=Math.max(6,Math.min(window.innerWidth-W-6,cx-W/2))+'px';tip.style.top=Math.max(6,cy-H-14)+'px';
    if(el.classList.contains('ch-hit')){const svg=el.ownerSVGElement,cr=svg&&svg.querySelector('.ch-cross');const xm=+el.getAttribute('x')+(+el.getAttribute('width'))/2;
      if(cr){cr.setAttribute('x1',xm);cr.setAttribute('x2',xm);cr.setAttribute('visibility','visible')}
      const ys=(el.getAttribute('data-ys')||'').split(',').filter(Boolean);if(svg&&ys.length)svg.querySelectorAll('.ch-dot').forEach((d,i)=>{if(ys[i]==null)return;d.setAttribute('cx',xm);d.setAttribute('cy',ys[i]);d.setAttribute('visibility','visible')})}
    else el.classList.add('on')};
  const at=ev=>{const el=ev.target&&ev.target.closest&&ev.target.closest('[data-tip]');if(!el){if(tip&&!tip.hidden)hide();return}show(el,ev.clientX,ev.clientY)};
  document.addEventListener('pointermove',at,{passive:true});document.addEventListener('pointerdown',at,{passive:true});
  document.addEventListener('focusin',ev=>{const el=ev.target&&ev.target.closest&&ev.target.closest('[data-tip]');if(el){const r=el.getBoundingClientRect();show(el,r.left+r.width/2,r.top)}});
  document.addEventListener('focusout',hide);window.addEventListener('scroll',hide,{passive:true})})();

/* ---------- the numbers behind the charts (kept for a minute per set of data) ---------- */
const chMemo=(()=>{let stamp='',m={};return(k,fn)=>{const s=[dayKey(Date.now()),LANG,(S.sales||[]).length,(S.expenses||[]).length,(S.payroll||[]).length,(S.emps||[]).length,(S.supInv||[]).length,S.bsMonth||'',S.bpFrom||'',S.bpTo||''].join('|');
  if(s!==stamp){stamp=s;m={}}if(!(k in m))m[k]=fn();return m[k]}})();
const chMonths=()=>{const now=new Date(),L=[];for(let i=11;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1);L.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'))}return L};
const chDays=()=>{const L=[],today=dayKey(Date.now());for(let i=29;i>=0;i--)L.push(addDays(today,-i));return L};
const chML=mk=>{try{return new Date(mk+'-15').toLocaleDateString(LOCALE[LANG]||'en-GB',{month:'short'})}catch(e){return mk.slice(5)}};
const chMLong=mk=>{try{return new Date(mk+'-15').toLocaleDateString(LOCALE[LANG]||'en-GB',{month:'long',year:'numeric'})}catch(e){return mk}};
const chMName=mk=>{try{return new Date(mk+'-15').toLocaleDateString(LOCALE[LANG]||'en-GB',{month:'long'})}catch(e){return mk.slice(5)}};
/* the last full month against the one before it (the current month is still running) */
const chHeadM=(M,v,o)=>chHead(v[10],v[9],chMLong(M[10]),t('ch_vs',{p:chMName(M[9])}),o);
const chDL=d=>String(+d.slice(8));
const chDLong=d=>{try{return new Date(d+'T12:00:00').toLocaleDateString(LOCALE[LANG]||'en-GB',{weekday:'short',day:'numeric',month:'short'})}catch(e){return d}};
const chSalesBy=(key,br)=>(S.sales||[]).reduce((m,r)=>{if(br&&r.branch!==br)return m;const k=key(r.date);if(k)m[k]=(m[k]||0)+(+r.sales||0);return m},{});
function chSalesMonths(br){const M=chMonths(),by=chMemo('sm|'+(br||''),()=>chSalesBy(d=>String(d||'').slice(0,7),br)),v=M.map(m=>by[m]||0);
  return chTime({title:t('ch_salesM'),x:M.map(chML),xFull:M.map(chMLong),kind:'area',partial:true,series:[{n:t('ch_sales'),v}],hl:11,head:chHeadM(M,v),note:t('ch_partialL')})}
function chSalesDays(br){const D=chDays(),by=chMemo('sd|'+(br||''),()=>chSalesBy(d=>String(d||'').slice(0,10),br)),v=D.map(d=>by[d]||0),sum=(a,b)=>v.slice(a,b).reduce((s0,x)=>s0+x,0);
  /* the last seven full days (today is still running) against the seven before them */
  return chTime({title:t('ch_salesD'),x:D.map(chDL),xFull:D.map(chDLong),kind:'area',partial:true,series:[{n:t('ch_sales'),v}],hl:29,ticks:10,head:chHead(sum(22,29),sum(15,22),t('ch_last7'),t('ch_vsW')),note:t('ch_todayL')})}
function chSalesBranches(){const mk=monthKey(Date.now()),by=chMemo('sb',()=>(S.sales||[]).filter(r=>String(r.date).startsWith(mk)).reduce((m,r)=>{m[r.branch]=(m[r.branch]||0)+(+r.sales||0);return m},{}));
  return chBars({title:t('ch_salesBr',{m:chMLong(mk)}),total:t('ch_total'),items:Object.keys(by).map(b=>({l:typeof placeL==='function'?placeL(b):b,v:by[b]}))})}
/* the income statement per month: revenue, costs and net, company-wide */
function chPnlMonths(){return chMemo('pnl',()=>chMonths().map(m=>{let rev=0,cost=0;try{const R=pnlCalc(m,m);for(const p in R.P){const x=R.P[p],e=Object.values(x.exp||{}).reduce((s0,v)=>s0+v,0);
    rev+=x.sales+x.otherInc;cost+=x.cogsGoods+x.cogsCash+x.pay+x.gosi+x.eos+x.dep+e}}catch(e){}return{m,rev,cost,net:rev-cost}}))}
function chPnl(three){const R=chPnlMonths(),M=R.map(r=>r.m);
  return chTime({title:t('ch_pnl'),x:M.map(chML),xFull:M.map(chMLong),kind:'line',partial:true,head:chHead(R[10].net,R[9].net,t('ch_net')+' — '+chMLong(M[10]),t('ch_vs',{p:chMName(M[9])})),note:t('ch_partialL'),series:three?[{n:t('ch_rev'),v:R.map(r=>r.rev)},{n:t('ch_cost'),v:R.map(r=>r.cost)},{n:t('ch_net'),v:R.map(r=>r.net)}]:[{n:t('ch_rev'),v:R.map(r=>r.rev)},{n:t('ch_net'),v:R.map(r=>r.net)}]})}
function chExpenses(){const M=chMonths(),mk=monthKey(Date.now()),E=(S.expenses||[]).filter(e=>e.kind!=='income');
  const by=chMemo('exm',()=>E.reduce((m,e)=>{const k=String(e.date||'').slice(0,7);m[k]=(m[k]||0)+(+e.amount||0);return m},{}));
  const grp=chMemo('exg',()=>E.filter(e=>String(e.date||'').startsWith(mk)).reduce((m,e)=>{const g=typeof expGroup==='function'?expGroup(e.cat):'admin';m[g]=(m[g]||0)+(+e.amount||0);return m},{}));
  return chTime({title:t('ch_expM'),x:M.map(chML),xFull:M.map(chMLong),series:[{n:t('ch_exp'),v:M.map(m=>by[m]||0)}],hl:11,head:chHeadM(M,M.map(m=>by[m]||0),{inv:true}),note:t('ch_partial')})+
    chBars({title:t('ch_expG',{m:chMLong(mk)}),total:t('ch_total'),items:Object.keys(grp).map(g=>({l:t('eg_'+g),v:grp[g]}))})}
function chPayroll(){const M=chMonths(),have=new Set((S.payroll||[]).map(p=>p.id));
  const v=chMemo('pay',()=>M.map(m=>{if(!have.has(m)||typeof payrollCalc!=='function')return 0;try{return payrollCalc(m).rows.reduce((s0,r)=>s0+(+r.net||0),0)}catch(e){return 0}}));
  let li=-1;for(let i=v.length-1;i>=0;i--)if(v[i]){li=i;break}let pi=-1;for(let i=li-1;i>=0;i--)if(v[i]){pi=i;break}
  return chTime({title:t('ch_payM'),x:M.map(chML),xFull:M.map(chMLong),series:[{n:t('ch_payNet'),v}],head:li<0?null:chHead(v[li],pi<0?0:v[pi],chMLong(M[li]),pi<0?'':t('ch_vs',{p:chMName(M[pi])}),{flat:true})})}
function chCash(){if(typeof cfCalc!=='function')return'';const W=chMemo('cf',()=>{try{return cfCalc().weeks}catch(e){return[]}});if(!W.length)return'';
  return chTime({title:t('ch_cash'),x:W.map(w=>chDL(w.ws)+'/'+(+w.ws.slice(5,7))),xFull:W.map(w=>chDLong(w.ws)+' – '+chDLong(w.we)),kind:'area',series:[{n:t('ch_bal'),v:W.map(w=>w.bal)}],head:chHead(W[W.length-1].bal,null,t('ch_endBal'),'')})}
function chBrProfit(){if(typeof brProfitCalc!=='function')return'';const def=monthKey(fromKey(addDays(monthKey(Date.now())+'-01',-1))),from=S.bpFrom||def,to=S.bpTo&&S.bpTo>=from?S.bpTo:from;
  const R=chMemo('bp',()=>{try{return brProfitCalc(from,to).rows}catch(e){return[]}});
  return chBars({title:t('ch_brNet'),total:t('ch_total'),items:R.map(x=>({l:placeL(x.b),v:x.net}))})}
function chSupplierDues(){if(typeof supRemain!=='function')return'';const by=chMemo('sup',()=>(S.supInv||[]).reduce((m,i)=>{const r=supRemain(i);if(r>0){const k=i.supplier||'—';m[k]=(m[k]||0)+r}return m},{}));
  return chBars({title:t('ch_supDue'),total:t('ch_total'),items:Object.keys(by).map(k=>({l:k,v:by[k]}))})}
function chBest(){if(typeof bestCalc!=='function')return'';const mk=S.bsMonth||monthKey(Date.now()),R=chMemo('best',()=>{try{return bestCalc(mk)}catch(e){return[]}});
  return chBars({title:t('ch_best'),items:R.filter(x=>x.score!=null).map(x=>({l:placeL(x.b),v:x.score})),fmt:chNum})}
function chEmps(){const A=(S.emps||[]).filter(e=>e.status!=='left'),cnt=(f)=>A.reduce((m,e)=>{const k=f(e);m[k]=(m[k]||0)+1;return m},{});
  const br=cnt(e=>e.branch?placeL(e.branch):t('ch_noBranch')),nat=cnt(e=>String(e.nat||'').trim()||t('ch_noNat'));
  return chBars({title:t('ch_empBr'),total:t('ch_total'),items:Object.keys(br).map(k=>({l:k,v:br[k]})),fmt:chNum})+chBars({title:t('ch_empNat'),items:Object.keys(nat).map(k=>({l:k,v:nat[k]})),fmt:chNum,max:6})}
/* which chart goes on which page (role:page, or page for every role that has it) */
const CH_PAGES={
  'branch:kpi':()=>chSalesMonths(S.branch),
  'manager:kpi':()=>chSalesMonths()+chSalesBranches(),
  'dash:dash':()=>chSalesMonths()+chSalesBranches(),
  'salesAll':()=>S.slSub==='rep'?'':chSalesDays()+chSalesBranches(),
  'mkKpi':()=>chSalesDays(),
  'weekRep':()=>chSalesDays(),
  'bestBr':()=>chBest(),
  'fsum':()=>chPnl(false),
  'pnl':()=>S.plSub?'':chPnl(true),
  'brProfit':()=>chBrProfit(),
  'expenses':()=>chExpenses(),
  'payroll':()=>chPayroll(),
  'cash':()=>chCash(),
  'supinv':()=>chSupplierDues(),
  'emps':()=>chEmps()};
/* the chart goes under the page title row (above the figures and tables), or on top when the page has no title */
function chInsert(html,ch){const i=html.indexOf('</h2>');if(i<0)return ch+html;const rs=html.lastIndexOf('<div',i);
  if(rs>=0&&html.slice(rs,i).indexOf('</div>')<0){let d=0,re=/<div\b|<\/div>/g;re.lastIndex=rs;let m;while((m=re.exec(html))){d+=m[0]==='</div>'?-1:1;if(d===0){const e=m.index+6;return html.slice(0,e)+ch+html.slice(e)}}}
  return html.slice(0,i+5)+ch+html.slice(i+5)}
/* the entry animation runs when a page is opened, not on every later redraw of the same page */
let chShown='';
{const _v=view;view=function(){const h=_v();const k=S.role+':'+S.tab,f=CH_PAGES[k]||CH_PAGES[S.tab];if(!f){chShown='';return h}let c='';try{c=f()}catch(e){c=''}
  const first=chShown!==k;chShown=k;return c?chInsert(h,`<div class="chx-set${first?' chx-anim':''}">${c}</div>`):h}}

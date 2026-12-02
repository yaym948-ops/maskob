/* Maskob — page moves (2026-12): the branch's daily closing, the end-of-service provision inside the payroll, the
   indicators under the finance summary, break-even inside the income statement, staff turnover with HR. */
/* the branch calls its sales page the daily closing */
{const _t=tabsFor;tabsFor=function(){const L=_t();return S.role==='branch'?L.map(x=>x.k==='sales'?Object.assign({},x,{l:t('tab_dclose')}):x):L}}
/* payroll page: the payroll and the end-of-service provision */
if(typeof payrollView==='function'){const _pv=payrollView;payrollView=function(){const e=S.prSub==='eos'&&typeof eosProvView==='function';
  return`<div class="filters" style="margin-bottom:8px"><button class="chip" aria-pressed="${!e}" data-act="prSub" data-k="">${esc(t('tab_pr'))}</button><button class="chip" aria-pressed="${e}" data-act="prSub" data-k="eos">${esc(t('tab_eosProv'))}</button></div>`+(e?eosProvView():_pv())}}
A.prSub=el=>{S.prSub=el.dataset.k;render()};
/* finance summary, then the indicators */
if(typeof financeSummaryView==='function'){const _fs=financeSummaryView;financeSummaryView=function(){const h=_fs();return typeof kpiView==='function'?h+`<div class="rp-sec" style="margin-top:22px">${kpiView()}</div>`:h}}
/* income statement: the statement and the break-even */
if(typeof pnlView==='function'){const _pl=pnlView;pnlView=function(){const b=S.plSub==='be'&&typeof breakEvenView==='function';
  return`<div class="filters" style="margin-bottom:8px"><button class="chip" aria-pressed="${!b}" data-act="plSub" data-k="">${esc(t('tab_pnl'))}</button><button class="chip" aria-pressed="${b}" data-act="plSub" data-k="be">${esc(t('tab_be'))}</button></div>`+(b?breakEvenView():_pl())}}
A.plSub=el=>{S.plSub=el.dataset.k;render()};
/* staff turnover: not an early-warning signal any more; HR sees it over the employees */
if(typeof warnSignals==='function'){const _ws=warnSignals;warnSignals=function(){return _ws().filter(x=>x.k!=='turnover')}}
function turnCalc(){const today=dayKey(Date.now()),E=S.emps||[],act=E.filter(e=>e.status!=='left'),left=d=>E.filter(e=>e.status==='left'&&isDay(e.endDate)&&e.endDate>=addDays(today,-d)&&e.endDate<=today);
  const l90=left(90),l365=left(365),by={};l365.forEach(e=>{const b=e.branch||'—';by[b]=(by[b]||0)+1});
  return{act:act.length,l90:l90.length,l365:l365.length,p90:act.length?l90.length/act.length*100:null,p365:act.length?l365.length/act.length*100:null,by}}
if(typeof hrView==='function'){const _hv=hrView;hrView=function(tb){const h=_hv(tb);if(tb&&tb!=='emps')return h;const T=turnCalc();if(!T.act)return h;
  const st=v=>v==null?'':v>15?'bad':v>8?'warn':'';
  const box=`<div class="box" style="margin-bottom:12px"><b>${esc(t('wr_turnover'))}</b><div class="stats" style="margin-top:6px">${kpi(t('tn_90'),T.p90==null?'—':sar2(T.p90)+'% ('+T.l90+')',st(T.p90))}${kpi(t('tn_365'),T.p365==null?'—':sar2(T.p365)+'% ('+T.l365+')',st(T.p365&&T.p365/4))}${kpi(t('tn_act'),T.act)}</div>
    ${Object.keys(T.by).length?`<div class="hint">${esc(t('tn_by'))}: ${Object.entries(T.by).sort((a,c)=>c[1]-a[1]).map(([b,n])=>esc(placeL(b))+' ('+n+')').join(' · ')}</div>`:''}<p class="hint" style="margin:4px 0 0">${esc(t('tn_hint'))}</p></div>`;
  const i=h.indexOf('</h2>');const j=i<0?-1:h.indexOf('</div></div>',i);return j<0?box+h:h.slice(0,j+12)+box+h.slice(j+12)}}

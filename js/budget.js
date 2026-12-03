/* Maskob — the budget (الموازنة التقديرية): a figure per month for each line of the income statement, for every branch
   and for head office (office, warehouse and central kitchen together), compared with the actual figures of the income
   statement (pnlCalc). Finance fills it from last year's actual ± a percentage, an annual figure spread over the months,
   month by month, or from Excel. A line that is worse than its budget by more than the allowed percentage (10% unless
   finance changes it) is an alert for finance and the general manager:
     - sales and other income: behind the budget (the current month against the budget for the days gone so far)
     - costs: above the budget (the current month only once it passes the whole month's budget)
       budgets/{year}: {year, pct, c:{<branch>|'@hq':{<line>:[12 numbers]}}, by, at}
   Loaded after pnl.js and finance.js. */
const BD_LINES=[['sales','rev'],['otherInc','rev'],['cogs','cost'],['pay','cost'],...EXP_GROUPS.filter(g=>g[0]!=='cogs').map(g=>['g_'+g[0],'cost']),['dep','cost']];
const BD_REV=new Set(BD_LINES.filter(l=>l[1]==='rev').map(l=>l[0]));
const bdLineL=k=>k==='sales'?t('pl_netSales'):k==='otherInc'?t('pl_otherInc'):k==='cogs'?t('pl_totalCogs'):k==='pay'?t('bd_pay'):k==='dep'?t('pl_dep'):k==='net'?t('pl_net'):t('eg_'+k.slice(2));
const bdCenters=()=>[...S.branches,'@hq'];
const bdCenterL=c=>c==='@hq'?t('bd_hq'):c==='@all'?t('pl_company'):placeL(c);
const bdYearNow=()=>+dayKey(Date.now()).slice(0,4);
const bdYear=()=>+S.bdYear||bdYearNow();
const bdDoc=y=>(S.budgets||[]).find(x=>+x.id===+y||+x.year===+y)||null;
const bdPct=y=>{const d=bdDoc(y);return d&&+d.pct>0?+d.pct:10};
const bdBud=(y,c,line,m)=>{const d=bdDoc(y);if(!d||!d.c)return 0;
  if(c==='@all')return bdCenters().reduce((s0,x)=>s0+bdBud(y,x,line,m),0);
  if(line==='net')return BD_LINES.reduce((s0,[k,ty])=>s0+(ty==='rev'?1:-1)*bdBud(y,c,k,m),0);
  return+((((d.c[c]||{})[line])||[])[m-1])||0};

/* the actual figures of one month, per centre and line, from the income statement (kept for a minute) */
const bdCache=new Map();
function bdActual(mk){const sig=[S.sales,S.expenses,S.orders,S.employees,S.assets,S.payroll,S.branches].map(a=>(a||[]).length).join(',')+'|'+Math.floor(Date.now()/60000);
  const hit=bdCache.get(mk);if(hit&&hit.sig===sig)return hit.v;
  let R=null;try{R=pnlCalc(mk,mk)}catch(e){R=null}
  const of=x=>{const o={};if(!x)return o;o.sales=x.sales||0;o.otherInc=x.otherInc||0;o.cogs=(x.cogsGoods||0)+(x.cogsCash||0);o.pay=(x.pay||0)+(x.gosi||0)+(x.eos||0);o.dep=x.dep||0;
    EXP_GROUPS.forEach(([g])=>{if(g!=='cogs')o['g_'+g]=0});Object.entries(x.exp||{}).forEach(([c,v])=>{const g=expGroup(c);if(g!=='cogs')o['g_'+g]=(o['g_'+g]||0)+v});return o};
  const v={};if(R){S.branches.forEach(b=>v[b]=of(R.P[b]));const a=of(R.P['@office']),w=of(R.P['@wh']);v['@hq']={};BD_LINES.forEach(([k])=>v['@hq'][k]=(a[k]||0)+(w[k]||0))}
  if(bdCache.size>40)bdCache.clear();bdCache.set(mk,{sig,v});return v}
function bdAct(mk,c,line){const v=bdActual(mk);
  if(c==='@all')return bdCenters().reduce((s0,x)=>s0+bdAct(mk,x,line),0);
  if(line==='net')return BD_LINES.reduce((s0,[k,ty])=>s0+(ty==='rev'?1:-1)*bdAct(mk,c,k),0);
  return+((v[c]||{})[line])||0}
/* adverse beyond the allowed percentage? cur: the month is still running */
function bdBad(line,bud,act,pct,cur,frac){if(!(bud>0))return false;
  if(BD_REV.has(line)||line==='net'){const b=cur?bud*frac:bud;return act<b*(1-pct/100)}
  return act>bud*(1+pct/100)}
function bdAlerts(mk){const y=+mk.slice(0,4),m=+mk.slice(5,7);if(!bdDoc(y))return[];const pct=bdPct(y),now=monthKey(Date.now()),cur=mk===now;
  const frac=cur?Math.min(1,+dayKey(Date.now()).slice(8,10)/daysInMonth(mk)):1;if(mk>now)return[];
  const out=[];bdCenters().forEach(c=>BD_LINES.forEach(([k])=>{const bud=bdBud(y,c,k,m),act=bdAct(mk,c,k);
    if(bdBad(k,bud,act,pct,cur,frac)){const base=cur&&BD_REV.has(k)?bud*frac:bud;out.push({mk,c,line:k,bud:base,act,diff:act-base,p:base?Math.round((act-base)/base*1000)/10:0})}}));return out}
const bdLastMonth=()=>{const d=fromKey(dayKey(Date.now()).slice(0,8)+'01');d.setDate(0);return monthKey(d)};
function bdBadge(){if(!['finance','dash'].includes(S.role)||!(S.budgets||[]).length)return 0;
  let n=0;try{const L=[...bdAlerts(monthKey(Date.now())),...bdAlerts(bdLastMonth())];n=new Set(L.map(a=>a.c+'|'+a.line)).size}catch(e){n=0}return n?{b:n,late:true}:0}

/* ---------- the page ---------- */
function budgetView(){const y=bdYear(),sub=S.role==='finance'&&S.bdSub==='set'?'set':'cmp',doc=bdDoc(y);
  const years=[bdYearNow()-1,bdYearNow(),bdYearNow()+1];
  const head=`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_budget')}</h2><div class="row" style="gap:8px;flex-wrap:wrap">
    <select class="field" id="bdYear" style="width:auto">${years.map(x=>`<option ${x===y?'selected':''}>${x}</option>`).join('')}</select>
    ${sub==='cmp'?`<button class="btn btn-ghost rp-btn" data-act="bdXls">${t('xlsExport')}</button>`:''}</div></div>
  <p class="hint">${esc(t('bd_hint',{p:bdPct(y)}))}</p>
  ${S.role==='finance'?`<div class="filters">${[['cmp','bd_cmp'],['set','bd_set']].map(([k,l])=>`<button class="chip" aria-pressed="${sub===k}" data-act="bdSub" data-k="${k}">${esc(t(l))}</button>`).join('')}</div>`:''}`;
  if(sub==='set')return head+bdSetView(y);
  if(!doc)return head+`<div class="empty">${esc(t(S.role==='finance'?'bd_noneFin':'bd_none',{y}))}</div>`;
  return head+bdCmpView(y)}

function bdCmpView(y){const now=monthKey(Date.now()),mk=/^\d{4}-\d{2}$/.test(S.bdMonth||'')&&+S.bdMonth.slice(0,4)===y?S.bdMonth:(String(y)===now.slice(0,4)?now:y+'-12');
  const m=+mk.slice(5,7),c=S.bdCenter&&(S.bdCenter==='@all'||bdCenters().includes(S.bdCenter))?S.bdCenter:'@all',pct=bdPct(y);
  const cur=mk===now,frac=cur?Math.min(1,+dayKey(Date.now()).slice(8,10)/daysInMonth(mk)):1,future=mk>now;
  const ytdM=Array.from({length:m},(_,i)=>y+'-'+String(i+1).padStart(2,'0')).filter(x=>x<=now);
  const fmt=v=>esc(sar(Math.round(v)));
  const pc=(a,b)=>b?Math.round((a-b)/b*1000)/10+'%':'—';
  const row=(k)=>{const bud=bdBud(y,c,k,m),act=future?0:bdAct(mk,c,k),yb=ytdM.reduce((s0,x)=>s0+bdBud(y,c,k,+x.slice(5,7)),0),ya=ytdM.reduce((s0,x)=>s0+bdAct(x,c,k),0);
    const bad=!future&&bdBad(k,bud,act,pct,cur,frac),ybad=bdBad(k,yb,ya,pct,false,1),cls=k==='net'?'pl-big':'pl-row';
    return`<tr class="${cls}"><td>${esc(bdLineL(k))}</td><td class="n">${fmt(bud)}</td><td class="n">${future?'—':fmt(act)}</td><td class="n ${bad?'mis':''}">${future?'—':fmt(act-bud)}</td><td class="n ${bad?'mis':''}">${future?'—':pc(act,bud)}</td>
      <td class="n">${fmt(yb)}</td><td class="n">${fmt(ya)}</td><td class="n ${ybad?'mis':''}">${fmt(ya-yb)}</td><td class="n ${ybad?'mis':''}">${pc(ya,yb)}</td></tr>`};
  const A=future?[]:bdAlerts(mk);
  return`<div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0">
    <label class="hint">${t('bd_month')} <input class="field" type="month" id="bdMonth" value="${esc(mk)}" min="${y}-01" max="${y}-12" style="width:auto"></label>
    <select class="field" id="bdCenter" style="width:auto">${['@all',...bdCenters()].map(x=>`<option value="${esc(x)}" ${x===c?'selected':''}>${esc(bdCenterL(x))}</option>`).join('')}</select></div>
  ${cur?`<p class="hint">${esc(t('bd_curNote',{p:Math.round(frac*100)}))}</p>`:''}
  ${A.length?`<div class="rp-sec"><h3>${t('bd_alerts',{n:A.length,p:pct})}</h3><div class="list">${A.map(a=>`<button class="oc" data-act="bdGo" data-k="${esc(a.c)}"><span class="t">${esc(bdCenterL(a.c))} — ${esc(bdLineL(a.line))}</span>
    <span class="s">${esc(t(BD_REV.has(a.line)?'bd_under':'bd_over',{p:Math.abs(a.p)}))} · ${esc(t('bd_budAct',{b:sar(Math.round(a.bud)),a:sar(Math.round(a.act))}))}</span><span class="side"><span class="pill ms-late">${a.p>0?'+':''}${a.p}%</span></span></button>`).join('')}</div></div>`:''}
  <div class="scroll"><table class="tbl pl-tbl"><thead><tr><th></th><th colspan="4">${esc(t('bd_thisMonth'))}</th><th colspan="4">${esc(t('bd_ytd'))}</th></tr>
    <tr><th></th>${[0,1].map(()=>`<th>${t('bd_bud')}</th><th>${t('bd_act')}</th><th>${t('bd_var')}</th><th>%</th>`).join('')}</tr></thead>
  <tbody>${BD_LINES.map(([k])=>row(k)).join('')}${row('net')}</tbody></table></div>`}

/* ---------- filling it in (finance) ---------- */
const bdDraft=y=>{if(!S.bdDraft||S.bdDraft.y!==y){const d=bdDoc(y);S.bdDraft={y,pct:d&&+d.pct>0?+d.pct:10,c:JSON.parse(JSON.stringify((d&&d.c)||{})),dirty:false}}return S.bdDraft};
function bdSetView(y){const D=bdDraft(y),c=S.bdCenter&&bdCenters().includes(S.bdCenter)?S.bdCenter:bdCenters()[0];
  const M=Array.from({length:12},(_,i)=>i+1),v=(k,m)=>((D.c[c]||{})[k]||[])[m-1];
  const tot=k=>M.reduce((s0,m)=>s0+(+v(k,m)||0),0);
  return`<div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0">
    <select class="field" id="bdCenter" style="width:auto">${bdCenters().map(x=>`<option value="${esc(x)}" ${x===c?'selected':''}>${esc(bdCenterL(x))}</option>`).join('')}</select>
    <label class="hint">${t('bd_pct')} <input class="field num" id="bdPctIn" inputmode="decimal" dir="ltr" style="width:70px" value="${esc(D.pct)}"></label></div>
  <div class="box"><b>${t('bd_fill')}</b><div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">
    <label class="hint">${t('bd_fillPct')} <input class="field num" id="bdFillPct" inputmode="decimal" dir="ltr" style="width:70px" value="${esc(S.bdFillPct??'5')}"></label>
    <button class="btn btn-ghost rp-btn" data-act="bdFill" data-k="one">${esc(t('bd_fillOne'))}</button><button class="btn btn-ghost rp-btn" data-act="bdFill" data-k="all">${esc(t('bd_fillAll'))}</button>
    <span class="spacer"></span><button class="btn btn-ghost rp-btn" data-act="bdTpl">${t('bd_tpl')}</button><label class="btn btn-ghost rp-btn io-imp">${t('bd_imp')}<input type="file" class="bd-imp" accept=".xlsx,.xls,.csv" hidden></label></div>
    <p class="hint" style="margin-top:6px">${esc(t('bd_fillHint'))}</p></div>
  <div class="scroll" style="margin-top:10px"><table class="tbl bd-tbl"><thead><tr><th></th><th>${t('bd_year')}</th>${M.map(m=>`<th>${m}</th>`).join('')}</tr></thead><tbody>
  ${BD_LINES.map(([k])=>`<tr><td>${esc(bdLineL(k))}</td><td><input class="field num" dir="ltr" style="min-width:90px" data-bda="${esc(k)}" value="${tot(k)?Math.round(tot(k)):''}" title="${esc(t('bd_annualHint'))}"></td>
    ${M.map(m=>`<td><input class="field num" dir="ltr" style="min-width:74px" data-bd="${esc(k)}" data-m="${m}" value="${v(k,m)==null||v(k,m)===''?'':esc(v(k,m))}"></td>`).join('')}</tr>`).join('')}
  </tbody></table></div>
  <div class="row" style="margin-top:10px;gap:8px"><span class="hint">${esc(t('bd_netYear'))}: <b class="num">${esc(sar(Math.round(BD_LINES.reduce((s0,[k,ty])=>s0+(ty==='rev'?1:-1)*tot(k),0))))}</b></span><span class="spacer"></span>
    <button class="btn btn-sun" data-act="bdSave" ${D.dirty&&!S.busy?'':'disabled'}>${t('waSave')}</button></div>`}

const bdSetCell=(c,k,m,val)=>{const D=bdDraft(bdYear());const L=((D.c[c]||(D.c[c]={}))[k]||(D.c[c][k]=Array(12).fill('')));L[m-1]=val===''?'':r2p(num(val));D.dirty=true};
document.addEventListener('change',ev=>{const el=ev.target;if(!el)return;const c=S.bdCenter&&bdCenters().includes(S.bdCenter)?S.bdCenter:bdCenters()[0];
  if(el.id==='bdYear'){S.bdYear=+el.value;S.bdDraft=null;render();return}
  if(el.id==='bdMonth'){S.bdMonth=el.value;render();return}
  if(el.id==='bdCenter'){S.bdCenter=el.value;render();return}
  if(el.id==='bdPctIn'){const D=bdDraft(bdYear());D.pct=Math.max(1,num(el.value)||10);D.dirty=true;render();return}
  if(el.id==='bdFillPct'){S.bdFillPct=el.value;return}
  if(el.dataset&&el.dataset.bd){bdSetCell(c,el.dataset.bd,+el.dataset.m,el.value);render();return}
  if(el.dataset&&el.dataset.bda){const a=num(el.value)||0,each=r2p(a/12);for(let m=1;m<=12;m++)bdSetCell(c,el.dataset.bda,m,m<12?String(each):String(r2p(a-each*11)));render();return}
  if(el.classList&&el.classList.contains('bd-imp')&&el.files&&el.files[0]){const f=el.files[0];el.value='';bdImport(f)}});
async function bdImport(file){try{await ensureXlsx();const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});const aoa=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:''});
  const cs=new Set(bdCenters()),ks=new Set(BD_LINES.map(l=>l[0]));let n=0;
  aoa.forEach(r=>{const c=String(r[0]||'').trim(),k=String(r[2]||'').trim();if(!cs.has(c)||!ks.has(k))return;for(let m=1;m<=12;m++){const x=r[3+m];if(x!==''&&x!=null){bdSetCell(c,k,m,String(x));n++}}});
  if(!n){toast(t('bd_impNone'));return}render();toast(t('bd_impRead',{n}))}catch(e){toast(t('xlsFail'))}}

Object.assign(A,{
  bdSub(el){S.bdSub=el.dataset.k;render()},
  bdGo(el){S.bdCenter=el.dataset.k;render()},
  bdFill(el){const y=bdYear(),p=num(S.bdFillPct??'5')||0,cs=el.dataset.k==='all'?bdCenters():[S.bdCenter&&bdCenters().includes(S.bdCenter)?S.bdCenter:bdCenters()[0]];
    let n=0;for(let m=1;m<=12;m++){const mk=(y-1)+'-'+String(m).padStart(2,'0');cs.forEach(c=>BD_LINES.forEach(([k])=>{const a=bdAct(mk,c,k);if(a){bdSetCell(c,k,m,String(r2p(a*(1+p/100))));n++}}))}
    render();toast(n?t('bd_filled',{n}):t('bd_noLast'))},
  bdSave(){const y=bdYear(),D=bdDraft(y);if(!D.dirty)return;
    guard(async()=>{await X.put('budgets',String(y),{year:y,pct:D.pct,c:D.c,by:S.userName||roleL(S.realRole||S.role),at:nowIso()});S.bdDraft=null},()=>t('st_saved'))},
  bdTpl(){const y=bdYear(),D=bdDraft(y),rows=[];bdCenters().forEach(c=>BD_LINES.forEach(([k])=>rows.push([c,bdCenterL(c),k,bdLineL(k),...Array.from({length:12},(_,i)=>((D.c[c]||{})[k]||[])[i]??'')])));
    saveXlsx('maskob-budget-'+y+'.xlsx',[{name:t('tab_budget')+' '+y,headers:['Centre',t('bd_center'),'Line',t('bd_line'),...Array.from({length:12},(_,i)=>String(i+1))],rows,plain:true}])},
  bdXls(){const y=bdYear(),now=monthKey(Date.now()),rows=[];
    ['@all',...bdCenters()].forEach(c=>[...BD_LINES.map(l=>l[0]),'net'].forEach(k=>{const r=[bdCenterL(c),bdLineL(k)];
      for(let m=1;m<=12;m++){const mk=y+'-'+String(m).padStart(2,'0');r.push(Math.round(bdBud(y,c,k,m)),mk<=now?Math.round(bdAct(mk,c,k)):'')}rows.push(r)}));
    saveXlsx('maskob-budget-vs-actual-'+y+'.xlsx',[{name:t('tab_budget')+' '+y,headers:[t('bd_center'),t('bd_line'),...Array.from({length:12},(_,i)=>[(i+1)+' '+t('bd_bud'),(i+1)+' '+t('bd_act')]).flat()],rows}])}
});

function bdLoadDemo(){S.budgets=['finance','dash'].includes(S.role)?MEM('budgets'):[]}
function bdStart(u,onErr){S.budgets=[];if(!['finance','dash'].includes(S.role))return;
  u.push(db.collection('budgets').onSnapshot(s=>{S.budgets=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr))}
EXT.tabs.push({k:'budget',l:'tab_budget',roles:['finance','dash'],g:'rep',view:budgetView,badge:bdBadge});
EXT.close.push(()=>{});
if(typeof NAV_ICON!=='undefined')NAV_ICON.budget='bars';
if(typeof NAV_MAP!=='undefined'&&NAV_MAP.finance)NAV_MAP.finance.budget='rep';
if(typeof AUD_COLS!=='undefined'&&!AUD_COLS.includes('budgets'))AUD_COLS.push('budgets');

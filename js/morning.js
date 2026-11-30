/* Maskob — the general manager's morning board: yesterday per branch and what needs attention, on top of the dashboard. */
function morningData(){const today=dayKey(Date.now()),y=addDays(today,-1);
  const rows=S.branches.map(b=>{const L=(S.sales||[]).filter(r=>r.branch===b),yd=L.find(r=>r.date===y);
    const prev=L.filter(r=>r.date>=addDays(y,-7)&&r.date<y),avg=prev.length?prev.reduce((s0,r)=>s0+(+r.sales||0),0)/prev.length:0;
    return{b,y:yd?+yd.sales||0:null,avg,pct:yd&&avg?(yd.sales-avg)/avg*100:null}});
  const items=[];const add=(n,key,tab,bad)=>{if(n)items.push({n,key,tab,bad})};
  add(rows.filter(r=>r.y==null).length,'mg_noClose',['finance','salesAll'],true);
  add((S.orders||[]).filter(o=>o.kind!=='return'&&o.status==='pending').length,'mg_orders',['manager','pending']);
  add((S.pos||[]).filter(p=>p.status==='pending').length,'mg_po',['manager','poAll']);
  add(typeof warnSignals==='function'?warnSignals().filter(x=>x.s==='bad').length:0,'mg_warn',['dash','warn'],true);
  add((S.obligations||[]).filter(o=>!o.closed&&isDay(o.due)&&dayDiff(today,o.due)<=14).length,'mg_oblig',['finance','comply']);
  add((S.licenses||[]).filter(l=>['expired','soon'].includes(licState(l))).length,'mg_lic',['hr','lic']);
  add((S.pm||[]).filter(x=>typeof pmState==='function'&&['out','soon'].includes(pmState(x))).length,'mg_pm',['manager','maintAll']);
  add((S.maint||[]).filter(m=>m.urgent&&m.status!=='done').length,'mg_maint',['manager','maintAll'],true);
  add((S.visits||[]).filter(v=>v.status==='planned'&&v.date<=today).length,'mg_visits',['manager','visits']);
  add(typeof menuOffAll==='function'?menuOffAll().length:0,'mg_off',['manager','menuOff']);
  add(typeof stockLow==='function'?stockLow().length:0,'mg_stock',['warehouse','stock']);
  return{y,rows,items}}
function morningCard(){const M=morningData(),total=M.rows.reduce((s0,r)=>s0+(r.y||0),0);
  return`<div class="box mg-card"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${t('mg_title')}</b><span class="hint">${esc(dateLabel(M.y))} · ${esc(sar2(total))} ${t('sar')}</span></div>
    <div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('r_branch')}</th><th>${t('mg_yesterday')}</th><th>${t('mg_avg7')}</th><th>%</th></tr></thead><tbody>
    ${M.rows.map(r=>`<tr><td><b>${esc(r.b)}</b></td><td class="n">${r.y==null?`<span class="tag ret">${esc(t('mg_missing'))}</span>`:esc(sar2(r.y))}</td><td class="n">${r.avg?esc(sar2(r.avg)):'—'}</td><td class="n ${r.pct!=null&&r.pct<-10?'mis':''}">${r.pct==null?'—':(r.pct>0?'+':'')+esc(sar2(r.pct))+'%'}</td></tr>`).join('')}</tbody></table></div>
    <h4 class="hr-sub">${t('mg_attention')}</h4><div class="mg-chips">${M.items.map(i=>`<button class="chip mg-chip${i.bad?' bad':''}" data-act="mgGo" data-role="${i.tab[0]}" data-tab="${i.tab[1]}"><b class="num">${i.n}</b> ${esc(t(i.key))}</button>`).join('')||`<span class="hint">${esc(t('mg_ok'))}</span>`}</div></div>`}
/* open the page, switching the general manager's view to that department */
A.mgGo=el=>{const role=el.dataset.role,tab=el.dataset.tab;if(role==='dash'){S.tab=tab;render();return}
  const sel=document.getElementById('ownerView');if(!sel)return;sel.value=role;sel.dispatchEvent(new Event('change',{bubbles:true}));setTimeout(()=>{S.tab=tab;render()},400)};
if(typeof dashboardView==='function'){const _mgDash=dashboardView;dashboardView=function(){return(S.realRole==='owner'?morningCard():'')+_mgDash()}}
/* the extra lists the board reads */
function mgStart(u,onErr){if(S.role!=='dash')return;
  for(const[col,key]of[['pos','pos'],['pm','pm'],['visits','visits']])u.push(db.collection(col).onSnapshot(s=>{S[key]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr))}
function mgLoadDemo(){if(S.role==='dash'){S.pos=MEM('pos');S.pm=MEM('pm');S.visits=MEM('visits')}}

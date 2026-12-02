/* Maskob — central kitchen (المطبخ المركزي): its own department with a sign-in code.
   - Products and recipes: what the kitchen makes, the yield of one batch and its ingredients (stock materials or other
     kitchen products), in the ingredient's recipe unit.
   - Kitchen stock: raw materials and products, each with its quantity and its total value, so the unit cost is the
     moving average (value ÷ quantity).
   - Materials from the warehouse: the kitchen asks, the warehouse sends (out of the warehouse stock at its cost),
     the kitchen confirms and the materials enter its stock at that cost.
   - Production batches: the ingredients leave the kitchen stock at their average cost and the batch enters it at the
     sum of their cost (materials only); the unit cost of the batch is kept on the product.
   - Branch orders: a branch orders kitchen products, the kitchen sends what it has (at its average cost) and the branch
     confirms what it got, which enters the branch stock. The cost of what each branch received is reported by month
     (purchases are already in the journal from the supplier invoices, so this is an allocation report, not an entry).
     ckItems/{id}:   {name, unit, yield, lines:[{item, qty}], off, lastCost, lastAt, at}
     ckstock/main:   {items:{id:{q, v}}}
     ckmoves/{id}:   {at, kind:'in'|'prod_out'|'prod_in'|'out'|'count', item, qty, val, ref, by, branch?}
     ckBatches/{id}: {num, item, n, out, lines:[{item, qty, val}], cost, unit, exp, at, by}
     ckSupply/{id}:  {num, lines:[{item, qty, sent, cost}], note, status:'req'|'sent'|'received'|'rejected'|'cancelled', at, by, sentAt, sentBy, recvAt, recvBy}
     ckOrders/{id}:  {num, branch, lines:[{item, qty, sent, cost, recv}], note, total, status (as above), at, by, sentAt, sentBy, recvAt, recvBy} */
const CK_ST=['req','sent','received','rejected','cancelled'];
const ckBy=()=>S.userName||roleL(S.realRole||S.role);
const r3=x=>Math.round((+x||0)*1000)/1000;
const r4=x=>Math.round((+x||0)*10000)/10000;
const ckSt=()=>(S.ckStock&&S.ckStock.items)||{};
const ckQ=id=>+((ckSt()[id]||{}).q||0);
const ckV=id=>+((ckSt()[id]||{}).v||0);
const ckProd=id=>(S.ckItems||[]).find(x=>x.id===id);
const ckProds=all=>[...(S.ckItems||[])].filter(x=>all||!x.off).sort((a,c)=>String(a.name).localeCompare(String(c.name),'ar'));
const ckUnitCost=id=>{const q=ckQ(id),v=ckV(id);if(q>0&&v>0)return v/q;const p=ckProd(id);if(p)return+p.lastCost||0;return typeof itemCost==='function'?+itemCost(id)||0:0};
const ckName=id=>{const p=ckProd(id);if(p)return p.name;const it=typeof ITEM!=='undefined'&&ITEM[id];return it?nameOf_(it):id};
const ckUnit=id=>{const p=ckProd(id);if(p)return p.unit||'';const it=typeof ITEM!=='undefined'&&ITEM[id];return it?unitL(it.uk):''};
const ckRUnit=id=>ckProd(id)?ckUnit(id):(typeof invRUnit==='function'?invRUnit(id):ckUnit(id));
const ckToStock=(id,q)=>ckProd(id)?q:(typeof invToStock==='function'?invToStock(id,q):q);
/* the value of a quantity taken out: all of it takes the whole value, part of it the average */
const ckOutVal=(id,q)=>{const have=ckQ(id);return have>0&&q>=have-1e-9?ckV(id):q*ckUnitCost(id)};
const ckRecipeCost=p=>(p.lines||[]).reduce((s0,l)=>s0+ckToStock(l.item,+l.qty||0)*ckUnitCost(l.item),0);
const ckNum=L=>Math.max(0,...(L||[]).map(x=>+x.num||0))+1;
const ckLines=o=>(o.lines||[]).reduce((s0,l)=>s0+(l.sent!=null?+l.sent:+l.qty)*(+l.cost||0),0);
const ckPill=st=>`<span class="pill ${st==='received'?'ms-done':st==='rejected'||st==='cancelled'?'li-expired':'ms-progress'}">${esc(t('kc_s_'+st))}</span>`;

/* change the kitchen stock: [[item, ±qty, ±value]], with a move per item */
async function ckApply(rows,kind,ref,extra){
  rows=rows.filter(([id,q,v])=>id&&isFinite(q)&&isFinite(v)&&(q||v));if(!rows.length)return;const at=nowIso(),by=ckBy();
  if(S.fb){const inc=firebase.firestore.FieldValue.increment,items={};rows.forEach(([id,q,v])=>items[id]={q:inc(r3(q)),v:inc(r4(v))});
    await db.doc('ckstock/main').set({items},{merge:true});
    const bt=db.batch();rows.forEach(([id,q,v])=>bt.set(db.collection('ckmoves').doc(),Object.assign({at,kind,item:id,qty:r3(q),val:r4(v),ref:ref||'',by},extra||{})));await bt.commit();return}
  const o=MEM('ckstock'),cur=Object.assign({},o&&!Array.isArray(o)&&o.items||{});
  rows.forEach(([id,q,v])=>{const x=cur[id]||{};const nq=r3((+x.q||0)+q);cur[id]={q:nq,v:nq<=0?0:r4((+x.v||0)+v)}});
  MEMSET('ckstock',{items:cur});
  MEMSET('ckmoves',MEM('ckmoves').concat(rows.map(([id,q,v],i)=>Object.assign({id:'CM'+Date.now()+i,at,kind,item:id,qty:r3(q),val:r4(v),ref:ref||'',by},extra||{}))).slice(-2000));xLoadDemo();render()}

/* ---------- expiry: kitchen batches (place '@ck'), oldest first ---------- */
async function ckExpUse(item,q){const out=[];if(!(q>0)||!ckProd(item))return out;
  const L=(S.exps||[]).filter(x=>x.place==='@ck'&&x.item===item&&x.status==='open').sort((a,c)=>String(a.exp).localeCompare(String(c.exp)));
  for(const x of L){if(q<=1e-9)break;const left=+(x.left!=null?x.left:x.qty)||0,take=Math.min(left,q);if(!(take>0))continue;
    q=r3(q-take);out.push({exp:x.exp,qty:r3(take)});const nl=r3(left-take);
    await X.upd('exp',x.id,nl<=1e-9?{left:0,status:'used',doneAt:nowIso(),doneBy:t('kc_autoUsed')}:{left:nl})}
  return out}
/* the received quantity spread over the dates that were sent, oldest first */
function ckExpSplit(exps,recv){const out=[];let q=recv;for(const e of exps||[]){if(q<=1e-9)break;const take=r3(Math.min(+e.qty||0,q));if(take>0){out.push({exp:e.exp,qty:take});q=r3(q-take)}}return out}

/* ---------- small form helpers bound to S.kcDraft ---------- */
const ckIn=(f,label,type,extra)=>{const d=S.kcDraft||{};return`<label><span class="hint">${esc(label)}</span><input class="field${type==='number'?' num':''}" type="${type==='number'?'text':type||'text'}" id="ck-${f}" data-in="ckF" data-f="${f}" value="${esc(d[f]??'')}" ${type==='number'?'dir="ltr" inputmode="decimal"':'dir="auto"'} ${extra||''}></label>`};
const ckSel=(f,label,opts)=>{const d=S.kcDraft||{};return`<label><span class="hint">${esc(label)}</span><select class="field" id="ck-${f}" data-in="ckF" data-f="${f}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(d[f]??'')===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select></label>`};
/* item + quantity lines; opts: [[id, label]] */
function ckLineRows(opts,unitOf){const d=S.kcDraft||{lines:[]};
  return`<div class="st-lines">${(d.lines||[]).map((l,i)=>`<div class="row st-line"><select class="field" id="ckl-item-${i}" data-in="ckL" data-i="${i}" data-f="item" style="flex:3;min-width:170px">${[['',t('st_pickItem')],...opts].map(([v,lab])=>`<option value="${esc(v)}" ${l.item===v?'selected':''}>${esc(lab)}</option>`).join('')}</select>
    <input class="field num" id="ckl-qty-${i}" data-in="ckL" data-i="${i}" data-f="qty" inputmode="decimal" dir="ltr" placeholder="${esc(t('kc_qty'))}" value="${esc(l.qty??'')}" style="flex:1;min-width:80px">
    <span class="hint" style="min-width:48px">${esc(l.item?unitOf(l.item):'')}</span>
    <button class="x" data-act="ckLineDel" data-i="${i}" aria-label="${esc(t('del'))}">×</button></div>`).join('')}</div>
  <button class="btn btn-ghost rp-btn" data-act="ckLineAdd">${t('kc_addLine')}</button>`}
const ckRawOpts=()=>ITEMS.map(it=>[it.id,nameOf_(it)+' ('+unitL(it.uk)+')']);
const ckProdOpts=(skip)=>ckProds().filter(p=>p.id!==skip).map(p=>[p.id,p.name+' ('+(p.unit||'')+')']);
const ckList=(L,row,empty)=>`<div class="list">${L.length?L.slice(0,150).map(row).join(''):`<div class="empty">${esc(t(empty))}</div>`}</div>`;
const ckFilters=(key,def)=>{const f=S[key]??def;return`<div class="filters"><button class="chip" aria-pressed="${!f}" data-act="ckF" data-g="${key}" data-k="">${t('f_all')}</button>${CK_ST.map(k=>`<button class="chip" aria-pressed="${f===k}" data-act="ckF" data-g="${key}" data-k="${k}">${esc(t('kc_s_'+k))}</button>`).join('')}</div>`};
const ckSorted=(L,key,def)=>{const f=S[key]??def;return[...(L||[])].filter(x=>!f||x.status===f).sort((a,c)=>String(c.at).localeCompare(String(a.at)))};

/* ---------- branch orders (the kitchen's first page) ---------- */
function ckOrdersView(){const L=ckSorted(S.ckOrders,'ckOF','req');
  return`<h2>${t('tab_ckOrders')}</h2><p class="hint">${esc(t('kc_ordHint'))}</p>${ckFilters('ckOF','req')}
  ${ckList(L,o=>`<button class="oc" data-act="ckOpen" data-k="ord" data-id="${esc(o.id)}"><span style="flex:1;min-width:0"><span class="t">${esc(o.branch)} · #${esc(o.num||'')}</span><span class="s">${esc((o.lines||[]).length)} ${esc(t('kc_items'))} · ${esc(o.by||'')} · ${esc(when(o.at))}${o.note?' · '+esc(o.note):''}</span></span>
    <span class="side">${o.status==='sent'||o.status==='received'?`<b class="num">${esc(sar2(o.total||ckLines(o)))}</b>`:''}${ckPill(o.status)}</span></button>`,'kc_noOrd')}`}

/* ---------- production ---------- */
function ckProdView(){const mk=monthKey(Date.now()),B=[...(S.ckBatches||[])].sort((a,c)=>String(c.at).localeCompare(String(a.at))),M=B.filter(b=>String(b.at).startsWith(mk));
  const mine=S.role==='central';
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_ckProd')}</h2>${mine?`<button class="btn btn-sun" data-act="ckOpen" data-k="batch" data-id="new">+ ${t('kc_newBatch')}</button>`:''}</div>
  <div class="stats">${kpi(t('kc_monthBatches'),M.length)}${kpi(t('kc_monthCost'),sar2(M.reduce((s0,b)=>s0+(+b.cost||0),0))+' '+t('sar'))}</div>
  ${ckList(B,b=>`<button class="oc" data-act="ckOpen" data-k="batchV" data-id="${esc(b.id)}"><span style="flex:1;min-width:0"><span class="t">#${esc(b.num||'')} · ${esc(ckName(b.item))}</span><span class="s">${esc(invFmt(b.out))} ${esc(ckUnit(b.item))} · ${esc(t('kc_unitCost'))}: ${esc(sar2(b.unit))} · ${esc(b.by||'')} · ${esc(when(b.at))}${b.exp?' · '+esc(t('kc_exp'))+': '+esc(dateLabel(b.exp)):''}</span></span>
    <span class="side"><b class="num">${esc(sar2(b.cost))}</b></span></button>`,'kc_noBatches')}`}

/* ---------- kitchen stock ---------- */
function ckStockView(){const st=ckSt(),pr=S.ckSF==='prod',ids=Object.keys(st).filter(id=>(!!ckProd(id))===pr&&(Math.abs(+st[id].q||0)>1e-9||+st[id].v));
  const rows=ids.map(id=>({id,q:ckQ(id),c:ckUnitCost(id),v:ckV(id)})).sort((a,c)=>c.v-a.v),tot=Object.keys(st).reduce((s0,id)=>s0+ckV(id),0);
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_ckStock')}</h2>${S.role==='central'?`<button class="btn btn-navy" data-act="ckOpen" data-k="count" data-id="new">${t('kc_count')}</button>`:''}</div>
  <div class="stats">${kpi(t('kc_stockVal'),sar2(tot)+' '+t('sar'))}</div>
  <div class="filters"><button class="chip" aria-pressed="${!pr}" data-act="ckSF" data-k="">${t('kc_raw')}</button><button class="chip" aria-pressed="${pr}" data-act="ckSF" data-k="prod">${t('kc_prods')}</button></div>
  ${rows.length?`<div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('kc_product')}</th><th>${t('kc_unit')}</th><th>${t('kc_qty')}</th><th>${t('kc_unitCost')}</th><th>${t('kc_value')}</th></tr></thead><tbody>
    ${rows.map(r=>`<tr><td>${esc(ckName(r.id))}${(()=>{const E=(S.exps||[]).filter(x=>x.place==='@ck'&&x.item===r.id&&x.status==='open').sort((a,c)=>String(a.exp).localeCompare(String(c.exp)));return E.length?`<div class="hint">${esc(t('kc_exp'))}: ${esc(dateLabel(E[0].exp))}${E.length>1?' (+'+(E.length-1)+')':''}</div>`:''})()}</td><td>${esc(ckUnit(r.id))}</td><td class="n ${r.q<0?'mis':''}">${esc(invFmt(r.q))}</td><td class="n">${sar2(r.c)}</td><td class="n">${sar2(r.v)}</td></tr>`).join('')}
    <tr class="tot"><td><b>${t('kc_total')}</b></td><td></td><td></td><td></td><td class="n"><b>${sar2(rows.reduce((s0,r)=>s0+r.v,0))}</b></td></tr></tbody></table></div>`:`<div class="empty">${esc(t('kc_empty'))}</div>`}`}

/* ---------- materials from the warehouse ---------- */
function ckSupplyView(){const wh=S.role==='warehouse',key=wh?'ckWF':'ckUF',def=wh?'req':'',L=ckSorted(S.ckSupply,key,def);
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t(wh?'tab_ckSupplyWh':'tab_ckSupply')}</h2>${S.role==='central'?`<button class="btn btn-sun" data-act="ckOpen" data-k="sup" data-id="new">+ ${t('kc_newSup')}</button>`:''}</div>
  <p class="hint">${esc(t(wh?'kc_supHintWh':'kc_supHint'))}</p>${ckFilters(key,def)}
  ${ckList(L,o=>`<button class="oc" data-act="ckOpen" data-k="sup" data-id="${esc(o.id)}"><span style="flex:1;min-width:0"><span class="t">#${esc(o.num||'')} · ${esc((o.lines||[]).length)} ${esc(t('kc_items'))}</span><span class="s">${esc(o.by||'')} · ${esc(when(o.at))}${o.note?' · '+esc(o.note):''}</span></span>
    <span class="side">${o.status!=='req'&&o.status!=='rejected'&&o.status!=='cancelled'?`<b class="num">${esc(sar2(ckLines(o)))}</b>`:''}${ckPill(o.status)}</span></button>`,'kc_noOrd')}`}

/* ---------- products and recipes ---------- */
function ckProdsView(){const L=ckProds(true),ed=S.role==='central'||S.role==='manager';
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_ckProds')}</h2>${ed?`<button class="btn btn-sun" data-act="ckOpen" data-k="prod" data-id="new">+ ${t('kc_new_prod')}</button>`:''}</div>
  ${ckList(L,p=>{const rc=+p.yield>0?ckRecipeCost(p)/(+p.yield):0;return`<button class="oc" data-act="ckOpen" data-k="prod" data-id="${esc(p.id)}"><span style="flex:1;min-width:0"><span class="t">${esc(p.name)}${p.off?` <span class="tag">${esc(t('kc_off'))}</span>`:''}</span><span class="s">${esc(t('kc_yield'))}: ${esc(invFmt(p.yield))} ${esc(p.unit||'')} · ${esc((p.lines||[]).length)} ${esc(t('kc_items'))} · ${esc(t('kc_recipeCost'))}: ${esc(sar2(rc))} ${esc(t('kc_perUnit'))}${+p.lastCost?' · '+esc(t('kc_lastCost'))+': '+esc(sar2(p.lastCost)):''}</span></span>
    <span class="side"><span class="hint">${esc(t('kc_avail'))}: <b class="num">${esc(invFmt(ckQ(p.id)))}</b></span></span></button>`},'kc_noProds')}`}

/* ---------- cost by branch, by month ---------- */
function ckCostCalc(mk){const O=(S.ckOrders||[]).filter(o=>(o.status==='sent'||o.status==='received')&&String(o.sentAt||o.at).startsWith(mk));
  const br={},pr={};O.forEach(o=>{const b=br[o.branch]||(br[o.branch]={b:o.branch,n:0,cost:0});b.n++;
    (o.lines||[]).forEach(l=>{const q=l.sent!=null?+l.sent:+l.qty,c=q*(+l.cost||0);b.cost+=c;const p=pr[l.item]||(pr[l.item]={item:l.item,qty:0,cost:0});p.qty+=q;p.cost+=c})});
  const B=(S.ckBatches||[]).filter(x=>String(x.at).startsWith(mk));
  return{br:Object.values(br).sort((a,c)=>c.cost-a.cost),pr:Object.values(pr).sort((a,c)=>c.cost-a.cost),batches:B.length,prodCost:B.reduce((s0,x)=>s0+(+x.cost||0),0)}}
function ckCostView(){const mk=S.kcMonth||monthKey(Date.now()),R=ckCostCalc(mk),tot=R.br.reduce((s0,x)=>s0+x.cost,0);
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_ckCost')}</h2><input class="field" type="month" id="ckMonth" value="${esc(mk)}" style="width:auto"></div>
  <p class="hint">${esc(t('kc_costHint'))}</p>
  <div class="stats">${kpi(t('kc_sentCost'),sar2(tot)+' '+t('sar'))}${kpi(t('kc_monthBatches'),R.batches)}${kpi(t('kc_monthCost'),sar2(R.prodCost)+' '+t('sar'))}</div>
  ${R.br.length?`<div class="rp-sec"><h3>${t('kc_byBranch')}</h3><div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('r_branch')}</th><th>${t('kc_orders')}</th><th>${t('kc_cost')}</th><th>%</th></tr></thead><tbody>
    ${R.br.map(x=>`<tr><td><b>${esc(x.b)}</b></td><td class="n">${x.n}</td><td class="n">${sar2(x.cost)}</td><td class="n">${tot?Math.round(x.cost/tot*1000)/10:0}%</td></tr>`).join('')}
    <tr class="tot"><td><b>${t('kc_total')}</b></td><td class="n">${R.br.reduce((s0,x)=>s0+x.n,0)}</td><td class="n"><b>${sar2(tot)}</b></td><td></td></tr></tbody></table></div></div>
  <div class="rp-sec"><h3>${t('kc_byProd')}</h3><div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('kc_product')}</th><th>${t('kc_qty')}</th><th>${t('kc_unitCost')}</th><th>${t('kc_cost')}</th></tr></thead><tbody>
    ${R.pr.map(x=>`<tr><td>${esc(ckName(x.item))}</td><td class="n">${esc(invFmt(x.qty))} ${esc(ckUnit(x.item))}</td><td class="n">${sar2(x.qty?x.cost/x.qty:0)}</td><td class="n">${sar2(x.cost)}</td></tr>`).join('')}</tbody></table></div></div>`:`<div class="empty">${esc(t('kc_noData'))}</div>`}`}

/* ---------- the branch: order from the kitchen ---------- */
function ckBrView(){const L=ckSorted(S.ckOrders,'ckBF','');
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_ckOrd')}</h2><button class="btn btn-sun" data-act="ckOpen" data-k="ord" data-id="new">+ ${t('kc_newOrd')}</button></div>
  <p class="hint">${esc(t('kc_ordHintBr'))}</p>${ckFilters('ckBF','')}
  ${ckList(L,o=>`<button class="oc" data-act="ckOpen" data-k="ord" data-id="${esc(o.id)}"><span style="flex:1;min-width:0"><span class="t">#${esc(o.num||'')} · ${esc((o.lines||[]).length)} ${esc(t('kc_items'))}</span><span class="s">${esc(o.by||'')} · ${esc(when(o.at))}${o.note?' · '+esc(o.note):''}</span></span>
    <span class="side">${ckPill(o.status)}</span></button>`,'kc_noOrd')}`}

/* ---------- sheets ---------- */
const ckQIn=(i,v,w)=>`<input class="field num" id="ckq-${i}" data-in="ckQ" data-i="${i}" inputmode="decimal" dir="ltr" value="${esc(v)}" style="width:${w||90}px">`;
const ckQv=(i,def)=>{const v=(S.ckQty||{})[i];return v!=null&&v!==''?num(v):def};
function ckSheet(){const o=S.ckOpen;if(!o)return'';const d=S.kcDraft||{};
  if(o.k==='prod'){const p=o.id==='new'?null:ckProd(o.id),ed=S.role==='central'||S.role==='manager';
    if(!ed&&p){const body=`<div class="box"><b>${esc(p.name)}</b><div class="hint">${esc(t('kc_yield'))}: ${esc(invFmt(p.yield))} ${esc(p.unit||'')}</div></div>
      <div class="scroll"><table class="tbl"><thead><tr><th>${t('kc_product')}</th><th>${t('kc_qty')}</th><th>${t('kc_unitCost')}</th><th>${t('kc_cost')}</th></tr></thead><tbody>
      ${(p.lines||[]).map(l=>{const s=ckToStock(l.item,+l.qty||0);return`<tr><td>${esc(ckName(l.item))}</td><td class="n">${esc(invFmt(l.qty))} ${esc(ckRUnit(l.item))}</td><td class="n">${sar2(ckUnitCost(l.item))}</td><td class="n">${sar2(s*ckUnitCost(l.item))}</td></tr>`}).join('')}
      <tr class="tot"><td><b>${t('kc_batchCost')}</b></td><td></td><td></td><td class="n"><b>${sar2(ckRecipeCost(p))}</b></td></tr></tbody></table></div>`;
      return hrSheetWrap(t('tab_ckProds'),body,'')}
    const opts=[...ckRawOpts(),...ckProdOpts(o.id)],rc=ckRecipeCost({lines:(d.lines||[]).filter(l=>l.item).map(l=>({item:l.item,qty:num(l.qty)}))});
    const body=`<div class="sl-grid hr-grid">${ckIn('name',t('kc_name'))}${ckIn('unit',t('kc_unit'),'text','placeholder="'+esc(t('kc_unitPh'))+'"')}${ckIn('yield',t('kc_yield'),'number')}${ckSel('off',t('kc_active'),[['',t('kc_on')],['1',t('kc_off')]])}</div>
      <h3 style="margin:10px 0 4px">${t('kc_lines')}</h3>${ckLineRows(opts,ckRUnit)}
      <p class="hint">${esc(t('kc_batchCost'))}: <b class="num">${esc(sar2(rc))}</b>${num(d.yield)>0?' · '+esc(sar2(rc/num(d.yield)))+' '+esc(t('kc_perUnit')):''}</p>`;
    return hrSheetWrap(o.id==='new'?t('kc_new_prod'):t('tab_ckProds'),body,`<span class="spacer"></span><button class="btn btn-sun" data-act="ckSaveProd" ${S.busy?'disabled':''}>${t('waSave')}</button>`)}
  if(o.k==='batch'){const p=ckProd(d.item),n=num(d.n)||0,need=p&&n>0?(p.lines||[]).map(l=>{const q=r3(ckToStock(l.item,(+l.qty||0)*n));return{item:l.item,q,have:ckQ(l.item),c:ckUnitCost(l.item)}}):[];
    const cost=need.reduce((s0,x)=>s0+x.q*x.c,0),out=num(d.out)>0?num(d.out):p?(+p.yield||0)*n:0;
    const body=`<div class="sl-grid hr-grid">${ckSel('item',t('kc_product'),[['',t('kc_pickProd')],...ckProdOpts()])}${ckIn('n',t('kc_batches'),'number')}${ckIn('out',t('kc_outQty'),'number',p?'placeholder="'+esc(invFmt((+p.yield||0)*n))+'"':'')}${ckIn('exp',t('kc_exp'),'date')}</div>
      ${need.length?`<div class="scroll"><table class="tbl"><thead><tr><th>${t('kc_product')}</th><th>${t('kc_need')}</th><th>${t('kc_avail')}</th><th>${t('kc_unitCost')}</th><th>${t('kc_cost')}</th></tr></thead><tbody>
      ${need.map(x=>`<tr><td>${esc(ckName(x.item))}</td><td class="n">${esc(invFmt(x.q))} ${esc(ckUnit(x.item))}</td><td class="n ${x.have<x.q-1e-9?'mis':''}">${esc(invFmt(x.have))}</td><td class="n">${sar2(x.c)}</td><td class="n">${sar2(x.q*x.c)}</td></tr>`).join('')}
      <tr class="tot"><td><b>${t('kc_batchCost')}</b></td><td></td><td></td><td></td><td class="n"><b>${sar2(cost)}</b></td></tr></tbody></table></div>
      <p class="hint">${esc(t('kc_outLine',{q:invFmt(out),u:p.unit||'',c:sar2(out>0?cost/out:0)}))}</p>`:''}`;
    return hrSheetWrap(t('kc_newBatch'),body,`<span class="spacer"></span><button class="btn btn-sun" data-act="ckProduce" ${S.busy?'disabled':''}>${t('kc_produce')}</button>`)}
  if(o.k==='batchV'){const b=(S.ckBatches||[]).find(x=>x.id===o.id);if(!b)return'';
    const body=`<div class="box"><b>#${esc(b.num||'')} · ${esc(ckName(b.item))}</b><div class="hint">${esc(invFmt(b.out))} ${esc(ckUnit(b.item))} · ${esc(t('kc_batches'))}: ${esc(invFmt(b.n))} · ${esc(b.by||'')} · ${esc(when(b.at))}${b.exp?' · '+esc(t('kc_exp'))+': '+esc(dateLabel(b.exp)):''}</div></div>
      <div class="scroll"><table class="tbl"><thead><tr><th>${t('kc_product')}</th><th>${t('kc_qty')}</th><th>${t('kc_cost')}</th></tr></thead><tbody>
      ${(b.lines||[]).map(l=>`<tr><td>${esc(ckName(l.item))}</td><td class="n">${esc(invFmt(l.qty))} ${esc(ckUnit(l.item))}</td><td class="n">${sar2(l.val)}</td></tr>`).join('')}
      <tr class="tot"><td><b>${t('kc_batchCost')}</b></td><td>${esc(t('kc_unitCost'))}: ${sar2(b.unit)}</td><td class="n"><b>${sar2(b.cost)}</b></td></tr></tbody></table></div>`;
    return hrSheetWrap(t('tab_ckProd'),body,'')}
  if(o.k==='count'){const st=ckSt(),ids=Object.keys(st).filter(id=>Math.abs(+st[id].q||0)>1e-9).sort((a,c)=>(!!ckProd(a)-!!ckProd(c))||String(ckName(a)).localeCompare(String(ckName(c)),'ar'));
    const body=`<p class="hint">${esc(t('kc_countHint'))}</p>${ids.length?`<div class="scroll"><table class="tbl"><thead><tr><th>${t('kc_product')}</th><th>${t('kc_avail')}</th><th>${t('kc_counted')}</th></tr></thead><tbody>
      ${ids.map(id=>`<tr><td>${esc(ckName(id))} <span class="hint">${esc(ckUnit(id))}</span></td><td class="n">${esc(invFmt(ckQ(id)))}</td><td><input class="field num" id="ckc-${esc(id)}" data-in="ckC" data-k="${esc(id)}" inputmode="decimal" dir="ltr" value="${esc((S.ckCount||{})[id]??'')}" style="width:90px"></td></tr>`).join('')}</tbody></table></div>`:`<div class="empty">${esc(t('kc_empty'))}</div>`}`;
    return hrSheetWrap(t('kc_count'),body,ids.length?`<span class="spacer"></span><button class="btn btn-sun" data-act="ckSaveCount" ${S.busy?'disabled':''}>${t('kc_countSave')}</button>`:'')}
  if(o.k==='sup'){
    if(o.id==='new'){const body=`${ckLineRows(ckRawOpts(),id=>ckUnit(id))}<div class="sl-grid hr-grid" style="margin-top:8px">${ckIn('note',t('kc_note'))}</div>`;
      return hrSheetWrap(t('kc_newSup'),body,`<span class="spacer"></span><button class="btn btn-sun" data-act="ckSendSup" ${S.busy?'disabled':''}>${t('kc_sendReq')}</button>`)}
    const r=(S.ckSupply||[]).find(x=>x.id===o.id);if(!r)return'';const wh=S.role==='warehouse'&&r.status==='req';
    const body=`<div class="box"><b>#${esc(r.num||'')}</b> ${ckPill(r.status)}<div class="hint">${esc(r.by||'')} · ${esc(when(r.at))}${r.note?' · '+esc(r.note):''}${r.sentBy?' · '+esc(t('kc_s_sent'))+': '+esc(r.sentBy)+' '+esc(when(r.sentAt)):''}${r.recvBy?' · '+esc(t('kc_s_received'))+': '+esc(r.recvBy)+' '+esc(when(r.recvAt)):''}</div></div>
      <div class="scroll"><table class="tbl"><thead><tr><th>${t('kc_product')}</th><th>${t('kc_qty')}</th>${wh?`<th>${t('kc_whAvail')}</th><th>${t('kc_sendQty')}</th>`:r.lines.some(l=>l.sent!=null)?`<th>${t('kc_sendQty')}</th><th>${t('kc_unitCost')}</th><th>${t('kc_cost')}</th>`:''}</tr></thead><tbody>
      ${(r.lines||[]).map((l,i)=>{const av=typeof stockQty==='function'?stockQty(l.item):0;return`<tr><td>${esc(ckName(l.item))} <span class="hint">${esc(ckUnit(l.item))}</span></td><td class="n">${esc(invFmt(l.qty))}</td>
        ${wh?`<td class="n ${av<l.qty?'mis':''}">${esc(invFmt(av))}</td><td>${ckQIn(i,(S.ckQty||{})[i]??invFmt(Math.max(0,Math.min(+l.qty,av))))}</td>`:l.sent!=null?`<td class="n">${esc(invFmt(l.sent))}</td><td class="n">${sar2(l.cost)}</td><td class="n">${sar2((+l.sent||0)*(+l.cost||0))}</td>`:''}</tr>`}).join('')}
      ${r.lines.some(l=>l.sent!=null)&&!wh?`<tr class="tot"><td><b>${t('kc_total')}</b></td><td></td><td></td><td></td><td class="n"><b>${sar2(ckLines(r))}</b></td></tr>`:''}</tbody></table></div>`;
    const foot=wh?`<button class="btn btn-bad" data-act="ckSupDecide" data-k="rejected">${t('kc_reject')}</button><span class="spacer"></span><button class="btn btn-sun" data-act="ckSupDecide" data-k="sent" ${S.busy?'disabled':''}>${t('kc_send')}</button>`
      :S.role==='central'&&r.status==='sent'?`<span class="spacer"></span><button class="btn btn-sun" data-act="ckSupRecv" ${S.busy?'disabled':''}>${t('kc_receive')}</button>`
      :S.role==='central'&&r.status==='req'?`<button class="btn btn-bad" data-act="ckSupDecide" data-k="cancelled">${t('kc_cancel')}</button>`:'';
    return hrSheetWrap(t(S.role==='warehouse'?'tab_ckSupplyWh':'tab_ckSupply'),body,foot)}
  if(o.k==='ord'){
    if(o.id==='new'){const body=`<p class="hint">${esc(t('kc_ordHintBr'))}</p>${ckLineRows(ckProdOpts(),id=>ckUnit(id)+(S.ckStock?' · '+t('kc_avail')+' '+invFmt(ckQ(id)):''))}<div class="sl-grid hr-grid" style="margin-top:8px">${ckIn('note',t('kc_note'))}</div>`;
      return hrSheetWrap(t('kc_newOrd'),body,`<span class="spacer"></span><button class="btn btn-sun" data-act="ckSendOrd" ${S.busy?'disabled':''}>${t('kc_sendReq')}</button>`)}
    const r=(S.ckOrders||[]).find(x=>x.id===o.id);if(!r)return'';const ck=S.role==='central'&&r.status==='req',br=S.role==='branch'&&r.status==='sent',sent=r.lines.some(l=>l.sent!=null);
    const body=`<div class="box"><b>${esc(r.branch)} · #${esc(r.num||'')}</b> ${ckPill(r.status)}<div class="hint">${esc(r.by||'')} · ${esc(when(r.at))}${r.note?' · '+esc(r.note):''}${r.sentBy?' · '+esc(t('kc_s_sent'))+': '+esc(r.sentBy)+' '+esc(when(r.sentAt)):''}${r.recvBy?' · '+esc(t('kc_s_received'))+': '+esc(r.recvBy)+' '+esc(when(r.recvAt)):''}</div></div>
      <div class="scroll"><table class="tbl"><thead><tr><th>${t('kc_product')}</th><th>${t('kc_qty')}</th>${ck?`<th>${t('kc_avail')}</th><th>${t('kc_sendQty')}</th>`:sent?`<th>${t('kc_sendQty')}</th>`:''}${br?`<th>${t('kc_recvQty')}</th>`:r.status==='received'?`<th>${t('kc_recvQty')}</th>`:''}${sent&&S.role!=='branch'?`<th>${t('kc_cost')}</th>`:''}</tr></thead><tbody>
      ${(r.lines||[]).map((l,i)=>{const av=ckQ(l.item);return`<tr><td>${esc(ckName(l.item))} <span class="hint">${esc(ckUnit(l.item))}</span>${(l.exps||[]).length?`<div class="hint">${esc(t('kc_exp'))}: ${l.exps.map(e=>esc(dateLabel(e.exp))+' ('+esc(invFmt(e.qty))+')').join('، ')}</div>`:''}</td><td class="n">${esc(invFmt(l.qty))}</td>
        ${ck?`<td class="n ${av<l.qty?'mis':''}">${esc(invFmt(av))}</td><td>${ckQIn(i,(S.ckQty||{})[i]??invFmt(Math.max(0,Math.min(+l.qty,av))))}</td>`:sent?`<td class="n">${esc(invFmt(l.sent))}</td>`:''}
        ${br?`<td>${ckQIn(i,(S.ckQty||{})[i]??invFmt(l.sent))}</td>`:r.status==='received'?`<td class="n ${+l.recv!==+l.sent?'mis':''}">${esc(invFmt(l.recv))}</td>`:''}${sent&&S.role!=='branch'?`<td class="n">${sar2((+l.sent||0)*(+l.cost||0))}</td>`:''}</tr>`}).join('')}
      ${sent&&S.role!=='branch'?`<tr class="tot"><td><b>${t('kc_total')}</b></td><td></td><td></td>${r.status==='received'?'<td></td>':''}<td class="n"><b>${sar2(r.total||ckLines(r))}</b></td></tr>`:''}</tbody></table></div>`;
    const foot=ck?`<button class="btn btn-bad" data-act="ckOrdDecide" data-k="rejected">${t('kc_reject')}</button><span class="spacer"></span><button class="btn btn-sun" data-act="ckOrdDecide" data-k="sent" ${S.busy?'disabled':''}>${t('kc_send')}</button>`
      :br?`<span class="spacer"></span><button class="btn btn-sun" data-act="ckOrdRecv" ${S.busy?'disabled':''}>${t('kc_receive')}</button>`
      :S.role==='branch'&&r.status==='req'?`<button class="btn btn-bad" data-act="ckOrdDecide" data-k="cancelled">${t('kc_cancel')}</button>`
      :sent?`<span class="spacer"></span><button class="btn btn-ghost" data-act="ckPrint">${t('kc_printNote')}</button>`:'';
    return hrSheetWrap(t(S.role==='branch'?'tab_ckOrd':'tab_ckOrders'),body,foot)}
  return''}

function ckPrintNote(r,win){const rows=(r.lines||[]).map((l,i)=>`<tr><td>${i+1}</td><td>${esc(ckName(l.item))}</td><td>${esc(ckUnit(l.item))}</td><td>${esc(invFmt(l.qty))}</td><td>${esc(invFmt(l.sent))}</td><td>${l.recv!=null?esc(invFmt(l.recv)):''}</td><td>${(l.exps||[]).map(e=>dmy(e.exp)).join('<br>')||'—'}</td><td>${nfmt((+l.sent||0)*(+l.cost||0))}</td></tr>`).join('');
  printDoc('إذن تسليم من المطبخ المركزي','Central kitchen delivery note','No. '+esc(r.num||'')+' &nbsp;·&nbsp; '+dmy(String(r.sentAt||r.at).slice(0,10)),
    `<table class="info"><tr><td>الفرع / Branch</td><td>${esc(r.branch)}</td></tr>${r.note?`<tr><td>ملاحظات / Notes</td><td>${esc(r.note)}</td></tr>`:''}</table>
    <table class="lines"><thead><tr><th>#</th><th>الصنف / Item</th><th>الوحدة / Unit</th><th>المطلوب / Ordered</th><th>المرسل / Sent</th><th>المستلم / Received</th><th>الصلاحية / Expiry</th><th>التكلفة / Cost</th></tr></thead><tbody>${rows}</tbody></table>`,
    [['المطبخ المركزي / Central kitchen',r.sentBy||''],['مستلم الفرع / Branch receiver',r.recvBy||'']],win)}

/* ---------- actions ---------- */
Object.assign(A,{
  ckF(el){S[el.dataset.g]=el.dataset.k;render()},
  ckSF(el){S.ckSF=el.dataset.k;render()},
  ckOpen(el){const k=el.dataset.k,id=el.dataset.id;S.ckOpen={k,id};S.ckQty={};S.ckCount={};
    if(k==='prod'){const p=id==='new'?null:ckProd(id);S.kcDraft=p?{name:p.name,unit:p.unit||'',yield:p.yield,off:p.off?'1':'',lines:(p.lines||[]).map(l=>({item:l.item,qty:l.qty}))}:{name:'',unit:'',yield:'',off:'',lines:[{item:'',qty:''}]}}
    else if(k==='batch')S.kcDraft={item:'',n:'1',out:'',exp:''};
    else if(id==='new')S.kcDraft={note:'',lines:[{item:'',qty:''}]};else S.kcDraft={};
    render()},
  ckLineAdd(){(S.kcDraft.lines||(S.kcDraft.lines=[])).push({item:'',qty:''});render()},
  ckLineDel(el){S.kcDraft.lines.splice(+el.dataset.i,1);if(!S.kcDraft.lines.length)S.kcDraft.lines.push({item:'',qty:''});render()},
  ckSaveProd(){const d=S.kcDraft||{},o=S.ckOpen,name=String(d.name||'').trim(),unit=String(d.unit||'').trim(),y=num(d.yield);
    if(!name||!unit){toast(t('kc_needName'));return}if(!(y>0)){toast(t('kc_needYield'));return}
    const lines=(d.lines||[]).filter(l=>l.item&&num(l.qty)>0).map(l=>({item:l.item,qty:r4(num(l.qty))}));if(!lines.length){toast(t('kc_needLines'));return}
    const id=o.id==='new'?hrId('CKP'):o.id,old=Object.assign({},ckProd(id)||{});delete old.id;
    guard(async()=>{await X.put('ckItems',id,Object.assign({},old,{name,unit,yield:y,lines,off:d.off==='1',at:old.at||nowIso(),updatedAt:nowIso()}));S.ckOpen=null;S.kcDraft=null},()=>t('st_saved'))},
  ckProduce(){const d=S.kcDraft||{},p=ckProd(d.item),n=num(d.n);if(!p){toast(t('kc_pickProd'));return}if(!(n>0)){toast(t('kc_needQtyN'));return}
    const need=(p.lines||[]).map(l=>({item:l.item,q:r3(ckToStock(l.item,(+l.qty||0)*n))})).filter(x=>x.q>0);
    const short=need.filter(x=>ckQ(x.item)<x.q-1e-9);if(short.length){toast(t('kc_short',{x:short.map(x=>ckName(x.item)).join('، ')}));return}
    const lines=need.map(x=>({item:x.item,qty:x.q,val:r4(ckOutVal(x.item,x.q))})),cost=r4(lines.reduce((s0,l)=>s0+l.val,0)),out=r3(num(d.out)>0?num(d.out):(+p.yield||0)*n);
    if(!(out>0)){toast(t('kc_needQtyN'));return}const unit=r4(cost/out),num_=ckNum(S.ckBatches),id=hrId('CKB'),ref='B-'+num_;
    guard(async()=>{await ckApply([...lines.map(l=>[l.item,-l.qty,-l.val]),[p.id,out,cost]],'prod',ref);
      for(const l of lines)await ckExpUse(l.item,l.qty);
      await X.put('ckBatches',id,{num:num_,item:p.id,n,out,lines,cost,unit,exp:isDay(d.exp)?d.exp:'',at:nowIso(),by:ckBy()});
      if(isDay(d.exp))await X.put('exp',hrId('EX'),{place:'@ck',item:p.id,name:p.name,qty:out,left:out,exp:d.exp,status:'open',at:nowIso(),by:ckBy(),src:id});
      await X.upd('ckItems',p.id,{lastCost:unit,lastAt:nowIso()});S.ckOpen=null;S.kcDraft=null},()=>t('kc_produced'))},
  ckSaveCount(){const C=S.ckCount||{},rows=[];Object.keys(C).forEach(id=>{if(C[id]===''||C[id]==null)return;const c=num(C[id]),q=ckQ(id),diff=r3(c-q);if(!isFinite(c)||c<0||!diff)return;
      rows.push([id,diff,diff<0?-ckOutVal(id,-diff):diff*ckUnitCost(id)])});
    if(!rows.length){toast(t('kc_needQty'));return}guard(async()=>{await ckApply(rows,'count','');for(const [id,q] of rows)if(q<0)await ckExpUse(id,-q);S.ckOpen=null;S.ckCount={}},()=>t('kc_countedOk'))},
  ckSendSup(){const d=S.kcDraft||{},lines=(d.lines||[]).filter(l=>l.item&&num(l.qty)>0).map(l=>({item:l.item,qty:r3(num(l.qty))}));if(!lines.length){toast(t('kc_needQty'));return}
    guard(async()=>{await X.put('ckSupply',hrId('CKS'),{num:ckNum(S.ckSupply),lines,note:String(d.note||'').trim(),status:'req',at:nowIso(),by:ckBy()});S.ckOpen=null;S.kcDraft=null},()=>t('kc_reqOk'))},
  ckSupDecide(el){const r=(S.ckSupply||[]).find(x=>x.id===S.ckOpen.id);if(!r)return;const st=el.dataset.k,tm=nowIso();
    if(st!=='sent'){guard(async()=>{await X.upd('ckSupply',r.id,{status:st,sentAt:tm,sentBy:ckBy()});S.ckOpen=null},()=>t('st_saved'));return}
    const lines=r.lines.map((l,i)=>({item:l.item,qty:l.qty,sent:r3(Math.max(0,ckQv(i,Math.min(+l.qty,Math.max(0,stockQty(l.item)))))),cost:r4(typeof itemCost==='function'?itemCost(l.item):0)}));
    if(!lines.some(l=>l.sent>0)){toast(t('kc_needQty'));return}
    guard(async()=>{await stockApply(lines.filter(l=>l.sent>0).map(l=>[l.item,-l.sent]),'issue','CK-'+r.num,t('r_central'));
      await X.upd('ckSupply',r.id,{status:'sent',lines,sentAt:tm,sentBy:ckBy()});S.ckOpen=null},()=>t('kc_sentOk'))},
  ckSupRecv(){const r=(S.ckSupply||[]).find(x=>x.id===S.ckOpen.id);if(!r||r.status!=='sent')return;
    guard(async()=>{await ckApply(r.lines.filter(l=>+l.sent>0).map(l=>[l.item,+l.sent,(+l.sent)*(+l.cost||0)]),'in','S-'+r.num);
      await X.upd('ckSupply',r.id,{status:'received',recvAt:nowIso(),recvBy:ckBy()});S.ckOpen=null},()=>t('kc_recvOk'))},
  ckSendOrd(){const d=S.kcDraft||{},lines=(d.lines||[]).filter(l=>l.item&&num(l.qty)>0).map(l=>({item:l.item,qty:r3(num(l.qty))}));if(!lines.length){toast(t('kc_needQty'));return}
    const mine=(S.ckOrders||[]).filter(x=>x.branch===S.branch);
    guard(async()=>{await X.put('ckOrders',hrId('CKO'),{num:ckNum(mine),branch:S.branch,lines,note:String(d.note||'').trim(),status:'req',at:nowIso(),by:ckBy()});S.ckOpen=null;S.kcDraft=null},()=>t('kc_reqOk'))},
  ckOrdDecide(el){const r=(S.ckOrders||[]).find(x=>x.id===S.ckOpen.id);if(!r)return;const st=el.dataset.k,tm=nowIso();
    if(st!=='sent'){guard(async()=>{await X.upd('ckOrders',r.id,Object.assign({status:st},st==='rejected'?{sentAt:tm,sentBy:ckBy()}:{}));S.ckOpen=null},()=>t('st_saved'));return}
    const lines=r.lines.map((l,i)=>{const s=r3(Math.max(0,ckQv(i,Math.min(+l.qty,Math.max(0,ckQ(l.item))))));return{item:l.item,qty:l.qty,sent:s,cost:s>0?r4(ckOutVal(l.item,s)/s):0}});
    if(!lines.some(l=>l.sent>0)){toast(t('kc_needQty'));return}
    const over=lines.filter(l=>l.sent>ckQ(l.item)+1e-9);if(over.length){toast(t('kc_short',{x:over.map(l=>ckName(l.item)).join('، ')}));return}
    const total=r2p(lines.reduce((s0,l)=>s0+l.sent*l.cost,0));
    guard(async()=>{await ckApply(lines.filter(l=>l.sent>0).map(l=>[l.item,-l.sent,-(l.sent*l.cost)]),'out','CK-'+r.num,{branch:r.branch});
      for(const l of lines){if(!(l.sent>0))continue;const e=await ckExpUse(l.item,l.sent);if(e.length)l.exps=e}
      await X.upd('ckOrders',r.id,{status:'sent',lines,total,sentAt:tm,sentBy:ckBy()});S.ckOpen=null},()=>t('kc_sentOk'))},
  ckOrdRecv(){const r=(S.ckOrders||[]).find(x=>x.id===S.ckOpen.id);if(!r||r.status!=='sent')return;
    const lines=r.lines.map((l,i)=>Object.assign({},l,{recv:r3(Math.max(0,ckQv(i,+l.sent||0)))}));
    guard(async()=>{if(typeof bstockApply==='function')await bstockApply(r.branch,lines.filter(l=>l.recv>0).map(l=>[l.item,l.recv]),'recv','CK-'+r.num);
      for(const l of lines)for(const e of ckExpSplit(l.exps,l.recv))await X.put('exp',hrId('EX'),{place:r.branch,item:l.item,name:ckName(l.item),qty:e.qty,left:e.qty,exp:e.exp,status:'open',at:nowIso(),by:ckBy(),src:r.id});
      await X.upd('ckOrders',r.id,{status:'received',lines,recvAt:nowIso(),recvBy:ckBy()});S.ckOpen=null},()=>t('kc_recvOk'))},
  ckPrint(){const r=(S.ckOrders||[]).find(x=>x.id===(S.ckOpen||{}).id);if(r)ckPrintNote(r,window.open('','_blank'))}
});
document.addEventListener('input',ev=>{const el=ev.target;if(!el||!el.dataset)return;const k=el.dataset.in;
  if(k==='ckF'&&S.kcDraft){S.kcDraft[el.dataset.f]=el.value;return}
  if(k==='ckL'&&S.kcDraft){const l=S.kcDraft.lines[+el.dataset.i];if(l)l[el.dataset.f]=el.value;return}
  if(k==='ckQ'){(S.ckQty||(S.ckQty={}))[el.dataset.i]=el.value;return}
  if(k==='ckC'){(S.ckCount||(S.ckCount={}))[el.dataset.k]=el.value}});
document.addEventListener('change',ev=>{const el=ev.target;if(!el||!el.dataset)return;const k=el.dataset.in;
  if(k==='ckF'&&S.kcDraft){S.kcDraft[el.dataset.f]=el.value;render()}
  else if(k==='ckL'&&S.kcDraft){const l=S.kcDraft.lines[+el.dataset.i];if(l){l[el.dataset.f]=el.value;render()}}
  else if(el.id==='ckMonth'&&/^\d{4}-\d{2}$/.test(el.value)){S.kcMonth=el.value;render()}});

/* ---------- data ---------- */
const CK_READ=['central','manager','finance'];
function ckLoadDemo(){const r=S.role,o=MEM('ckstock');S.ckStock=o&&!Array.isArray(o)?o:{items:{}};S.ckItems=r==='warehouse'?[]:MEM('ckItems');
  S.ckBatches=CK_READ.includes(r)?MEM('ckBatches'):[];
  S.ckSupply=['central','warehouse','manager'].includes(r)?MEM('ckSupply'):[];
  S.ckOrders=r==='branch'?MEM('ckOrders').filter(x=>x.branch===S.branch):CK_READ.includes(r)?MEM('ckOrders'):[]}
function ckStart(u,onErr){const r=S.role;if(![...CK_READ,'warehouse','branch'].includes(r))return;
  const list=(q,key)=>u.push(q.onSnapshot(s=>{S[key]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  if(r!=='warehouse'){list(db.collection('ckItems'),'ckItems');u.push(db.doc('ckstock/main').onSnapshot(s=>{S.ckStock=s.exists?s.data():{items:{}};render()},onErr))}
  if(CK_READ.includes(r)){list(db.collection('ckBatches'),'ckBatches');list(db.collection('ckOrders'),'ckOrders')}
  if(['central','warehouse','manager'].includes(r))list(db.collection('ckSupply'),'ckSupply');
  if(r==='branch')list(db.collection('ckOrders').where('branch','==',S.branch),'ckOrders');
  if(r==='central')u.push(db.doc('config/costs').onSnapshot(s=>{S.costs=s.exists&&s.data().items?s.data().items:{};render()},onErr))}

/* ---------- pages ---------- */
const ckN=(L,st)=>(L||[]).filter(x=>x.status===st);
const ckOld=L=>L.some(x=>Date.now()-new Date(x.at).getTime()>86400000);
EXT.tabs.push(
  {k:'ckOrders',l:'tab_ckOrders',roles:['central'],view:ckOrdersView,badge:()=>{const L=ckN(S.ckOrders,'req');return L.length?{b:L.length,late:ckOld(L)}:0}},
  {k:'ckProd',l:'tab_ckProd',roles:['central','manager'],g:'inv',view:ckProdView},
  {k:'ckStock',l:'tab_ckStock',roles:['central','manager'],g:'inv',view:ckStockView},
  {k:'ckSupply',l:'tab_ckSupply',roles:['central'],view:ckSupplyView,badge:()=>{const n=ckN(S.ckSupply,'sent').length;return n?{b:n}:0}},
  {k:'ckSupply',l:'tab_ckSupplyWh',roles:['warehouse'],view:ckSupplyView,badge:()=>{const L=ckN(S.ckSupply,'req');return L.length?{b:L.length,late:ckOld(L)}:0}},
  {k:'ckProds',l:'tab_ckProds',roles:['central','manager'],g:'inv',view:ckProdsView},
  {k:'ckCost',l:'tab_ckCost',roles:['manager','finance'],g:'rep',view:ckCostView},
  {k:'ckOrd',l:'tab_ckOrd',roles:['branch'],g:'ord',view:ckBrView,when:()=>ckProds().length>0||(S.ckOrders||[]).length>0,badge:()=>{const n=ckN(S.ckOrders,'sent').length;return n?{b:n}:0}});
EXT.sheets.push(()=>S.ckOpen?ckSheet():'');
EXT.close.push(()=>{S.ckOpen=null;S.kcDraft=null;S.ckQty={};S.ckCount={}});
if(typeof NAV_ICON!=='undefined')Object.assign(NAV_ICON,{ckOrders:'inbox',ckProd:'flask',ckStock:'box',ckSupply:'truck',ckProds:'book',ckCost:'pie',ckOrd:'store'});
if(typeof NAV_MAP!=='undefined'){Object.assign(NAV_MAP.manager,{ckProd:'inv',ckStock:'inv',ckProds:'inv',ckCost:'rep'});Object.assign(NAV_MAP.finance,{ckCost:'rep'})}

/* kitchen products are items in a branch's stock: their name, and their cost from the last batch */
{const _ii=invItem;invItem=function(id){const p=(typeof ITEM==='undefined'||!ITEM[id])&&ckProd(id);return p?{id,name:p.name,unit:p.unit||'',made:true}:_ii(id)}}
if(typeof unitCostOf==='function'){const _uc=unitCostOf;unitCostOf=function(id,depth){const p=ckProd(id);if(p&&!(+itemCost(id)>0))return ckUnitCost(id);return _uc(id,depth)}}
/* the kitchen's own pages first (expiry after its stock), the shared pages (workspace, guide, messages) last */
{const _t=tabsFor,END=['ws','guide','archive','mail'];tabsFor=function(){const L=_t();if(S.role!=='central')return L;const ck=L.filter(x=>/^ck[A-Z]/.test(x.k)),mid=L.filter(x=>!ck.includes(x)&&!END.includes(x.k));return[...ck.slice(0,3),...mid,...ck.slice(3),...L.filter(x=>END.includes(x.k))]}}

/* Maskob — ideas board batch 4: stock, warehouse and purchasing.
   - Expiry dates (الصلاحيات): the warehouse and each branch record a received batch with a photo of the item and its
     expiry date; batches close to expiry (7 days) or expired show in the bell; operations sees all places.
       exp/{id}: {place:'@wh'|branch, item, name, qty, exp, photos, status:'open'|'used'|'disposed', at, by, src, doneAt, doneBy}
   - Warehouse purchase requests (طلبات الشراء): the warehouse sees the items at or below their minimum with a suggested
     quantity (up to the par level), asks a supplier for a quote and sends it to finance with the quote photo; finance
     approves on credit or approves and records the transfer, which writes the supplier invoice (and its payment) so the
     supplier statement and the journal follow; the warehouse receives on a goods received note (quantities, expiry
     dates) that updates the stock and its average cost and can be printed.
       purReq/{id}: {num, supplierId, supplier, lines:[{item, qty, price}], vat, total, note, photos, status:'quote'|'approved'|'paid'|'rejected'|'received',
                     at, by, apAt, apBy, apNote, payRef, supInv, recvAt, recvBy, recvNote, recv:[{item, qty, exp}]}
   - Supplier price changes: each quoted price is compared with the last price of the same item from the same supplier
     (warehouse requests and branch purchase orders); changes are listed and flagged to finance.
   - Catalog items carry their kind (stock material or product) and their ingredient unit with its conversion. */
const EXP_SOON=7;
const expList=place=>(S.exps||[]).filter(x=>x.status==='open'&&(!place||x.place===place));
const expDays=x=>dayDiff(dayKey(Date.now()),x.exp);
const expAlerts=place=>expList(place).filter(x=>isDay(x.exp)&&expDays(x)<=EXP_SOON);
const expPlace=()=>S.role==='warehouse'?'@wh':S.role==='central'?'@ck':S.role==='branch'?S.branch:'';
const expName=x=>x.item&&ITEM[x.item]?nameOf_(ITEM[x.item]):(x.name||x.item||'—');
function expPill(x){const d=expDays(x);return`<span class="pill ${d<0?'li-expired':d<=EXP_SOON?'ms-progress':'ms-done'}">${esc(d<0?t('ex_expired'):d===0?t('ex_today'):t('ex_left',{n:d}))}</span>`}
function expiryView(){const pl=expPlace(),all=S.role==='manager',L=[...(S.exps||[])].filter(x=>(!pl||x.place===pl)&&(S.exF==='done'?x.status!=='open':x.status==='open')).sort((a,c)=>String(a.exp).localeCompare(String(c.exp)));
  const al=expAlerts(pl);
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_expiry')}</h2>${all?'':`<button class="btn btn-sun" data-act="exNewB">+ ${t('ex_new')}</button>`}</div>
  <p class="hint">${esc(t('ex_hint',{n:EXP_SOON}))}</p>
  <div class="stats">${kpi(t('ex_expiredN'),al.filter(x=>expDays(x)<0).length,al.some(x=>expDays(x)<0)?'warn':'')}${kpi(t('ex_soonN',{n:EXP_SOON}),al.filter(x=>expDays(x)>=0).length)}${kpi(t('ex_open'),expList(pl).length)}</div>
  <div class="filters"><button class="chip" aria-pressed="${S.exF!=='done'}" data-act="exF" data-k="">${t('ex_open')}</button><button class="chip" aria-pressed="${S.exF==='done'}" data-act="exF" data-k="done">${t('ex_closed')}</button></div>
  <div class="list">${L.slice(0,150).map(x=>`<button class="oc" data-act="exOpenB" data-id="${esc(x.id)}"><span style="flex:1;min-width:0"><span class="t">${esc(expName(x))}${all?` <span class="tag">${esc(placeL(x.place))}</span>`:''}</span><span class="s">${esc(t('ex_date'))}: ${esc(dateLabel(x.exp))}${x.qty?' · '+esc(t('st_qty'))+': '+esc(invFmt(x.left!=null&&x.status==='open'?x.left:x.qty))+(x.left!=null&&x.status==='open'&&+x.left!==+x.qty?' / '+esc(invFmt(x.qty)):''):''}${x.by?' · '+esc(x.by):''}</span></span>
    <span class="side">${x.status==='open'?expPill(x):`<span class="pill">${esc(t('ex_s_'+x.status))}</span>`}</span></button>`).join('')||`<div class="empty">${esc(t('ex_none'))}</div>`}</div>`}
function expSheet(){const isNew=S.exOpenB==='new',x=isNew?null:(S.exps||[]).find(y=>y.id===S.exOpenB);if(!isNew&&!x)return'';
  if(isNew){const d=S.hrDraft||{},pl=expPlace();
    const body=`<div class="sl-grid hr-grid">${hrSel('item',t('ex_item'),[['',t('ex_other')],...ITEMS.map(it=>[it.id,nameOf_(it)+' ('+unitL(it.uk)+')'])])}${d.item?'':hrIn('name',t('ex_name'))}${hrIn('qty',t('st_qty'),'number')}${hrIn('exp',t('ex_date'),'date')}</div>
      ${expScanBtn('expScanIn')}${expShot()}`;
    return hrSheetWrap(t('ex_new'),body,`<span class="spacer"></span><button class="btn btn-sun" data-act="exSaveB" ${S.busy?'disabled':''}>${t('waSave')}</button>`)}
  const mine=x.place===expPlace()&&x.status==='open';
  const body=`<div class="box"><b>${esc(expName(x))}</b> · ${esc(placeL(x.place))}<div class="hint">${esc(t('ex_date'))}: <b>${esc(dateLabel(x.exp))}</b>${x.qty?' · '+esc(t('st_qty'))+': '+esc(invFmt(x.qty)):''} · ${esc(x.by||'')} · ${esc(when(x.at))}</div>${x.status==='open'?`<div style="margin-top:6px">${expPill(x)}</div>`:`<div class="hint">${esc(t('ex_s_'+x.status))} · ${esc(x.doneBy||'')} ${esc(x.doneAt?when(x.doneAt):'')}</div>`}</div>
    ${typeof phBlock==='function'&&x.photos?phBlock('exp',x.id,{readOnly:true,title:'ex_photo',branch:x.place==='@wh'?'':x.place}):''}`;
  return hrSheetWrap(t('tab_expiry'),body,mine?`<button class="btn btn-bad" data-act="exDone" data-k="disposed">${t('ex_s_disposed')}</button><span class="spacer"></span><button class="btn btn-sun" data-act="exDone" data-k="used">${t('ex_s_used')}</button>`:'')}

/* ---------- supplier prices ---------- */
const prSupKey=x=>x.supplierId||String(x.supplier||'').trim();
function prPriceLog(){const L=[];
  (S.purReq||[]).filter(r=>r.status!=='rejected').forEach(r=>(r.lines||[]).forEach(l=>{if(+l.price>0)L.push({sup:prSupKey(r),supName:r.supplier,item:l.item,price:+l.price,at:r.at,ref:r.id})}));
  (S.pos||[]).filter(p=>p.status!=='rejected').forEach(p=>(p.lines||[]).forEach(l=>{if(+l.price>0&&l.item)L.push({sup:prSupKey(p),supName:p.supplier,item:l.item,price:+l.price,at:p.at,ref:p.id})}));
  return L.sort((a,b)=>String(a.at).localeCompare(String(b.at)))}
function prLast(sup,item,before,log){let best=null;(log||prPriceLog()).forEach(x=>{if(x.sup===sup&&x.item===item&&String(x.at)<String(before))best=x});return best}
function prChanges(r,log){log=log||prPriceLog();return(r.lines||[]).map(l=>{const b=prLast(prSupKey(r),l.item,r.at,log);return b&&+l.price>0&&Math.abs(+l.price-b.price)>0.004?{item:l.item,from:b.price,to:+l.price,pct:Math.round((+l.price-b.price)/b.price*1000)/10}:null}).filter(Boolean)}
function prRecentChanges(days){const log=prPriceLog(),since=new Date(Date.now()-days*864e5).toISOString(),out=[];
  log.forEach(x=>{if(String(x.at)<since)return;const b=prLast(x.sup,x.item,x.at,log);if(b&&Math.abs(x.price-b.price)>0.004)out.push({sup:x.supName||x.sup,item:x.item,from:b.price,to:x.price,pct:Math.round((x.price-b.price)/b.price*1000)/10,at:x.at})});return out.reverse()}
const prItemName=id=>ITEM[id]?nameOf_(ITEM[id]):(typeof invItem==='function'?invItem(id).name:id);
const prTotal=r=>r2p((r.lines||[]).reduce((s0,l)=>s0+(+l.qty||0)*(+l.price||0),0));
/* items at or below their minimum, with a quantity up to the par level (or twice the minimum) */
function prShort(){return(typeof stockLow==='function'?stockLow():[]).map(it=>{const q=Math.max(0,stockQty(it.id)),m=+(stockOf(it.id).min||0),par=it.par!=null?+it.par:0;
  return{item:it.id,qty:r2p(Math.max(par>q?par-q:m*2-q,1))}})}

/* ---------- purchase requests ---------- */
const PR_ST=['quote','approved','paid','received','rejected'];
function purReqView(){const wh=S.role==='purchasing',f=S.prF||(S.role==='finance'?'quote':S.role==='warehouse'?'approved':''),L=[...(S.purReq||[])].filter(r=>!f||r.status===f).sort((a,c)=>String(c.at).localeCompare(String(a.at)));
  const short=wh?prShort():[],ch=prRecentChanges(30),log=prPriceLog();
  return`<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><h2>${t('tab_purReq')}</h2>${wh?`<button class="btn btn-sun" data-act="prNew">+ ${t('pq_new')}</button>`:''}</div>
  <p class="hint">${esc(t(wh?'pq_hintBuy':S.role==='warehouse'?'pq_hintWhR':'pq_hintFin'))}</p>
  ${wh&&short.length?`<div class="box" style="margin-bottom:10px"><b>${esc(t('pq_short',{n:short.length}))}</b><div class="hint">${short.slice(0,12).map(s=>esc(prItemName(s.item))+' ('+esc(invFmt(s.qty))+')').join(' · ')}${short.length>12?' …':''}</div>
    <button class="btn btn-navy rp-btn" data-act="prNew" data-k="short" style="margin-top:8px">${t('pq_fromShort')}</button></div>`:''}
  <div class="filters"><button class="chip" aria-pressed="${!f}" data-act="prF" data-k="">${t('f_all')}</button>${PR_ST.map(k=>`<button class="chip" aria-pressed="${f===k}" data-act="prF" data-k="${k}">${esc(t('pq_s_'+k))}</button>`).join('')}</div>
  <div class="list">${L.slice(0,100).map(r=>{const c=prChanges(r,log);return`<button class="oc" data-act="prOpen" data-id="${esc(r.id)}"><span style="flex:1;min-width:0"><span class="t">#${esc(r.num||'')} · ${esc(r.supplier||'—')}</span><span class="s">${esc((r.lines||[]).length)} ${esc(t('pq_items'))} · ${esc(when(r.at))}${c.length?' · <b class="mis">'+esc(t('pq_priceCh',{n:c.length}))+'</b>':''}</span></span>
    <span class="side"><b class="num">${esc(sar2(r.total||prTotal(r)))}</b><span class="pill ${r.status==='received'?'ms-done':r.status==='rejected'?'li-expired':'ms-progress'}">${esc(t('pq_s_'+r.status))}</span></span></button>`}).join('')||`<div class="empty">${esc(t('pq_none'))}</div>`}</div>
  <div class="rp-sec"><h3>${t('pq_chTitle')}</h3>${ch.length?`<div class="scroll"><table class="tbl fn-tbl"><thead><tr><th>${t('st_supplier')}</th><th>${t('ex_item')}</th><th>${t('pq_old')}</th><th>${t('pq_newP')}</th><th>%</th><th>${t('sl_day')}</th></tr></thead><tbody>
    ${ch.slice(0,50).map(x=>`<tr><td>${esc(x.sup)}</td><td>${esc(prItemName(x.item))}</td><td class="n">${sar2(x.from)}</td><td class="n">${sar2(x.to)}</td><td class="n ${x.pct>0?'mis':''}">${x.pct>0?'+':''}${x.pct}%</td><td>${esc(dateLabel(String(x.at).slice(0,10)))}</td></tr>`).join('')}</tbody></table></div>`:`<p class="hint">${esc(t('pq_noCh'))}</p>`}</div>`}
function prSheet(){
  if(S.prOpen==='new'){const d=S.prDraft||{lines:[]},sups=typeof poSups==='function'?poSups():[];const opts=[['',t('st_pickItem')],...ITEMS.map(it=>[it.id,nameOf_(it)+' ('+unitL(it.uk)+')'])];
    const body=`<div class="sl-grid hr-grid">${sups.length?hrSel('supplierId',t('st_supplier'),[['',t('pq_pickSup')],...sups.map(s=>[s.id,s.name])]):''}${hrIn('supplier',t('pq_supName'))}${hrIn('vat',t('pq_vat'),'number')}</div>
      <div class="st-lines">${d.lines.map((l,i)=>{const b=prLast(prSupKey(d),l.item,'9999');return`<div class="row st-line"><select class="field" id="pql-item-${i}" data-in="pqLine" data-i="${i}" data-f="item" style="flex:3;min-width:180px">${opts.map(([v,lab])=>`<option value="${esc(v)}" ${l.item===v?'selected':''}>${esc(lab)}</option>`).join('')}</select>
        <input class="field num" id="pql-qty-${i}" data-in="pqLine" data-i="${i}" data-f="qty" inputmode="decimal" dir="ltr" placeholder="${esc(t('st_qty'))}" value="${esc(l.qty??'')}" style="flex:1;min-width:80px">
        <input class="field num" id="pql-price-${i}" data-in="pqLine" data-i="${i}" data-f="price" inputmode="decimal" dir="ltr" placeholder="${esc(t('st_unitCost'))}${b?' ('+sar2(b.price)+')':''}" value="${esc(l.price??'')}" style="flex:1;min-width:100px">
        <button class="x" data-act="pqLineDel" data-i="${i}" aria-label="${esc(t('del'))}">×</button></div>`}).join('')}</div>
      <button class="btn btn-ghost rp-btn" data-act="pqLineAdd">+ ${t('st_addLine')}</button>
      <p class="hint" id="pqTot">${esc(t('pq_total'))}: <b class="num">${esc(sar2(prTotal(d)))}</b> ${t('sar')}</p>
      <label style="display:block;margin-top:8px"><span class="hint">${t('hr_note')}</span><input class="field" id="hr-note" data-in="hrF" data-f="note" dir="auto" value="${esc(d.note||'')}"></label>
      ${typeof phBlock==='function'?phBlock('purReq',null,{title:'pq_quote',required:'pq_quoteNeed'}):''}`;
    return hrSheetWrap(t('pq_new'),body,`<span class="spacer"></span><button class="btn btn-sun" data-act="prSend" ${S.busy?'disabled':''}>${t('pq_send')}</button>`)}
  const r=(S.purReq||[]).find(x=>x.id===S.prOpen);if(!r)return'';const fin=S.role==='finance'&&r.status==='quote',recv=S.role==='warehouse'&&['approved','paid'].includes(r.status);
  const ch=prChanges(r),chOf=id=>ch.find(c=>c.item===id),R=S.prRecv||{};
  const body=`<div class="box"><div><b>#${esc(r.num||'')} · ${esc(r.supplier||'')}</b> <span class="pill">${esc(t('pq_s_'+r.status))}</span></div><div class="hint">${esc(r.by||'')} · ${esc(when(r.at))}${r.note?' · '+esc(r.note):''}${r.apBy?' · '+esc(t('bc_decided',{b:r.apBy,d:when(r.apAt)})):''}${r.apNote?' · '+esc(r.apNote):''}${r.payRef?' · '+esc(t('pq_payRef'))+': <span dir="ltr">'+esc(r.payRef)+'</span>':''}</div></div>
    <div class="scroll"><table class="tbl"><thead><tr><th>${t('ex_item')}</th><th>${t('st_qty')}</th><th>${t('st_unitCost')}</th><th>${t('pq_total')}</th>${recv?`<th>${t('pq_recvQty')}</th><th>${t('ex_date')}</th>`:r.recv?`<th>${t('pq_recvQty')}</th>`:''}</tr></thead><tbody>
    ${(r.lines||[]).map((l,i)=>{const c=chOf(l.item),rv=(r.recv||[]).find(x=>x.item===l.item);return`<tr><td>${esc(prItemName(l.item))}${c?`<div class="hint ${c.pct>0?'mis':''}">${esc(t('pq_was',{p:sar2(c.from)}))} (${c.pct>0?'+':''}${c.pct}%)</div>`:''}</td><td class="n">${esc(invFmt(l.qty))}</td><td class="n">${sar2(l.price)}</td><td class="n">${sar2((+l.qty||0)*(+l.price||0))}</td>
      ${recv?`<td><input class="field num" id="pqr-q-${i}" data-in="pqRecv" data-i="${i}" data-f="qty" inputmode="decimal" dir="ltr" value="${esc((R[i]||{}).qty??l.qty)}" style="width:90px"></td><td><div class="row" style="gap:4px;flex-wrap:nowrap"><input class="field" type="date" id="pqr-e-${i}" data-in="pqRecv" data-i="${i}" data-f="exp" value="${esc((R[i]||{}).exp||'')}" style="width:auto">${expScanBtn('pqScan-'+i,i)}</div></td>`:r.recv?`<td class="n">${esc(invFmt(rv?rv.qty:0))}</td>`:''}</tr>`}).join('')}
    <tr class="tot"><td><b>${t('pq_total')}</b></td><td></td><td>${r.vat?esc(t('pq_vat'))+': '+sar2(r.vat):''}</td><td class="n"><b>${sar2(r.total||prTotal(r))}</b></td>${recv?'<td></td><td></td>':r.recv?'<td></td>':''}</tr></tbody></table></div>
    ${typeof phBlock==='function'&&r.photos?phBlock('purReq',r.id,{readOnly:true,title:'pq_quote'}):''}
    ${fin?`<div class="sl-grid hr-grid" style="margin-top:8px">${typeof bankPick==='function'?bankPick('pqBank',S.prBank):''}<label><span class="hint">${t('pq_payRef')}</span><input class="field" id="pqPayRef" data-in="pqPayRef" dir="ltr" value="${esc(S.prPayRef||'')}"></label><label><span class="hint">${t('bc_decNote')}</span><input class="field" id="pqDec" data-in="pqDec" dir="auto" value="${esc(S.prDec||'')}"></label></div><p class="hint">${esc(t('pq_finHint'))}</p>`:''}
    ${recv?`<label style="display:block;margin-top:8px"><span class="hint">${t('pq_recvNote')}</span><input class="field" id="pqRecvNote" data-in="pqRecvNote" dir="auto" value="${esc(S.prRecvNote||'')}"></label><p class="hint">${esc(t('pq_recvHint'))}</p>`:''}`;
  const foot=fin?`<button class="btn btn-bad" data-act="prDecide" data-k="rejected">${t('xf_reject')}</button><span class="spacer"></span><button class="btn btn-navy" data-act="prDecide" data-k="approved">${t('pq_apCredit')}</button><button class="btn btn-sun" data-act="prDecide" data-k="paid" ${S.busy?'disabled':''}>${t('pq_apPaid')}</button>`
    :recv?`<span class="spacer"></span><button class="btn btn-sun" data-act="prReceive" ${S.busy?'disabled':''}>${t('pq_receive')}</button>`
    :r.status==='received'?`<span class="spacer"></span><button class="btn btn-ghost" data-act="prGrn">${t('pq_grn')}</button>`:'';
  return hrSheetWrap(t('tab_purReq'),body,foot)}
function prGrnPrint(r,win){const rows=(r.lines||[]).map((l,i)=>{const rv=(r.recv||[]).find(x=>x.item===l.item)||{};const it=ITEM[l.item];
  return`<tr><td>${i+1}</td><td>${esc(prItemName(l.item))}</td><td>${esc(it?unitL(it.uk):'')}</td><td>${esc(invFmt(l.qty))}</td><td>${esc(invFmt(rv.qty||0))}</td><td>${esc(rv.exp?dmy(rv.exp):'—')}</td><td>${nfmt(l.price)}</td></tr>`}).join('');
  printDoc('نموذج استلام بضاعة','Goods Received Note','No. '+esc(r.num||'')+' &nbsp;·&nbsp; '+dmy(String(r.recvAt||'').slice(0,10)),
    `<table class="info"><tr><td>المورد / Supplier</td><td>${esc(r.supplier||'—')}</td></tr><tr><td>طلب الشراء / Purchase request</td><td>#${esc(r.num||'')}</td></tr>${r.recvNote?`<tr><td>ملاحظات / Notes</td><td>${esc(r.recvNote)}</td></tr>`:''}</table>
    <table class="lines"><thead><tr><th>#</th><th>الصنف / Item</th><th>الوحدة / Unit</th><th>المطلوب / Ordered</th><th>المستلم / Received</th><th>الصلاحية / Expiry</th><th>السعر / Price</th></tr></thead><tbody>${rows}</tbody></table>`,
    [['أمين المستودع / Storekeeper',r.recvBy||''],['مندوب المورد / Supplier rep',''],['المالية / Finance','']],win)}

/* ---------- actions ---------- */
Object.assign(A,{
  exF(el){S.exF=el.dataset.k;render()},
  exNewB(){S.exOpenB='new';S.hrDraft={item:'',name:'',qty:'',exp:''};render()},
  exOpenB(el){S.exOpenB=el.dataset.id;render()},
  exSaveB(){const d=S.hrDraft||{},pl=expPlace();if(!pl)return;if(!d.item&&!String(d.name||'').trim()){toast(t('ex_needItem'));return}if(!isDay(d.exp)){toast(t('ex_needDate'));return}
    const ph=typeof phCount==='function'?phCount('exp',null):null;   // the expiry photo is optional (2026-12)
    const id=hrId('EX'),data={place:pl,item:d.item||'',name:d.item?'':String(d.name).trim(),qty:num(d.qty)||0,exp:d.exp,status:'open',at:nowIso(),by:S.userName||roleL(S.realRole||S.role),src:'manual'};if(ph>0)data.photos=ph;
    guard(async()=>{await X.put('exp',id,data);if(typeof phCommit==='function')await phCommit('exp',null,id,pl==='@wh'?'':pl);S.exOpenB=null;S.hrDraft=null},()=>t('st_saved'))},
  exDone(el){const x=(S.exps||[]).find(y=>y.id===S.exOpenB);if(!x)return;guard(async()=>{await X.upd('exp',x.id,{status:el.dataset.k,doneAt:nowIso(),doneBy:S.userName||roleL(S.realRole||S.role)});S.exOpenB=null},()=>t('st_saved'))},
  prF(el){S.prF=el.dataset.k;render()},
  prNew(el){const short=el&&el.dataset&&el.dataset.k==='short'?prShort():[];S.prOpen='new';S.prDraft={supplierId:'',supplier:'',vat:'',note:'',lines:short.length?short.map(s=>({item:s.item,qty:s.qty,price:''})):[{item:'',qty:'',price:''}]};S.hrDraft=S.prDraft;render()},
  pqLineAdd(){S.prDraft.lines.push({item:'',qty:'',price:''});render()},
  pqLineDel(el){S.prDraft.lines.splice(+el.dataset.i,1);if(!S.prDraft.lines.length)S.prDraft.lines.push({item:'',qty:'',price:''});render()},
  prSend(){const d=S.prDraft||{},sups=typeof poSups==='function'?poSups():[],sp=sups.find(s=>s.id===d.supplierId),name=sp?sp.name:String(d.supplier||'').trim();
    if(!name){toast(t('pq_needSup'));return}const lines=(d.lines||[]).filter(l=>l.item&&num(l.qty)>0).map(l=>({item:l.item,qty:num(l.qty),price:r2p(num(l.price))}));
    if(!lines.length){toast(t('st_needLines'));return}if(lines.some(l=>!(l.price>0))){toast(t('pq_needPrice'));return}
    const ph=typeof phCount==='function'?phCount('purReq',null):null;if(ph!=null&&!(ph>0)){toast(t('pq_quoteNeed'));return}
    const id=hrId('PQ'),numN=Math.max(0,...(S.purReq||[]).map(r=>+r.num||0))+1,vat=r2p(num(d.vat)),total=r2p(lines.reduce((s0,l)=>s0+l.qty*l.price,0)+vat);
    const data={num:numN,supplierId:sp?sp.id:'',supplier:name,lines,vat,total,note:String(d.note||'').trim(),status:'quote',at:nowIso(),by:S.userName||roleL(S.realRole||S.role)};if(ph!=null)data.photos=ph;
    guard(async()=>{await X.put('purReq',id,data);if(typeof phCommit==='function')await phCommit('purReq',null,id,'');S.prOpen=null;S.prDraft=null;S.hrDraft=null},()=>t('pq_sent'))},
  prOpen(el){S.prOpen=el.dataset.id;S.prDec='';S.prPayRef='';S.prRecv={};S.prRecvPh={};S.prRecvNote='';render()},
  prDecide(el){const r=(S.purReq||[]).find(x=>x.id===S.prOpen);if(!r)return;const st=el.dataset.k,tm=nowIso(),by=S.userName||roleL(S.realRole||S.role),ref=String(S.prPayRef||'').trim();
    if(st==='paid'&&!ref){toast(t('pq_needRef'));return}
    guard(async()=>{const f={status:st,apAt:tm,apBy:by,apNote:String(S.prDec||'').trim()};
      if(st!=='rejected'){const today=dayKey(Date.now()),sid=hrId('SI'),amount=r.total||prTotal(r),sup=(S.suppliers||[]).find(s=>s.id===r.supplierId);
        const inv={supplier:r.supplier,supplierId:r.supplierId||'',vatNo:sup&&sup.vatNo||'',number:'PQ-'+r.num,date:today,due:st==='paid'?today:addDays(today,sup&&+sup.termDays>0?+sup.termDays:30),amount,vat:+r.vat||0,
          payments:st==='paid'?[{date:today,amount,method:'bank',bankAcc:typeof gpBankOf==='function'?gpBankOf({method:'bank',bankAcc:S.prBank}):'',ref}]:[],note:t('pq_invNote',{n:r.num}),status:st==='paid'?'paid':'open',terms:st==='paid'?'cash':'credit',createdAt:tm,updatedAt:tm};
        await X.put('supInvoices',sid,inv);f.supInv=sid;if(st==='paid')f.payRef=ref}
      await X.upd('purReq',r.id,f);S.prOpen=null},()=>t(st==='rejected'?'lr_rejected':'fm_approved'))},
  prReceive(){const r=(S.purReq||[]).find(x=>x.id===S.prOpen);if(!r)return;const R=S.prRecv||{};
    const recv=(r.lines||[]).map((l,i)=>{const v=R[i]||{};return{item:l.item,qty:v.qty!=null&&v.qty!==''?num(v.qty):+l.qty,exp:isDay(v.exp)?v.exp:''}});
    if(!recv.some(x=>x.qty>0)){toast(t('st_needLines'));return}const tm=nowIso(),by=S.userName||roleL(S.realRole||S.role);
    guard(async()=>{const m={};recv.forEach(x=>{const l=r.lines.find(y=>y.item===x.item);const c=+(l&&l.price)||0;if(!(c>0)||!(x.qty>0)||typeof itemCost!=='function')return;
        const q0=Math.max(0,stockQty(x.item)),c0=itemCost(x.item);m[x.item]=r2p(c0>0&&q0>0?(q0*c0+x.qty*c)/(q0+x.qty):c)});
      if(Object.keys(m).length&&typeof saveCosts==='function')await saveCosts(m);
      await stockApply(recv.filter(x=>x.qty>0).map(x=>[x.item,x.qty]),'receive',r.supplier+' — PQ-'+r.num,S.prRecvNote||'');
      for(const [i,x] of recv.entries()){if(!x.exp||!(x.qty>0))continue;const eid=hrId('EX'),ph=(S.prRecvPh||{})[i];
        await X.put('exp',eid,Object.assign({place:'@wh',item:x.item,name:'',qty:x.qty,exp:x.exp,status:'open',at:tm,by,src:r.id},ph?{photos:1}:{}));
        if(ph&&typeof PH_STORE!=='undefined')try{await PH_STORE.put('exp',eid,'p0',ph,'')}catch(e){}}S.prRecvPh={};
      await X.upd('purReq',r.id,{status:'received',recv,recvAt:tm,recvBy:by,recvNote:String(S.prRecvNote||'').trim()});S.prRecv={}},()=>t('pq_received'))},
  prGrn(){const r=(S.purReq||[]).find(x=>x.id===S.prOpen);if(r)prGrnPrint(r,window.open('','_blank'))}
});
document.addEventListener('input',ev=>{const el=ev.target;if(!el||!el.dataset)return;const k=el.dataset.in;
  if(k==='pqLine'&&S.prDraft){const l=S.prDraft.lines[+el.dataset.i];if(!l)return;l[el.dataset.f]=el.value;const tt=document.getElementById('pqTot');if(tt)tt.innerHTML=esc(t('pq_total'))+': <b class="num">'+esc(sar2(prTotal({lines:S.prDraft.lines.map(x=>({qty:num(x.qty),price:num(x.price)}))})))+'</b> '+t('sar');return}
  if(k==='pqRecv'){const R=S.prRecv||(S.prRecv={});(R[el.dataset.i]||(R[el.dataset.i]={}))[el.dataset.f]=el.value;return}
  if(k==='pqBank')S.prBank=el.value;if(k==='pqDec')S.prDec=el.value;else if(k==='pqPayRef')S.prPayRef=el.value;else if(k==='pqRecvNote')S.prRecvNote=el.value});
document.addEventListener('change',ev=>{const el=ev.target;if(!el||!el.dataset)return;
  if(el.dataset.in==='pqLine'&&el.dataset.f==='item')render();if(el.dataset.in==='pqRecv'&&el.dataset.f==='exp'){const R=S.prRecv||(S.prRecv={});(R[el.dataset.i]||(R[el.dataset.i]={})).exp=el.value}
  if(el.id==='hr-item'&&S.exOpenB==='new')render();if(el.id==='catKind'){S.catKind=el.value;render()}});

/* ---------- data ---------- */
function soLoadDemo(){const r=S.role;S.exps=r==='warehouse'?MEM('exp').filter(x=>x.place==='@wh'):r==='central'?MEM('exp').filter(x=>x.place==='@ck'):r==='branch'?MEM('exp').filter(x=>x.place===S.branch):r==='manager'?MEM('exp'):[];
  S.purReq=['warehouse','finance','purchasing'].includes(r)?MEM('purReq'):[];if(r==='purchasing'){const c=MEM('supList');S.supList=c&&!Array.isArray(c)?c:S.supList||{}}}
function soStart(u,onErr){const r=S.role,list=(q,key)=>u.push(q.onSnapshot(s=>{S[key]=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()},onErr));
  if(r==='warehouse')list(db.collection('exp').where('place','==','@wh'),'exps');
  if(r==='central')list(db.collection('exp').where('place','==','@ck'),'exps');
  if(r==='purchasing'){u.push(db.doc('config/supList').onSnapshot(s=>{S.supList=s.exists?s.data():{};render()},onErr));u.push(db.collection('stock').onSnapshot(s=>{const m={};s.docs.forEach(d=>m[d.id]=d.data());S.stock=m;render()},onErr))}
  if(r==='branch')list(db.collection('exp').where('place','==',S.branch),'exps');
  if(r==='manager')list(db.collection('exp'),'exps');
  if(r==='warehouse'||r==='finance'||r==='purchasing')list(db.collection('purReq'),'purReq')}

const exBadge=()=>{const L=expAlerts(expPlace());return L.length?{b:L.length,late:L.some(x=>expDays(x)<0)}:0};
EXT.tabs.push({k:'expiry',l:'tab_expiry',roles:['warehouse','branch','manager','central'],view:expiryView,badge:exBadge},
  {k:'purReq',l:'tab_purReq',roles:['warehouse'],view:purReqView,badge:()=>{const n=(S.purReq||[]).filter(r=>['approved','paid'].includes(r.status)).length;return n?{b:n}:0}},
  {k:'purReq',l:'tab_purReq',roles:['purchasing'],view:purReqView,badge:()=>{const s=prShort(),open=new Set((S.purReq||[]).filter(r=>r.status==='quote'||r.status==='approved'||r.status==='paid').flatMap(r=>(r.lines||[]).map(l=>l.item))),n=s.filter(x=>!open.has(x.item)).length;return n?{b:n,late:s.some(x=>stockState(x.item)==='out'&&!open.has(x.item))}:0}},
  {k:'purReq',l:'tab_purReq',roles:['finance'],view:purReqView,badge:()=>{const L=(S.purReq||[]).filter(r=>r.status==='quote');if(!L.length)return 0;const log=prPriceLog();return{b:L.length,late:L.some(r=>prChanges(r,log).some(c=>c.pct>0))}}});
EXT.sheets.push(()=>S.exOpenB?expSheet():'',()=>S.prOpen?prSheet():'');
EXT.close.push(()=>{S.exOpenB=null;S.prOpen=null;S.prDraft=null});

/* ---------- the expiry date read from a photo of the label (Gemini); the photo stays with the batch ---------- */
const EXP_PROMPT='This photo shows a food or product package label. Find the EXPIRY date (EXP, Expiry, Best before, BB, Use by, ينتهي, تاريخ الانتهاء, صالح حتى). '+
  'Ignore the production date (PROD, MFG, PD, تاريخ الإنتاج). Answer with JSON only: {"exp":"YYYY-MM-DD" or null}. If only month and year are printed, use the last day of that month. '+
  'Dates on Saudi labels are usually day/month/year; Hijri years (14xx) must be converted to Gregorian.';
async function readExpAI(dataUrl){if(typeof aiModel!=='function'||!S.fb||!window.FIREBASE_CONFIG)throw new Error('offline');
  const data=dataUrl.split(',')[1];let last=null;
  for(const name of AI_MODELS){if(aiDead[name])continue;
    try{const m=await aiModel(name);
      const res=await Promise.race([m.generateContent([EXP_PROMPT,{inlineData:{mimeType:'image/jpeg',data}}]),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),25000))]);
      const j=JSON.parse(res.response.text().replace(/^\s*\x60\x60\x60(?:json)?|\x60\x60\x60\s*$/g,''));const v=j&&String(j.exp||'');
      return /^(20[2-9]\d)-\d{2}-\d{2}$/.test(v)&&isDay(v)?v:null}
    catch(e){last=e;if(/404|not found/i.test(String(e&&e.message)))aiDead[name]=true}}
  if(last)throw last;return null}
/* the expiry label photo taken with the button above: shown small, kept with the batch when it is saved (no separate item photos) */
const expShot=()=>{const p=typeof phGet==='function'?phGet('exp',null):null,x=p&&p.list[0];if(!x)return'';
  return`<div class="ph-block"><div class="ph-h"><b>${esc(t('ex_shot'))}</b></div><div class="ph-grid"><div class="ph-th"><button class="ph-img" data-act="phView" data-k="${esc(p.key)}" data-i="0" aria-label="${esc(t('ph_view'))}"><img src="${x.data}" alt=""></button><button class="ph-x" data-act="phDel" data-k="${esc(p.key)}" data-i="0" aria-label="${esc(t('del'))}">×</button></div></div></div>`};
const expScanBtn=(id,i)=>`<label class="btn btn-ghost rp-btn${S.exBusy===id?' busy':''}" style="cursor:pointer" title="${esc(t('ex_scan'))}">${typeof ico==='function'?ico('camera','b-ic'):'📷'}${i==null?esc(t(S.exBusy===id?'id_reading':'ex_scan2')):''}<input type="file" id="${id}" class="exp-scan" data-i="${i==null?'':i}" accept="image/*" capture="environment" hidden ${S.exBusy?'disabled':''}></label>`;
document.addEventListener('change',async ev=>{const el=ev.target;if(!el||!el.classList||!el.classList.contains('exp-scan')||!el.files||!el.files[0])return;
  const file=el.files[0],id=el.id,i=el.dataset.i;S.exBusy=id;render();
  try{const url=typeof phShrink==='function'?await phShrink(file):null;if(!url)throw new Error('img');
    if(id==='expScanIn'){if(typeof phEnsure==='function'){const pl=expPlace(),p=phEnsure('exp',null,{branch:pl==='@wh'?'':pl});p.list=[{pid:'p'+Date.now().toString(36),data:url,saved:false}]}}
    else(S.prRecvPh||(S.prRecvPh={}))[i]=url;
    let date=null,off=false;try{date=await readExpAI(url)}catch(e){off=String(e&&e.message)==='offline'}
    if(date){if(id==='expScanIn'){if(S.hrDraft)S.hrDraft.exp=date}else{const R=S.prRecv||(S.prRecv={});(R[i]||(R[i]={})).exp=date}toast(t('ex_scanDone'))}
    else toast(t(off?'id_offline':'ex_scanFail'))}
  catch(e){toast(t('ex_scanFail'))}
  S.exBusy=null;render()});

/* Maskob — side-menu order for the two busiest departments, and hiding pages a device does not use.
   Finance: reports, purchases & suppliers, money. Operations: orders, reports, stock, products, follow-up.
   Hidden pages are kept per role on the device; a page with something waiting is never hidden. */
const NAV_MAP={
  finance:{pnl:'rep',be:'rep',kpi:'rep',salesAll:'rep',menuEng:'rep',pcost:'rep',warn:'rep',offers:'rep',
    supinv:'buy',suppliers:'buy',supst:'buy',poMatch:'buy',costs:'buy',
    custodyAll:'money',ledger:'money',purReq:'buy',appInv:'money',reports:'rep',mcounts:'buy',expenses:'money',vouchers:'money',payroll:'money',advances:'money',apps:'money',cash:'money',close:'money',assets:'money',comply:'money'},
  manager:{pending:'ord',all:'ord',poAll:'ord',report:'rep',salesAll:'rep',kpi:'rep',offers:'rep',
    stock:'inv',bstockAll:'inv',prodAll:'inv',recipes:'inv',stockVal:'inv',xferAll:'inv',
    products:'menu',menuOff:'menu',menuEng:'menu',pcost:'menu',maintAll:'fol',visits:'fol',work:'fol',blogsAll:'fol',attend:'fol',opsCal:'fol',bestBr:'rep',content:'fol',mktStats:'rep',expiry:'inv',reports:'rep'}};
const hiddenKey=()=>'mk.hidden.'+S.role;
const hiddenTabs=()=>LS.get(hiddenKey(),[])||[];
{const _tabs=tabsFor;
  tabsFor=function(){let L=_tabs();const m=NAV_MAP[S.role];
    if(m)L=L.map(x=>{const o=Object.assign({},x);if(m[x.k])o.g=m[x.k];else delete o.g;return o});
    S._allTabs=L;const h=hiddenTabs();return h.length?L.filter(x=>!h.includes(x.k)||x.k===S.tab||x.k==='guide'||+x.b>0):L}}

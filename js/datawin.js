/* Maskob — lighter loading. Operations, finance and the general manager's dashboard load the fast-growing collections
   (daily sales, stock moves, production, counts) only for this month and the 3 before it. Choosing an older month in
   any month picker (or "load all history") loads further back. A branch loads only its own records, as before.
   S.dataFrom: 'YYYY-MM-01' of the oldest month loaded, '' = everything. */
const DATA_MONTHS=3;
function dataStartDefault(){const [y,m]=dayKey(Date.now()).slice(0,7).split('-').map(Number),d=new Date(Date.UTC(y,m-1-DATA_MONTHS,1));return d.toISOString().slice(0,10)}
const dataFrom=()=>S.dataFrom==null?dataStartDefault():S.dataFrom;
const dataLimited=()=>!!S.fb&&['manager','finance','dash'].includes(S.role)&&!!dataFrom();
/* a query narrowed to the loaded window (a single-field range needs no extra index) */
const sinceQ=(q,field)=>dataLimited()?q.where(field,'>=',dataFrom()):q;
/* make sure month 'YYYY-MM' (or '' for everything) is loaded; restarts the live queries once when it is not */
function dataNeed(month){if(!dataLimited())return false;const want=month?month+'-01':'';if(want&&want>=dataFrom())return false;
  S.dataFrom=want;Store.fbStart();return true}
/* every sales record, for imports that must see old days (so they never overwrite a branch closing) */
async function dataAllSales(){const s=await db.collection('sales').get();return s.docs.map(d=>Object.assign({},d.data(),{id:d.id}))}
function dataNote(){if(!dataLimited())return'';return`<div class="row dw-note"><span class="hint">${esc(t('dw_from',{d:dataFrom().slice(0,7)}))}</span><button class="btn btn-ghost rp-btn" data-act="dataAll">${t('dw_all')}</button></div>`}
Object.assign(A,{dataAll(){dataNeed('');render()},dataLoad(el){dataNeed(el.dataset.k);render()}});
document.addEventListener('change',ev=>{const el=ev.target;if(el&&el.type==='month'&&/^\d{4}-\d{2}$/.test(el.value||''))dataNeed(el.value)},true);

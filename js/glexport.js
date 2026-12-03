/* Maskob — export of the journal to an outside accounting system (تصدير القيود لنظام خارجي).
   One file, one line per journal line, with columns most systems accept on import:
     JournalNo, Date (YYYY-MM-DD), Reference, Description, AccountCode, AccountName, Debit, Credit, CostCenter, Source, InternalAccount
   - Account map: finance gives, next to each of our accounts, its code (and name) in the other system; it is kept and
     used in every export. An account without a code goes out with our own code and is pointed out before the export.
   - Every export is recorded (period, branch, lines, totals, who and when); exporting a period that overlaps an earlier
     export asks for a second press. Months not yet posted are pointed out, since their entries may still change.
       config/glexp: {map:{<our code>:{c, n}}, log:[{from, to, branch, fmt, n, lines, dr, cr, by, at}]}
   Loaded after accounting.js and glpost.js. */
const GX_H=['JournalNo','Date','Reference','Description','AccountCode','AccountName','Debit','Credit','CostCenter','Source','InternalAccount'];
const gxCfg=()=>S.glexp&&!Array.isArray(S.glexp)?S.glexp:{};
const gxMap=()=>gxCfg().map||{};
const gxLog=()=>(gxCfg().log||[]).slice();
async function gxPut(next){const v=Object.assign({},gxCfg(),next,{updatedAt:nowIso()});
  if(S.fb)await db.doc('config/glexp').set(v);else{MEMSET('glexp',v);S.glexp=v;render()}}
{const _l=glLoadDemo;glLoadDemo=function(){_l();const v=MEM('glexp');S.glexp=S.role==='finance'&&v&&!Array.isArray(v)?v:{}}}
{const _s=glStart;glStart=function(u,onErr){_s(u,onErr);if(S.role!=='finance')return;u.push(db.doc('config/glexp').onSnapshot(s=>{S.glexp=s.exists?s.data():{};render()},onErr))}}

const gxD=()=>S.gxDraft||(S.gxDraft=(()=>{const[from,to]=glPeriod();return{from,to,branch:S.glBranch||'',fmt:'csv'}})());
const gxMonths=(from,to)=>{const out=[];let m=from.slice(0,7);while(m<=to.slice(0,7)){out.push(m);const[y,mm]=m.split('-').map(Number);m=mm===12?(y+1)+'-01':y+'-'+String(mm+1).padStart(2,'0')}return out};
/* the entries of the period, each with a number that stays the same between exports */
function gxEntries(from,to,br){const seq={};return glAll().filter(e=>e.date>=from&&e.date<=to&&(!br||e.branch===br)).map(e=>{
  let no;if(e.src==='manual')no='M-'+(e.no||e.ref||'');else{const k=e.date+'|'+e.src;seq[k]=(seq[k]||0)+1;no=String(e.src).toUpperCase()+'-'+e.date.replace(/-/g,'')+'-'+seq[k]}
  return Object.assign({},e,{xno:no})})}
function gxRows(E){const M=gxMap();return E.flatMap(e=>e.lines.filter(l=>l.dr||l.cr).map(l=>{const m=M[l.a]||{};
  return[e.xno,e.date,e.ref||e.xno,e.memo||t('gl_s_'+e.src),m.c||l.a,m.n||glName(l.a),l.dr?(+l.dr).toFixed(2):'',l.cr?(+l.cr).toFixed(2):'',e.branch||'',e.src,l.a]}))}
function gxCheck(d){const E=gxEntries(d.from,d.to,d.branch),M=gxMap(),used=new Set();let dr=0,cr=0,bad=0;
  E.forEach(e=>{let a=0,b=0;e.lines.forEach(l=>{used.add(l.a);a+=+l.dr||0;b+=+l.cr||0});dr+=a;cr+=b;if(Math.abs(a-b)>=0.005)bad++});
  const unmapped=[...used].filter(a=>!(M[a]&&M[a].c)).sort();
  const open=gxMonths(d.from,d.to).filter(m=>!(typeof gpLocked==='function'&&gpLocked(m)));
  const over=gxLog().filter(x=>x.from<=d.to&&x.to>=d.from&&(!x.branch||!d.branch||x.branch===d.branch));
  return{E,dr:r2p(dr),cr:r2p(cr),bad,unmapped,open,over,lines:E.reduce((n,e)=>n+e.lines.filter(l=>l.dr||l.cr).length,0)}}

function gxSheet(){if(!S.gxOpen||S.role!=='finance')return'';const d=gxD(),C=gxCheck(d),M=gxMap();
  const warn=(cls,txt)=>`<div class="note-bar ${cls}" style="margin:8px 0 0">${txt}</div>`;
  const accs=glAccs();
  const body=`<p class="hint">${esc(t('gx_hint'))}</p>
  <div class="sl-grid hr-grid">
    <label><span class="hint">${t('gx_from')}</span><input class="field" type="date" id="gx-from" data-in="gx" data-f="from" value="${esc(d.from)}"></label>
    <label><span class="hint">${t('gx_to')}</span><input class="field" type="date" id="gx-to" data-in="gx" data-f="to" value="${esc(d.to)}"></label>
    <label><span class="hint">${t('r_branch')}</span><select class="field" id="gx-branch" data-in="gx" data-f="branch"><option value="">${t('f_all')}</option>${(S.allBranches||S.branches||[]).map(b=>`<option ${d.branch===b?'selected':''}>${esc(b)}</option>`).join('')}</select></label>
  </div>
  <div class="filters" style="margin-top:10px">${[['csv','gx_csv'],['xlsx','gx_xlsx']].map(([k,l])=>`<button class="chip" aria-pressed="${d.fmt===k}" data-act="gxFmt" data-k="${k}">${esc(t(l))}</button>`).join('')}</div>
  <div class="stats" style="margin-top:10px">${kpi(t('gx_entries'),C.E.length)}${kpi(t('gx_lines'),C.lines)}${kpi(t('gl_dr'),sar2(C.dr))}${kpi(t('gl_cr'),sar2(C.cr),Math.abs(C.dr-C.cr)>=0.005?'bad':'')}</div>
  ${C.bad?warn('gx-bad',esc(t('gx_unbal',{n:C.bad}))):''}
  ${C.open.length?warn('',esc(t('gx_open',{m:C.open.join('، ')}))):''}
  ${C.unmapped.length?warn('',esc(t('gx_unmapped',{n:C.unmapped.length}))+' '+C.unmapped.map(a=>`<span class="tag">${esc(a)}</span>`).join(' ')):''}
  ${C.over.length?warn('gx-bad',esc(t('gx_over'))+'<br>'+C.over.map(x=>esc(x.from+' → '+x.to+(x.branch?' · '+x.branch:'')+' · '+(x.by||'')+' · '+when(x.at))).join('<br>')):''}
  <details class="gx-map" style="margin-top:14px" ${C.unmapped.length&&S.gxMapOpen!==false?'open':''}><summary><b>${t('gx_map')}</b> <span class="hint">${esc(t('gx_mapHint'))}</span></summary>
    <div class="scroll" style="margin-top:8px"><table class="tbl"><thead><tr><th>${t('gl_code')}</th><th>${t('gl_acc')}</th><th>${t('gx_extCode')}</th><th>${t('gx_extName')}</th></tr></thead><tbody>
    ${accs.map(a=>{const m=M[a.c]||{},dm=(S.gxMapDraft||{})[a.c]||{};return`<tr><td class="num">${esc(a.c)}</td><td>${esc(a.n)}</td>
      <td><input class="field num" dir="ltr" style="min-width:90px" data-gxm="${esc(a.c)}" data-f="c" value="${esc(dm.c??m.c??'')}"></td>
      <td><input class="field" dir="auto" style="min-width:140px" data-gxm="${esc(a.c)}" data-f="n" value="${esc(dm.n??m.n??'')}"></td></tr>`}).join('')}
    </tbody></table></div>
    <div class="row" style="margin-top:8px;gap:8px"><button class="btn btn-ghost rp-btn" data-act="gxMapSave" ${S.gxMapDraft?'':'disabled'}>${t('gx_mapSave')}</button><button class="btn btn-ghost rp-btn" data-act="gxMapTpl">${t('gx_mapTpl')}</button>
      <label class="btn btn-ghost rp-btn io-imp">${t('gx_mapImp')}<input type="file" class="gx-map-imp" accept=".xlsx,.xls,.csv" hidden></label></div>
  </details>
  ${gxLog().length?`<div class="rp-sec" style="margin-top:14px"><h3>${t('gx_log')}</h3><div class="list">${gxLog().slice().reverse().slice(0,12).map(x=>`<div class="oc"><span class="t">${esc(x.from)} → ${esc(x.to)}${x.branch?' · '+esc(x.branch):''}</span><span class="s">${esc(String(x.fmt||'').toUpperCase())} · ${esc(t('gx_nLines',{n:x.lines||0}))} · ${sar2(x.dr||0)} · ${esc(x.by||'')}</span><span class="side"><span class="hint">${esc(when(x.at))}</span></span></div>`).join('')}</div></div>`:''}`;
  const sure=C.over.length&&S.gxConfirm;
  const foot=`<span class="spacer"></span><button class="btn btn-sun" data-act="gxRun" ${!C.lines||C.bad||S.busy?'disabled':''}>${esc(C.over.length?(sure?t('gx_runAgain'):t('gx_run')):t('gx_run'))}</button>`;
  return hrSheetWrap(t('gx_title'),body,foot)}
EXT.sheets.push(gxSheet);
EXT.close.push(()=>{S.gxOpen=false;S.gxConfirm=false;S.gxMapDraft=null});

async function gxSave(name,bytes,type){
  if(dlCap){try{await dlCap.save({filename:name,data:bytes});toast(t('xlsSaved'));return true}catch(e){if(!(e&&e.code==='declined'))toast(t('xlsFail'));return false}}
  try{const url=URL.createObjectURL(new Blob([bytes],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);toast(t('xlsSaved'));return true}catch(e){toast(t('xlsFail'));return false}}
const gxCsv=rows=>'﻿'+rows.map(r=>r.map(v=>{const s=String(v??'');return/[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(',')).join('\r\n')+'\r\n';

Object.assign(A,{
  gxOpen(){S.gxOpen=true;S.gxDraft=null;S.gxConfirm=false;S.gxMapDraft=null;render()},
  gxFmt(el){gxD().fmt=el.dataset.k;render()},
  async gxRun(){const d=gxD(),C=gxCheck(d);if(!C.lines||C.bad)return;
    if(C.over.length&&!S.gxConfirm){S.gxConfirm=true;render();return}
    const rows=gxRows(C.E),name='maskob-journal-'+d.from+'_'+d.to+(d.branch?'-'+d.branch:'')+'.'+d.fmt;
    if(d.fmt==='xlsx')await saveXlsx(name,[{name:'Journal',headers:GX_H,rows:rows.map(r=>r.map((v,i)=>(i===6||i===7)&&v!==''?+v:v)),plain:true}]);
    else if(!await gxSave(name,new TextEncoder().encode(gxCsv([GX_H,...rows])),'text/csv;charset=utf-8'))return;   // not saved: not recorded
    const log=gxLog().concat([{from:d.from,to:d.to,branch:d.branch||'',fmt:d.fmt,n:C.E.length,lines:C.lines,dr:C.dr,cr:C.cr,by:S.userName||roleL(S.realRole||S.role),at:nowIso()}]).slice(-200);
    S.gxConfirm=false;guard(async()=>{await gxPut({log})},()=>t('gx_done'))},
  gxMapSave(){const dm=S.gxMapDraft;if(!dm)return;const map=Object.assign({},gxMap());
    Object.entries(dm).forEach(([a,v])=>{const o=Object.assign({},map[a]||{},v);o.c=String(o.c||'').trim();o.n=String(o.n||'').trim();if(o.c||o.n)map[a]={c:o.c,n:o.n};else delete map[a]});
    guard(async()=>{await gxPut({map});S.gxMapDraft=null},()=>t('st_saved'))},
  gxMapTpl(){const M=gxMap();saveXlsx('maskob-account-map.xlsx',[{name:t('gx_map'),headers:['InternalAccount',t('gl_acc'),'AccountCode','AccountName'],rows:glAccs().map(a=>[a.c,a.n,(M[a.c]||{}).c||'',(M[a.c]||{}).n||'']),plain:true}])}
});
const _gxLv=ledgerView;ledgerView=function(){const h=_gxLv();if(S.role!=='finance')return h;
  return h.replace(`<button class="btn btn-ghost rp-btn" data-act="glXls">`,`<button class="btn btn-ghost rp-btn" data-act="gxOpen">${t('gx_btn')}</button><button class="btn btn-ghost rp-btn" data-act="glXls">`)};
document.addEventListener('input',ev=>{const el=ev.target;if(!el||!el.dataset)return;
  if(el.dataset.in==='gx'){gxD()[el.dataset.f]=el.value;S.gxConfirm=false;return}
  if(el.dataset.gxm){const dm=S.gxMapDraft||(S.gxMapDraft={});(dm[el.dataset.gxm]||(dm[el.dataset.gxm]={}))[el.dataset.f]=el.value;
    const b=document.querySelector('[data-act="gxMapSave"]');if(b)b.disabled=false}});
document.addEventListener('change',ev=>{const el=ev.target;if(el&&el.dataset&&el.dataset.in==='gx'&&(el.tagName==='SELECT'||el.type==='date')){gxD()[el.dataset.f]=el.value;S.gxConfirm=false;render()}
  if(el&&el.classList&&el.classList.contains('gx-map-imp')&&el.files&&el.files[0]){const f=el.files[0];el.value='';gxMapImport(f)}});
async function gxMapImport(file){try{await ensureXlsx();const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});const aoa=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,defval:''});
  const known=new Set(glAccs().map(a=>a.c)),dm={};let n=0;
  aoa.forEach(r=>{const a=String(r[0]||'').trim();if(!known.has(a))return;const c=String(r[2]||'').trim(),nm=String(r[3]||'').trim();if(c||nm){dm[a]={c,n:nm};n++}});
  if(!n){toast(t('gx_mapNone'));return}S.gxMapDraft=Object.assign({},S.gxMapDraft||{},dm);render();toast(t('gx_mapRead',{n}))}catch(e){toast(t('xlsFail'))}}

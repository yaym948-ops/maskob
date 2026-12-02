/* Maskob — appearance: light / dark / automatic (kept on the device), and the general manager's department and branch
   picker as one elegant panel. Loaded last. */
const THEMES=['auto','light','dark'];
const themeGet=()=>{const v=LS.get('mk.theme','auto');return THEMES.includes(v)?v:'auto'};
function themeApply(){const v=themeGet(),r=document.documentElement;if(v==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',v);
  const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content','#0758a7');
  const b=document.getElementById('themeBtn');if(b){b.innerHTML=THEME_IC[v];b.title=t('th_'+v);b.setAttribute('aria-label',t('th_'+v))}}
const THEME_IC={
  auto:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor"/></svg>',
  light:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  dark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'};
A.themeCycle=function(){const i=THEMES.indexOf(themeGet()),v=THEMES[(i+1)%THEMES.length];LS.set('mk.theme',v);themeApply();toast(t('th_'+v))};
(function(){const tools=document.querySelector('.scene .tools');if(tools&&!document.getElementById('themeBtn')){const b=document.createElement('button');b.id='themeBtn';b.className='hd-ic';b.dataset.act='themeCycle';tools.insertBefore(b,tools.firstChild)}themeApply()})();

/* ---------- the general manager's picker ---------- */
const OW_IC={dash:'dash',manager:'clipboard',warehouse:'box',purchasing:'cart',central:'flask',hr:'users',finance:'wallet',marketing:'target',admin:'sliders'};
const owIco=n=>typeof ico==='function'?ico(n):'';
function owPanel(){const cur=S.role==='branch'?'branch:'+S.branch:S.role;
  return`<div class="ow-pop" role="dialog" aria-label="${esc(t('ow_view'))}"><div class="ow-h">${esc(t('ow_depts'))}</div>
    <div class="ow-grid">${OWNER_VIEWS.map(r=>`<button class="ow-it${cur===r?' on':''}" data-act="owPick" data-v="${r}"><span class="ow-i">${owIco(OW_IC[r]||'dot')}</span><span>${esc(r==='dash'?t('tab_dash'):roleL(r))}</span></button>`).join('')}</div>
    ${S.branches.length?`<div class="ow-h">${esc(t('ow_branches'))}</div><div class="ow-grid br">${S.branches.map(b=>`<button class="ow-it${cur==='branch:'+b?' on':''}" data-act="owPick" data-v="branch:${esc(b)}"><span class="ow-i">${owIco('store')}</span><span>${esc(b)}</span></button>`).join('')}</div>`:''}</div>`}
if(typeof renderWho==='function'){const _rw=renderWho;renderWho=function(authed){_rw(authed);if(!authed||S.realRole!=='owner')return;const el=document.getElementById('who');const box=el&&el.querySelector('.who.ow');if(!box)return;
  box.classList.add('ow-fancy');const cur=S.role==='branch'?S.branch:S.role==='dash'?t('tab_dash'):roleL(S.role),ic=S.role==='branch'?'store':(OW_IC[S.role]||'dot');
  const btn=`<button class="ow-btn" data-act="owToggle" aria-expanded="${!!S.owOpen}"><span class="ow-i">${owIco(ic)}</span><span class="ow-cur">${esc(cur)}</span><svg class="ow-car" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>`;
  box.insertAdjacentHTML('beforeend',btn+(S.owOpen?owPanel():''))}}
A.owToggle=function(){S.owOpen=!S.owOpen;render()};
A.owPick=function(el){const v=el.dataset.v,sel=document.getElementById(v.startsWith('branch:')?'ownerBranch':'ownerView');S.owOpen=false;if(!sel){render();return}sel.value=v;sel.dispatchEvent(new Event('change',{bubbles:true}))};
document.addEventListener('click',ev=>{if(S.owOpen&&!(ev.target.closest&&ev.target.closest('.ow-fancy'))){S.owOpen=false;render()}});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&S.owOpen){S.owOpen=false;render()}});

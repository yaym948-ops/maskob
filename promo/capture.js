const {chromium}=require('playwright-core');const OUT=__dirname+'/shots/';
const seed=`(()=>{S.pinsLoaded=true;if(typeof xLoadDemo==='function')xLoadDemo();
const br=(S.branches||[]).slice(0,6).map(b=>b.id||b);const out=[],ex=[];const today=new Date();let seedv=7;const rnd=()=>{seedv=(seedv*9301+49297)%233280;return seedv/233280};
for(let i=0;i<400;i++){const d=new Date(today);d.setDate(d.getDate()-i);const k=d.toISOString().slice(0,10);br.forEach((b,j)=>out.push({id:'x'+i+'_'+j,date:k,branch:b,sales:Math.round((2200+j*500)+1400*Math.sin(i/9+j)+rnd()*900+(i<200?500:0))}));
 if(i%2===0)ex.push({id:'e'+i,date:k,amount:Math.round(700+rnd()*1600),cat:['rent','salaries','utilities','marketing','maintenance'][i%5],branch:br[i%br.length]})}
S.sales=out;S.expenses=ex;
const st=document.createElement('style');st.textContent='.demo-note,.demo,[class*=demo-b]{display:none!important}';document.head.appendChild(st);
document.querySelectorAll('#main *').forEach(e=>{if(e.children.length<3&&/وضع تجريبي/.test(e.textContent)&&e.textContent.length<300)e.style.display='none'});})()`;
const go=async(p,role,tab,extra='')=>{await p.evaluate(`S.role='${role}';${role==='branch'?"S.branch=(S.branches[0].id||S.branches[0]);":""}S.tab='${tab}';${extra}render();`);await p.waitForTimeout(900);
  await p.evaluate(`document.querySelectorAll('*').forEach(e=>{if(e.children.length===0&&/وضع تجريبي/.test(e.textContent)){let x=e;x.style.display='none'}});window.scrollTo(0,0)`);await p.waitForTimeout(150)};
(async()=>{const b=await chromium.launch({channel:'chrome'});
  const shots=[['desk',{width:1440,height:900}],['phone',{width:390,height:844}]];
  for(const [kind,vp] of shots){const ctx=await b.newContext({viewport:vp,deviceScaleFactor:2,locale:'ar',isMobile:kind==='phone',hasTouch:kind==='phone'});const p=await ctx.newPage();
    await p.goto('http://localhost:5177/');await p.waitForTimeout(1500);await p.evaluate(seed);
    const list=kind==='phone'?[['branch','mhome'],['branch','new'],['branch','expiry'],['branch','sales'],['branch','checks'],['dash','dash'],['finance','fsum']]:
      [['branch','kpi'],['warehouse','prep'],['warehouse','stock'],['central','ckProd'],['central','ckOrders'],['finance','fsum'],['finance','pnl'],['finance','expenses'],['finance','brProfit'],['finance','ledger'],['hr','emps'],['hr','attend'],['hr','payroll'],['manager','kpi'],['manager','bestBr'],['manager','pending'],['marketing','mkKpi'],['marketing','content'],['dash','dash'],['dash','approvals'],['dash','warn'],['dash','mail'],['manager','menuEng']];
    for(const [r,t] of list){try{await go(p,r,t);await p.screenshot({path:OUT+kind+'-'+r+'-'+t+'.png'});console.log('ok',kind,r,t)}catch(e){console.log('ERR',kind,r,t,e.message.slice(0,120))}}
    if(kind==='desk'){await p.evaluate(`document.documentElement.setAttribute('data-theme','dark')`);await go(p,'dash','dash');await p.screenshot({path:OUT+'desk-dark-dash.png'});
      await p.evaluate(`document.documentElement.setAttribute('data-theme','light');if(typeof setLang==='function')setLang('en');else{LANG='en'}`);await go(p,'branch','kpi');await p.screenshot({path:OUT+'desk-en-kpi.png'})}
    await ctx.close()}
  await b.close()})();

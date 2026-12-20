const {chromium}=require('playwright');const fs=require('fs');
const OUT='/tmp/man/scr/';
const M=[];let cur={ch:'',sec:''};let n=0;
async function open(vw=1600,vh=900){const b=await chromium.launch();const pg=await b.newPage({viewport:{width:vw,height:vh},deviceScaleFactor:1.5});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
 await pg.goto('file:///tmp/man/DiZhu_v13.1.html');await pg.waitForTimeout(1500);return {b,pg,errs};}
async function load(pg){await pg.evaluate(t=>applyProject(JSON.parse(t),'demo.tcproj'),fs.readFileSync('/tmp/man/demo.tcproj','utf8'));await pg.waitForTimeout(2500);
 await pg.evaluate(()=>{try{setTool('PAN')}catch(e){}});}
// targets: [{sel|loc|box|text, n, pad}]
async function hl(pg,targets){const boxes=[];for(const t of targets){let bx=t.box;
  if(!bx){let loc=t.loc|| (t.sel?pg.locator(t.sel+' >> visible=true').first(): pg.getByText(t.text,{exact:!!t.exact}).locator('visible=true').first());
   try{bx=await loc.boundingBox({timeout:1500})}catch(e){bx=null}}
  if(bx)boxes.push({...bx,n:t.n,pad:t.pad??3,c:t.c||'#ff2d2d'});else console.log('  !hl miss',JSON.stringify(t.sel||t.text||''));}
 await pg.evaluate(B=>{document.querySelectorAll('.__hl').forEach(e=>e.remove());B.forEach(b=>{const d=document.createElement('div');d.className='__hl';
  d.style.cssText=`position:fixed;left:${b.x-b.pad}px;top:${b.y-b.pad}px;width:${b.width+2*b.pad}px;height:${b.height+2*b.pad}px;border:3px solid ${b.c};border-radius:6px;z-index:2147483646;pointer-events:none;box-shadow:0 0 0 2px rgba(255,255,255,.6)`;
  document.body.appendChild(d);if(b.n!=null){const s=document.createElement('div');s.className='__hl';s.textContent=b.n;
  const L=Math.max(2,b.x-b.pad-13),T=Math.max(2,b.y-b.pad-13);
  s.style.cssText=`position:fixed;left:${L}px;top:${T}px;min-width:24px;height:24px;padding:0 4px;box-sizing:border-box;border-radius:12px;background:${b.c};color:#fff;font:bold 15px/24px sans-serif;text-align:center;z-index:2147483647;pointer-events:none;border:2px solid #fff`;document.body.appendChild(s);}})},boxes);}
async function clr(pg){await pg.evaluate(()=>document.querySelectorAll('.__hl').forEach(e=>e.remove()));}
function ch(t){cur.ch=t;cur.sec='';M.push({k:'ch',t});}
function sec(t,txt){cur.sec=t;M.push({k:'sec',t,txt});}
function para(txt){M.push({k:'p',txt});}
function table(head,rows){M.push({k:'tbl',head,rows});}
// step: shot + text; opts.clip: selector|box|'full'
async function step(pg,title,txt,opts={}){n++;const f=OUT+(process.env.PFX||'s')+String(n).padStart(3,'0')+'.png';
 if(opts.hl)await hl(pg,opts.hl);await pg.waitForTimeout(opts.wait??250);
 let clip=null;if(opts.clip&&opts.clip!=='full'){if(typeof opts.clip==='string'){const bx=await pg.locator(opts.clip).first().boundingBox().catch(()=>null);if(bx)clip={x:Math.max(0,bx.x-8),y:Math.max(0,bx.y-8),width:bx.width+16,height:bx.height+16};}else clip=opts.clip;}
 await pg.screenshot({path:f,clip:clip||undefined});await clr(pg);
 M.push({k:'step',t:title,txt,img:f,legend:opts.legend||null,wide:!clip||clip.width>900});console.log('step',n,title);}
function save(name){fs.writeFileSync('/tmp/man/'+name,JSON.stringify(M,null,1));}
function V(pg,text,exact){return pg.getByText(text,{exact:!!exact}).locator('visible=true').first();}
async function tab(pg,label){await pg.evaluate(l=>{const t=[...document.querySelectorAll('.panel-tab')].find(e=>e.offsetWidth&&e.textContent.trim().startsWith(l));if(t&&!t.classList.contains('active'))t.click();},label);await pg.waitForTimeout(400);}
async function view(pg,m){await pg.evaluate(m=>setViewMode(m),m);await pg.waitForTimeout(1200);}
async function T(name,fn){try{await fn()}catch(e){console.log('  !! FAIL',name,e.message.split('\n')[0].slice(0,150))}}
async function card(pg,title){await pg.evaluate(t=>{if(typeof v127Back==='function')v127Back();const c=[...document.querySelectorAll('.sec-card')].find(c=>c.offsetWidth&&c.innerText.includes(t));if(c){c.classList.remove('folded');c.scrollIntoView({block:'start'});const p=c.closest('.panel-content,.tab-content,.side-panel');}},title);await pg.waitForTimeout(400);}
async function fold(pg){await pg.evaluate(()=>{if(typeof v127Back==='function')v127Back();document.querySelectorAll('.sec-card').forEach(c=>{if(c.offsetWidth)c.classList.add('folded')});});await pg.waitForTimeout(100);}
const LP={x:0,y:55,width:520,height:800};
module.exports={T,card,fold,LP,tab,view,V,open,load,hl,clr,ch,sec,para,table,step,save,M};

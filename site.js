(function(){
'use strict';
document.documentElement.classList.add('js');
const menu=document.getElementById('menu'),explorer=document.getElementById('explorer');
const find=document.getElementById('find'),matches=document.getElementById('matches');
const offline=!!window.AviaText;
const getBook=()=>window.AviaBook(window.AviaIndex,document.documentElement.lang,offline);
let library=getBook();
const normalize=s=>s.toLowerCase().replaceAll('ё','е').trim();
function search(){
 const terms=normalize(find.value).split(/\s+/).filter(Boolean);
 const found=terms.length?library.pages.map(p=>{
   const name=normalize(p.title);
   const searchText=normalize([p.title,p.desc,p.tip,...(p.list||[])].join(' '));
   if(!terms.every(q=>searchText.includes(q)))return null;
   const score=terms.reduce((s,w)=>s+(name.startsWith(w)?4:name.includes(w)?2:0),0);
   return {p,score};
 }).filter(Boolean).sort((a,b)=>b.score-a.score):[];
 matches.replaceChildren();
 for(const {p} of found){
   const line=document.createElement('a');line.href=library.href(p.id);
   const prefix=document.createElement('small');prefix.textContent=p.up?.title||'AVIAUNIT';
   const name=document.createElement('span');name.textContent=p.title;
   line.append(prefix,name);matches.append(line);
 }
 matches.hidden=!found.length;
 document.getElementById('empty').hidden=!terms.length||!!found.length;
 document.getElementById('menu-map').hidden=!!found.length;
}
function toggleMenu(open){
 menu.setAttribute('aria-expanded',String(open));
 document.documentElement.classList.toggle('menu-shown',open);
 if(open){find.value='';search();explorer.showModal();explorer.scrollTop=0;find.focus({preventScroll:true})}
 else if(explorer.open)explorer.close();
}
menu.addEventListener('click',()=>toggleMenu(true));
document.getElementById('dismiss').addEventListener('click',()=>toggleMenu(false));
explorer.addEventListener('close',()=>{document.documentElement.classList.remove('menu-shown');menu.setAttribute('aria-expanded','false')});
explorer.addEventListener('click',event=>{if(event.target.closest('a')||event.target===explorer)toggleMenu(false)});
find.addEventListener('input',search);
find.addEventListener('keydown',e=>{if(e.key==='Enter'&&matches.firstElementChild){e.preventDefault();matches.firstElementChild.click()}});
function renderOffline(stay=false){
 if(!offline)return;
 const lang=document.documentElement.lang,hash=location.hash.slice(1);
 const id=hash.startsWith('page-')?hash.slice(5):'';
 const node=library.nodes[id];
 const article=document.getElementById('entry'),home=document.getElementById('home');
 document.body.dataset.page=node?id:'';
 document.body.className=node?'reading':'front';
 article.hidden=!node;home.hidden=!!node;
 article.innerHTML=node?library.article(id):'';
 document.title=node?node.title+' — AVIAUNIT':window.AviaText[lang].title;
 if(stay)return;
 if(node||!hash||hash==='top')window.scrollTo({top:0,behavior:'instant'});
 else document.getElementById(hash)?.scrollIntoView();
}
if(offline){
 window.addEventListener('hashchange',()=>renderOffline());
 renderOffline();
}

const copy = document.querySelector('#copy');
const feedback = document.querySelector('#feedback');
const address = document.querySelector('.email');
let timer;
copy.hidden=false;
copy.addEventListener('click',async()=>{
  let ok=false;
  try {
    await navigator.clipboard.writeText(address.textContent);
    ok=true;
  }catch{
    const selected=window.getSelection();
    const range=document.createRange();
    range.selectNodeContents(address);
    selected.removeAllRanges();
    selected.addRange(range);
    try{ok=document.execCommand('copy')}catch{}
    if(ok) selected.removeAllRanges();
  }
  clearTimeout(timer);
  feedback.textContent=ok?copy.dataset.copied:copy.dataset.select;
  copy.classList.toggle('done',ok);
  timer=setTimeout(()=>{copy.classList.remove('done');feedback.textContent=''},2600);
});

const one=selector=>document.querySelector(selector);
const many=selector=>Array.from(document.querySelectorAll(selector));
const listen=(mq,fn)=>mq.addEventListener?mq.addEventListener('change',fn):mq.addListener(fn);

if(one('#home')){
const items=many('.catalog details'), photos=many('.scene');
let photoIndex=0;
function slide(n){
  photoIndex=(n+items.length)%items.length;
  items.forEach((el,i)=>{if(el.open!==(i===photoIndex))el.open=(i===photoIndex)});
  photos.forEach((el,i)=>el.classList.toggle('visible',i===photoIndex));
  one('#counter').textContent=String(photoIndex+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0');
}
items.forEach((el,i)=>el.addEventListener('toggle',()=>{if(el.open && i!==photoIndex)slide(i)}));
one('#prev').addEventListener('click',()=>slide(photoIndex-1));
one('#next').addEventListener('click',()=>slide(photoIndex+1));
one('.photo-tools').hidden=false;
const modes=many('.switch button'),panels=many('.choice');
function setMode(index){
  modes.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
  panels.forEach((el,i)=>{el.hidden=i!==index});
}
modes.forEach((el,i)=>el.addEventListener('click',()=>setMode(i)));
setMode(0);one('.switch').hidden=false;
}
if('IntersectionObserver' in window){
  const appear=new IntersectionObserver(entries=>entries.forEach(e=>{
    if(!e.isIntersecting)return;
    e.target.classList.add('seen');appear.unobserve(e.target);
    if(e.target.classList.contains('warehouse')&&!window.matchMedia('(prefers-reduced-motion:reduce)').matches){
      const start=performance.now(),output=one('#area');
      function count(now){
        const u=Math.max(0,Math.min((now-start)/1350,1));
        const n=Math.round(1200*(1-Math.pow(1-u,4)));
        output.textContent=n>=1000?'1 '+String(n-1000).padStart(3,'0'):String(n);
        if(u<1)requestAnimationFrame(count);
      }
      requestAnimationFrame(count);
    }
  }),{threshold:.09});
  many('main section:not(.hero)').forEach(el=>appear.observe(el));
}

const motion=one('#motion');
const reduced=window.matchMedia('(prefers-reduced-motion:reduce)');
let paused=reduced.matches;
function motionLabel(){
  const label=paused?motion.dataset.play:motion.dataset.pause;
  motion.classList.toggle('paused',paused);
  motion.setAttribute('aria-label',label);
  motion.title=label;
}
function language(lang){
  const words=window.AviaText[lang], read=k=>k.split('.').reduce((obj,n)=>obj[n],words);
  document.documentElement.lang=lang;
  document.title=words.title;
  one('meta[name="description"]').content=words.description;
  one('meta[property="og:title"]').content=words.title;
  one('meta[property="og:description"]').content=words.description;
  many('[data-t]').forEach(el=>el.innerHTML=read(el.dataset.t));
  many('[data-label]').forEach(el=>el.setAttribute('aria-label',read(el.dataset.label)));
  many('.language a').forEach(el=>{
    if(el.lang===lang)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
  });
  menu.dataset.open=words.menu;menu.dataset.close=words.close;
  motion.dataset.play=words.play;motion.dataset.pause=words.pause;
  copy.dataset.copied=words.copied;copy.dataset.select=words.select;
  copy.title=words.copy;copy.setAttribute('aria-label',words.copy);
  if(address.tagName==='A')address.href='mailto:'+address.textContent+'?subject='+encodeURIComponent(words.mailSubject);
  feedback.textContent='';toggleMenu(false);motionLabel();
  menu.setAttribute('aria-label',words.menu);
  find.placeholder=words.query;
  library=getBook();
  one('#footmap').innerHTML=library.directory();one('#menu-map').innerHTML=library.directory();
  renderOffline(true);
}
many('.language a').forEach(el=>el.addEventListener('click',event=>{
  if(el.lang===document.documentElement.lang){event.preventDefault();return}
  if(window.AviaText){event.preventDefault();language(el.lang)}
  else if(location.hash)el.hash=location.hash;
}));

const model=window.AviaMotion;
const cover=one('.cover'),rotor=one('#rotor'),clouds=one('#clouds'),plate=one('#plate');
const atlas=one('#atlas'),bank=one('#bank');
const portrait=window.matchMedia('(max-aspect-ratio:10/11)');
function setup(){
  const create=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const pattern=model.makeTile(bank,create);
  const cf=rotor.getContext('2d'),cc=clouds.getContext('2d'),ring=one('.orbit');
  let visible=true,id=0,last=0,t=0,p,nextCloud=0,lastTick=-1;
  function place(canvas,c,[left,top,width,height],fit){
    const {x,y,scale}=fit;
    const res=Math.min(1,scale*(window.devicePixelRatio||1));
    canvas.width=Math.ceil(width*res);canvas.height=Math.ceil(height*res);
    const sx=canvas.width/width,sy=canvas.height/height;
    c.setTransform(sx,0,0,sy,-left*sx,-top*sy);
    Object.assign(canvas.style,{left:x+left*scale+'px',top:y+top*scale+'px',width:width*scale+'px',height:height*scale+'px'});
  }
  function draw(force=false){
    if(!p)return;
    const tick=Math.floor(t*60);
    if(force||tick!==lastTick){
      model.fan(cf,atlas,p,t);
      ring.style.strokeDashoffset=String(1-(t/model.period)%1);
      lastTick=tick;
    }
    if(force||t>=nextCloud){
      model.sky(cc,pattern,p,t);nextCloud=t+.039;
    }
  }
  function layout(){
    const {width,height}=cover.getBoundingClientRect();
    if(!width||!height)return;
    const fit=model.fit(width,height,portrait.matches);p=fit.p;
    place(rotor,cf,p.fan,fit);
    place(clouds,cc,[0,p.cloud[1],p.cloud[0],p.cloud[2]],fit);
    draw(true);
    cover.classList.toggle('ready',plate.naturalWidth===p.w);
  }
  function frame(now){
    if(last)t+=Math.max(0,Math.min(80,now-last))/1000;
    last=now;draw();id=requestAnimationFrame(frame);
  }
  function update(){
    cancelAnimationFrame(id);last=0;motionLabel();
    if(visible&&!paused&&!document.hidden)id=requestAnimationFrame(frame);
  }
  motion.addEventListener('click',()=>{paused=!paused;update()});
  listen(reduced,()=>{paused=reduced.matches;update()});
  listen(portrait,layout);
  plate.addEventListener('load',layout);
  document.addEventListener('visibilitychange',update);
  if('ResizeObserver' in window)new ResizeObserver(layout).observe(cover);
  else window.addEventListener('resize',layout);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;update();
  }).observe(cover);
  layout();motion.hidden=false;update();
}
function ready(img){
  return new Promise((resolve,reject)=>{
    if(img.complete){if(img.naturalWidth)resolve();else reject();return}
    img.addEventListener('load',resolve,{once:true});img.addEventListener('error',reject,{once:true});
  });
}
if(model&&rotor&&rotor.getContext){
  Promise.all([plate,atlas,bank].map(ready)).then(setup).catch(()=>{
    cover.classList.remove('ready');motion.hidden=true;
  });
}
})();

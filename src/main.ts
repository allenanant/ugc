const $=<E extends HTMLElement=HTMLElement>(q:string)=>document.querySelector<E>(q)!;
const all=<E extends HTMLElement=HTMLElement>(q:string)=>[...document.querySelectorAll<E>(q)];
const pause=$('.motion'), motionQuery=matchMedia('(prefers-reduced-motion: reduce)');
let stopped=motionQuery.matches;
function reflectPause(){
 pause.classList.toggle('stopped',stopped);
 pause.title=stopped?'Resume motion':'Pause motion';
 pause.setAttribute('aria-label',pause.title);
}
reflectPause();
pause.onclick=()=>{stopped=!stopped;reflectPause();window.dispatchEvent(new Event('pose'))};
motionQuery.addEventListener('change',()=>{stopped=motionQuery.matches;reflectPause();window.dispatchEvent(new Event('pose'))});
$('.hamb').onclick=()=>$('.hamb').setAttribute('aria-expanded',String($('nav').classList.toggle('show')));
const closeMenu=()=>{$('nav').classList.remove('show');$('.hamb').setAttribute('aria-expanded','false')};
document.addEventListener('click',e=>{if(!(e.target as Element).closest('.hamb'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
function initStudio(){
 const fallback=()=>{document.documentElement.classList.remove('rendering');pause.hidden=true;};
 import('./studio').then(mod=>mod.start(()=>stopped)).catch(fallback);
}
initStudio();


interface Film{day:number;title:string;cover:string;ytId:string;ytUrl:string;igUrl:string;category:string;desc:string;sortViews:number;date:string}
declare global{interface Window{ALLEN_REELS:Film[]}}
const films=window.ALLEN_REELS;
const picks=[
 [3,'Claude vs ChatGPT','I gave both tools the same footage and compared their edits, side by side.','500K+'],
 [57,'From photo to SVG','I turned an image into a vector file, then tried to edit the individual layers.','41K'],
 [35,'Five Claude Code plugins','I showed what each free plugin adds to a project, one example at a time.','28.9K'],
 [52,'Inside Stanford’s AI course','I took viewers through a free course on AI agents and showed them where to start.','15.7K']
] as const;
const archive=$<HTMLDialogElement>('#archive'),player=$<HTMLDialogElement>('#player');
const query=$<HTMLInputElement>('#query'),filter=$<HTMLSelectElement>('#category'),order=$<HTMLSelectElement>('#order');
const find=(id:number)=>films.find(f=>f.day===id)!;
let project=0,playing=0,listing:Film[]=[];
const activeIndex=()=>((project%4)+4)%4;
const announce=(type:string,detail:number)=>window.dispatchEvent(new CustomEvent(type,{detail}));
function showProject(offset:number){
 project+=offset;const i=activeIndex(),[day,title,description,views]=picks[i];
 $('#film-title').textContent=title;$('#logline').textContent=description;
 $('#current').textContent='0'+(i+1);$('.track i').style.transform='translateX('+i*100+'%)';
 $('#result').textContent=views+' views on Instagram';
 all('.screen-play,#view').forEach(b=>b.dataset.play=String(day));
 $('.screen-play').setAttribute('aria-label','Play '+title);
 $<HTMLImageElement>('.backups img').src=find(day).cover;
 announce('feature',project);
}
showProject(0);
$('.controls .prev').onclick=()=>showProject(-1);
$('.controls .next').onclick=()=>showProject(1);
const stack=$<HTMLDivElement>('[data-model=work]');
let pointer:number|undefined;
stack.addEventListener('pointerdown',e=>{pointer=e.clientX;stack.setPointerCapture(e.pointerId)});
stack.addEventListener('pointercancel',()=>pointer=undefined);
stack.addEventListener('pointerup',e=>{
 if(pointer===undefined)return;const dx=e.clientX-pointer;pointer=undefined;
 if(Math.abs(dx)>26)return showProject(dx<0?1:-1);
 const r=stack.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;
 if(x<.33)showProject(-1);else if(x>.67)showProject(1);else play(picks[activeIndex()][0])
});
function catalog(){
 const term=query.value.toLowerCase().trim();
 listing=films.filter(f=>(!filter.value||f.category===filter.value)&&
  (f.title+' '+f.desc+' '+f.day).toLowerCase().includes(term));
 listing.sort((a,b)=>order.value==='top'?b.sortViews-a.sortViews:order.value==='old'?a.day-b.day:b.day-a.day);
 $('.empty').hidden=!!listing.length;
 $('.catalog').replaceChildren(...listing.map(f=>{
   const b=document.createElement('button'),im=new Image(360,640);im.src=f.cover;im.alt='';im.loading='lazy';
   b.dataset.play=String(f.day);
   const label=document.createElement('small');label.textContent='No. '+String(f.day).padStart(2,'0');
   b.append(im,label,document.createTextNode(f.title));return b
 }));
 archive.scrollTop=0;
}
query.oninput=catalog;filter.onchange=catalog;order.onchange=catalog;
$('#browse').onclick=()=>{archive.showModal();catalog();$('.drawer-top .dismiss').focus({preventScroll:true})};
function play(id:number){
 const f=find(id);if(!f)return;playing=id;
 const iframe=document.createElement('iframe');
 iframe.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';iframe.title=f.title;iframe.allowFullscreen=true;
 iframe.referrerPolicy='strict-origin-when-cross-origin';
 iframe.src='https://www.youtube-nocookie.com/embed/'+f.ytId+'?autoplay=1&rel=0&playsinline=1';
 $('.screen').replaceChildren(iframe);
 $('#film-id').textContent='Film '+String(id).padStart(2,'0');$('#player-name').textContent=f.title;
 $('#description').textContent=f.desc;
 $<HTMLAnchorElement>('.youtube').href=f.ytUrl;
 $('.ig').hidden=!f.igUrl;if(f.igUrl)$<HTMLAnchorElement>('.ig').href=f.igUrl;
 if(!player.open){
   player.showModal();
   $('#player .dismiss').focus({preventScroll:true});
 }
 const only=archive.open&&listing.length===1;
 $('.player-controls').hidden=only;
}
function jump(step:number){
 if(!archive.open){showProject(step);play(picks[activeIndex()][0]);return}
 const i=listing.findIndex(f=>f.day===playing);
 play(listing[(i+step+listing.length)%listing.length].day)
}
$('.player-controls .prev').onclick=()=>jump(-1);
$('.player-controls .next').onclick=()=>jump(1);
document.addEventListener('keydown',e=>{
 if(player.open&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();jump(e.key==='ArrowRight'?1:-1)}
});
document.addEventListener('click',e=>{
 const el=e.target as Element;const id=el.closest<HTMLElement>('[data-play]')?.dataset.play;
 if(id){
  if(!archive.open&&Number(id)===3)showProject(-activeIndex());
  play(Number(id));
 }
 if(el.closest('.dismiss'))el.closest('dialog')?.close();
 if(el instanceof HTMLDialogElement){
  const r=el.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)el.close();
 }
});
player.addEventListener('close',()=>{if(!player.open)$('.screen').replaceChildren()});
all<HTMLDetailsElement>('details').forEach((d,i)=>d.ontoggle=()=>{
 if(d.open)announce('package',i);window.dispatchEvent(new Event('pose'));
});
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText('allenthomas@thegrowthengine.net');$('#copied').textContent='Email copied'}
 catch{const r=document.createRange();r.selectNodeContents($('.mail a'));getSelection()?.removeAllRanges();getSelection()?.addRange(r);$('#copied').textContent='Address selected. Copy to clipboard.'}
 setTimeout(()=>$('#copied').textContent='',2600)
};
export {};

import * as T from 'three';
import type { Model } from './materials';
import {light,work,orbit,slate,pass,strip,selection} from './models';
const rigs:Record<string,()=>Model>={light,work,orbit,slate,pass,strip};
export function start(paused:()=>boolean){
 const canvas=document.createElement('canvas');canvas.id='optics';canvas.setAttribute('aria-hidden','true');
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',premultipliedAlpha:true});
 if(!context)throw new Error('The static version of the portfolio is active.');
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
 renderer.autoClear=false;renderer.setClearColor(0x000000,0);
 const doc=document.documentElement, cam=new T.PerspectiveCamera(32,1,.1,60);
 const slots=Array.from(document.querySelectorAll<HTMLElement>('.scene')).map(el=>{
   let model:Model|undefined; let tx=0,ty=0,x=0,y=0,startX=0,orig=0,turn=0,target=0,held=false;
   let scene=new T.Scene();
   const point=(e:PointerEvent)=>{
     let r=el.getBoundingClientRect();
     tx=((e.clientX-r.left)/r.width-.5)*2;ty=((e.clientY-r.top)/r.height-.5)*2;
   };
   el.onpointerdown=e=>{if(el.dataset.model==='work'||el.dataset.model==='light')return;
    if(e.button!==0)return;
    held=true;startX=e.clientX;orig=target;el.setPointerCapture(e.pointerId);point(e);dirty=true
   };
   el.onpointermove=e=>{if(el.dataset.model==='work'&&e.buttons)return;if(held)target=orig+(e.clientX-startX)/el.clientWidth*3; if(!paused()||held){point(e);dirty=true}};
   el.onpointerleave=()=>{tx=ty=0;dirty=true};
   el.onlostpointercapture=()=>{held=false;target=0;dirty=true};
   return {el, draw(r:DOMRect,t:number){
    if(!model){model=rigs[el.dataset.model!]();scene.add(model.root)}
    const scroll=paused()?0:Math.max(-1,Math.min(1,(height/2-r.top-r.height/2)/height));
    let speed=paused()?1:.105;
    x+=(tx-x)*speed;y+=(ty-y)*speed;turn+=(target-turn)*speed;
    cam.aspect=r.width/r.height;cam.position.z=10;
    cam.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(model.span,model.width/cam.aspect)/20));cam.updateProjectionMatrix();
    model.move(t,x+turn,y,scroll);
    renderer.setViewport(r.left,height-r.bottom,r.width,r.height);
    renderer.setScissor(Math.max(r.left,0),Math.max(height-r.bottom,0),Math.min(r.right,width)-Math.max(0,r.left),Math.min(r.bottom,height)-Math.max(0,r.top));
    renderer.render(scene,cam);
   }};
 });
 let width=0,height=0,last=0,time=0,dirty=true,alive=true;
 const size=()=>{width=doc.clientWidth;height=window.innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(2950000/(width*height))));
  renderer.setSize(width,height,false);dirty=true;
 };
 size();
 window.addEventListener('resize',size);
 const changed=()=>{dirty=true};
 window.addEventListener('feature',((e:CustomEvent<number>)=>{selection.film=e.detail;changed()}) as EventListener);
 window.addEventListener('package',((e:CustomEvent<number>)=>{selection.pass=e.detail;changed()}) as EventListener);
 document.addEventListener('visibilitychange',changed);
 document.addEventListener('close',changed,true);
 window.addEventListener('pose',changed);
 window.addEventListener('scroll',changed,{passive:true});
 document.fonts.ready.then(changed);
 const observer=new ResizeObserver(changed);
 observer.observe(document.body);slots.forEach(o=>observer.observe(o.el));
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();alive=false;doc.classList.remove('rendering');canvas.hidden=true});
 canvas.addEventListener('webglcontextrestored',()=>{alive=true;dirty=true;canvas.hidden=false;requestAnimationFrame(frame)});
 document.body.prepend(canvas);
 function render(t:number){
  const ease=paused()?1:.16;
  selection.filmPos+=(selection.film-selection.filmPos)*ease;
  selection.passPos+=(selection.pass-selection.passPos)*ease;
  renderer.setScissorTest(false);renderer.clear();renderer.setScissorTest(true);
  for(const s of slots){let r=s.el.getBoundingClientRect();
   if(r.bottom<=0||r.top>=height||!r.width||!r.height)continue;
   s.draw(r,t);
  }
  doc.classList.add('rendering');
 }
 function frame(now:number){
  if(!alive)return;
  if(!document.hidden && !document.querySelector('dialog[open]') && (dirty||(!paused()&&now-last>32))){
    if(!paused())time+=Math.min(.065,(now-last)/1000);
    last=now;dirty=false;render(time);
  }
  requestAnimationFrame(frame);
 }
 render(0);requestAnimationFrame(frame);
}

import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {metal,printMap,type Model} from './materials';
const tau=Math.PI*2;
const flat=(color:number)=>new T.MeshBasicMaterial({color});
function object(root:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);root.add(o);return o;
}
const block=(root:T.Object3D,w:number,h:number,d:number,r:number,m:T.Material,x=0,y=0,z=0)=>object(root,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z);
export const selection={film:0,pass:0,filmPos:0,passPos:0};
const deg=T.MathUtils.degToRad;
// Layered cumulus banks. Each lit puff occupies a different depth in the scene.
export function light():Model{
 const root=new T.Group();
 let seed=90711;
 const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
 const noise=new Uint8Array(128*128);
 for(let i=0;i<noise.length;i++)noise[i]=Math.floor(random()*256);
 const tex=new T.DataTexture(noise,128,128,T.RedFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
 const form=new T.PlaneGeometry(1,1);
 const banks:T.Group[]=[];
 const cloud=new T.ShaderMaterial({
   uniforms:{noiseField:{value:tex},clock:{value:0}},transparent:true,depthWrite:false,
   vertexShader:`varying vec2 q;
   varying vec3 origin;
   void main(){q=uv*2.-1.;origin=modelMatrix[3].xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform sampler2D noiseField;uniform float clock;
   varying vec2 q;varying vec3 origin;
   float fbm(vec2 u){
     float n=0.,weight=.54;
     for(int i=0;i<6;i++){
       n+=weight*texture2D(noiseField,u).r;
       u=mat2(1.67,1.21,-1.21,1.67)*u;
       weight*=.54;
     }return n;
   }
   void main(){
    float d=length(q); if(d>.99)discard;
    vec2 p=q*.031+origin.xy*.18+origin.z*.15+vec2(clock*.00065,0.);
    float f=fbm(p);
    float body=(1.-smoothstep(.51,.94,d+.51*(f-.53)))*(1.-smoothstep(.84,1.,d));
    float shade=clamp(.64+.43*q.y+.29*q.x+.68*(.54-f)+.3*origin.y,0.,1.);
    vec3 c=mix(vec3(.52,.71,.77),vec3(1.,.992,.94),shade);
    gl_FragColor=vec4(c,body*(.34+.3*shade));
   }`
 });
 for(let j=0;j<5;j++){
   const bank=new T.Group();banks.push(bank);root.add(bank);
   for(let i=0;i<(j<2?42:24);i++){
    const u=random()*2-1,lift=Math.max(0,1-u*u);
    let r=(.17+random()*.32+lift*.26);
    const puff=object(bank,form,cloud,u*1.21,(random()-.36)*lift*.33-.08*Math.abs(u),random()*.8);
    puff.scale.set(r*1.65,r*(.58+random()*.53),1)
   }
 }
 return {root,span:5,width:0,move(t,x,y,s){
   const mobile=innerWidth<=740,k=Math.min(2.25,innerWidth/Math.max(1,document.getElementById('top')!.offsetHeight));
   const data=[[-.64,-.3,.84,-.5],[.62,-.39,.72,-.6],[-2.47,-.89,.57,-1.4],[2.42,-.65,.68,-1.12],[.19,-.8,.89,-2.1]];
   cloud.uniforms.clock.value=t;
   banks.forEach((b,i)=>{
    const [cx,cy,scale,z]=data[i];
    b.position.set(k*cx*(mobile?2.42:1)+Math.sin(t*.062+i)*.13+x*.081*(i+1),cy+(mobile?(i<2?.25:.75):0)+y*.035+s*.32,z);
    b.scale.set(k*.58*scale,scale*(mobile?.68:1),1)
   });
   root.rotation.y=x*.047;root.rotation.x=y*.054;
 }};
}

function printMaterial(map:T.Texture){
 map.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map})
}
export function work():Model{
 const root=new T.Group(),cases:T.Group[]=[];
 for(let i=0;i<4;i++){
  let panel=new T.Group(); root.add(panel);cases.push(panel);
  block(panel,2.405,4.185,.122,.058,metal(.93));
  block(panel,2.38,4.161,.07,.034,flat(0x151515),0,0,.054);
  let tex=new T.TextureLoader().load(['assets/reel-01-claude-vs-chatgpt.jpg','assets/reel-02-image-to-svg.jpg','assets/reel-03-claude-plugins.jpg','assets/reel-04-stanford-ai.jpg'][i],()=>window.dispatchEvent(new Event('pose')));
  tex.anisotropy=4;
  object(panel,new T.PlaneGeometry(2.266,4.032),printMaterial(tex),0,0,.094)
 }
 return {root,span:5.22,width:7.7,move(t,x,y,s){
  let pos=selection.filmPos;
  cases.forEach((p,i)=>{
    const a=(i-pos)*Math.PI*.5,k=Math.cos(a),h=Math.sin(a),d=(1-k)*.5;
    p.position.set(2.35*h,.02+Math.sin(t*.63+i)*.04-.1*d,.12-2.92*d);
    p.rotation.set(-.055+.05*y+.09*s,-h*.57+.093*x,-.045-.151*h,'YXZ');
    const cover=p.children[2] as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;
    cover.material.color.setScalar(.97-d*.83);p.visible=d<.92
  })
 }};
}
export function orbit():Model{
 const root=new T.Group(),form=new T.Group();root.add(form);
 // Solid ribbons weave through the same hub at different inclinations.
 const dark=metal(.56,0xbbb9b1),iron=metal(.98,0xcac9c5),copper=metal(1.44,0xff5628);
 for(let i=0;i<34;i++){
   const a=i/34*tau;
   const ring=object(form,new T.TorusGeometry(1.265,.044,10,94),i%17===0?copper:i%3===0?dark:iron);
   ring.position.set(Math.cos(a)*.835,Math.sin(a)*.835,0);
   ring.rotation.set(.92,0,a,'ZXY');
   ring.scale.set(1.03,.94,1);
 }
 let bead=object(root,new T.SphereGeometry(.54,64,40),copper);
 return {root,span:5.05,width:5.1,move(t,x,y,s){
  root.rotation.set(-.45+.12*y+s*.42,.34+.25*x,.11);form.rotation.z=t*.13+x*.24;
  bead.position.y=Math.sin(t*.94)*.105;bead.position.z=.05
 }};
}
function plate(root:T.Group,w:number,h:number,z:number,draw:(c:CanvasRenderingContext2D)=>void){
 const tex=printMap(1536,Math.round(1536*h/w),draw),m=printMaterial(tex);
 m.transparent=true;return object(root,new T.PlaneGeometry(w,h),m,0,0,z);
}
export function slate():Model{
 const root=new T.Group(),b=new T.Group(),arm=new T.Group();root.add(b,arm);
 const edge=metal(.88),body=metal(.22),titanium=metal(.8,0xe6e6dc);
 block(b,4.5,2.83,.19,.08,edge);
 block(b,4.48,2.81,.18,.07,body,0,0,.029);
 plate(b,4.36,2.72,.121,c=>{
   c.strokeStyle='#a8a6a1';c.lineWidth=4;
   for(let i of [276,553,890]){c.beginPath();c.moveTo(50,i);c.lineTo(1485,i);c.stroke()}
   for(let x of [480,1040]){c.beginPath();c.moveTo(x,560);c.lineTo(x,886);c.stroke()}
   c.fillStyle='#ddddda';c.font='43px Arial';c.letterSpacing='8px';
   c.fillText('PRODUCTION',54,90);c.fillText('DIRECTOR',54,362);
   c.fillText('SCENE',54,642);c.fillText('TAKE',520,642);c.fillText('FPS',1080,642);
   c.letterSpacing='0px';c.fillStyle='#fff8e6';c.font='bold 112px Arial';c.fillText('100 DAYS OF AI',54,229);c.fillText('ALLEN ANANT THOMAS',54,501);
   c.font='154px Arial'; c.fillText('03',57,824);c.fillStyle='#ff6135';c.fillText('01',521,824);c.fillStyle='#fff8e6';c.fillText('24',1080,824);
 });
 for(let k=0;k<2;k++){
  let support=k?arm:b,grp=new T.Group();support.add(grp);
  grp.position.set(k?1.98:0,k?.206:1.638,0);
  block(grp,4.54,.408,.28,.028,body);
  plate(grp,4.51,.402,.143,c=>{
   for(let i=0;i<6;i++){
     let x=160+i*239,sl=k?-133:133;
     c.fillStyle=i===5?'#ff602d':'#f2eee2';
     c.beginPath();c.moveTo(x,0);c.lineTo(x+115,0);c.lineTo(x+115+sl,139);c.lineTo(x+sl,139);c.fill()
   }
  });
 }
 arm.position.set(-1.98,1.874,0);
 block(b,.52,.99,.14,.039,titanium,-1.987,1.86,.17);
 for(let y of [1.62,2.09]){
  const nut=object(b,new T.CylinderGeometry(.116,.116,.11,8),edge,-1.98,y,.267);
  nut.rotation.x=Math.PI*.5;
  block(b,.123,.019,.016,.006,body,-1.98,y,.326).rotation.z=.43
 }
 return {root,width:6.65,span:6.1,move(t,x,y,s){
  root.rotation.set(-.03+y*.1,-.37+.24*x+Math.cos(t*.5)*.061,.108+.035*Math.sin(t*.59),'YXZ');
  root.position.y=-.66;arm.rotation.z=deg(13+5*Math.sin(t*.94)+9*s-4*y)
 }};
}
export function pass():Model{
 const root=new T.Group(),slips:T.Group[]=[];
 for(let i=0;i<3;i++){
  let g=new T.Group();root.add(g);slips.push(g);
  block(g,4.18,2.53,.1,.049,metal([.45,1.42,1.21][i],[0xd9d7d3,0xff4d20,0xf0d8b9][i]));
  plate(g,4.06,2.4,.052,c=>{
   let color=i===0?'#fff5e6':'#1c110b';
   if(i>0){const wash=c.createLinearGradient(0,0,1400,780);wash.addColorStop(0,i===1?'#ff5e1bd0':'#c6bdb5dd');wash.addColorStop(.44,i===1?'#ff4508bf':'#e1ddd9c0');wash.addColorStop(1,i===1?'#ff684eef':'#adaba6d7');c.fillStyle=wash;c.fillRect(0,0,1536,908)}
   c.fillStyle=color;c.strokeStyle=color;
   c.lineWidth=2;c.strokeRect(24,24,1488,859);
   c.letterSpacing='6px';c.font='bold 44px Arial';c.fillText('ALLEN ANANT THOMAS',75,129);
   c.letterSpacing='0px';c.font='bold 140px Arial';c.fillText(['UGC VIDEO','PAID SOCIAL','SPONSORED'][i],60,548);
   c.font='46px Arial';c.fillText(['9:16   /   4K OR 1080P','THREE OPENINGS','REEL + STORIES'][i],75,806);
   for(let k=0;k<31;k++){const w=(k*13%9)+2;c.fillRect(1157+9.3*k,707,w,106)}
   c.fillStyle=i===0?'#ff602c':color;c.beginPath();c.moveTo(1352,82);c.lineTo(1454,142);c.lineTo(1352,201);c.fill()
  })
 }
 return {root,span:5.2,width:5.98,move(t,x,y,s){
  root.rotation.set(.16+.17*y,.17+x*.31+Math.cos(t*.48)*.08,-.135+s*.19);
  slips.forEach((p,i)=>{
   let a=(i-selection.passPos)*tau/3,d=(1-Math.cos(a))*.6667;
   p.position.set(.34*Math.sin(a),.8*d-.56+.07*Math.sin(t+i)+.23*Math.sin(a),.41-d*.91+.23*Math.sin(a));
   p.rotation.set( .03*d,-.046*Math.sin(a),-.048-.257*Math.sin(a)+d*.21);
  })
 }};
}
export function strip():Model{
 const root=new T.Group();
 const map=printMap(2048,256,c=>{
   c.fillStyle='#ef7b38';c.fillRect(0,0,2048,256);
   for(let j=0;j<32;j++){
    c.clearRect(64*j+18,10,28,19);c.clearRect(64*j+18,227,28,19)
   }
   for(let j=0;j<8;j++){
    c.fillStyle='#20120d';c.fillRect(j*256+5,43,246,169);
    c.strokeStyle='#eb763b';c.lineWidth=2;c.strokeRect(j*256+7,45,241,165);
    c.fillStyle='#ed753c';c.font='14px monospace';c.fillText('AAT  //  0'+(j+1),j*256+18,197)
   }
 });
 const ctx=map.image.getContext('2d');
 for(let i=0;i<8;i++){
  const img=new Image();img.onload=()=>{
   const src=img.width*.92,sy=img.height*.26;
   ctx.save();ctx.filter='grayscale(1)';ctx.globalAlpha=.64;
   ctx.drawImage(img,(img.width-src)/2,sy,src,src*.68,i*256+8,46,240,162);
   ctx.restore();map.needsUpdate=true;window.dispatchEvent(new Event('pose'));
  };img.src='assets/reels/day-'+['03','14','35','57','52','33','08','25'][i]+'.jpg';
 }
 const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,uniforms:{film:{value:map}},
 vertexShader:`varying vec3 n;varying vec2 coord;void main(){n=normalMatrix*normal;coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D film;varying vec3 n;varying vec2 coord;
 void main(){
   vec4 pixel=texture2D(film,coord); vec3 r=reflect(vec3(0.,0.,-1.),normalize(n));
   float a=pow(max(0.,dot(r,normalize(vec3(0.,1.,.64)))),8.);
   float b=pow(max(0.,dot(r,normalize(vec3(-.1,-1.,.12)))),32.);
   vec3 col=pixel.rgb*vec3(.76,.675,.63)*(.53+.48*abs(n.z));
   col+=a*vec3(.60,.51,.43)+vec3(.43,.46,.52)*b;
   gl_FragColor=vec4(col,pixel.a*.91);
 }`});
 for(let i=0;i<2;i++){
  let geom=new T.PlaneGeometry(12,1.34,100,5),pos=geom.attributes.position;
  for(let j=0;j<pos.count;j++){
   const x=pos.getX(j),y=pos.getY(j),k=x*.86+i*1.3;
   pos.setXYZ(j,x,1.95+.42*Math.sin(k)+y*Math.cos(k),.9*Math.cos(k)+y*Math.sin(k))
  }
  geom.computeVertexNormals();let o=object(root,geom,mat);if(i)o.rotation.z=Math.PI
 }
 return {root,width:0,span:4.7,move(t,x,y,s){
  root.position.x=.3*Math.sin(t*.25)+x*.21;root.rotation.set(.05*y,.035*Math.sin(t*.36)+x*.05,-.07+.04*s);
 }};
}

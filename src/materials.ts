import * as T from 'three';
const TAU = Math.PI*2;
export type Model = {root:T.Group, move:(t:number,x:number,y:number,scroll:number)=>void, span:number, width:number};

const vertex = `
varying vec3 N,P,L;
varying vec2 U;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  P=p.xyz; L=position; N=normalMatrix*normal; U=uv;
  gl_Position=projectionMatrix*p;
}`;
const common = `
varying vec3 N,P,L;
varying vec2 U;
float sat(float a){return clamp(a,0.,1.);}
float band(float d,float w,float f){return 1.-smoothstep(w,w+f,abs(d));}
float gauss(float a){return exp(-a*a);}
float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))))-.5;}
vec3 studio(vec3 r){
 float k=sat(r.y*.5+.5);
 vec3 c=vec3(.026,.024,.024)+vec3(.23,.235,.25)*pow(k,3.);
 c+=vec3(.65,.72,.88)*gauss((r.y-.58)*6.)*sat(.65-r.x);
 c+=vec3(1.,.94,.83)*band(r.y-.61+.24*r.x,.036,.1)*sat(-r.x*4.);
 c+=vec3(.9,.9,.96)*gauss((r.x+.73-r.y*.16)*18.)*sat(r.y+.6);
 c+=vec3(.52,.58,.72)*band(r.y+.63+.27*r.x,.016,.067);
 c+=vec3(.54,.64,.8)*gauss((r.x+.5+r.y*.12)*18.)*sat(-r.y);
 c+=vec3(1.,.43,.15)*gauss((r.x-.87+.18*r.y)*14.)*sat(r.z+.62);
 c+=vec3(.82,.4,.16)*gauss((r.y+.04)*8.)*sat(r.x-.01);
 c+=vec3(.52,.58,.67)*gauss((r.x-.22-r.y*.44)*19.)*sat(r.z+.1);
 return c;
}
`;
export function metal(value:number, tint=0xffffff, label?:T.Texture){
 const c=new T.Color(tint).convertLinearToSRGB();
 return new T.ShaderMaterial({vertexShader:vertex,side:T.DoubleSide,
 uniforms:{value:{value},tint:{value:c},ink:{value:label||null}},
 fragmentShader:common+`
 uniform float value;
 uniform vec3 tint;
 uniform sampler2D ink;
 void main(){
  vec3 n=normalize(N);if(!gl_FrontFacing)n=-n;
  vec3 v=normalize(-P),r=reflect(-v,n);
  float f=pow(1.-sat(dot(n,v)),2.);
  float key=sat(dot(n,normalize(vec3(-.56,.86,.24))));
  float kick=sat(dot(n,normalize(vec3(.85,.18,-.37))));
  float rim=pow(1.-abs(dot(v,n)),5.);
  float lt=sat(.55+.45*n.y);
  vec3 m=studio(r);
  vec3 c=(vec3(.038+.052*lt+.16*key)+m*(.78+.25*f)+vec3(.53,.29,.135)*kick)*value;
  c+=m*(.024+.18*f)+rim*vec3(.41,.4,.38);
  c+=vec3(.86,.4,.17)*pow(kick,7.)*.8;
  c+=vec3(.31,.35,.41)*pow(key,12.)*.22;
  c*=tint;
  c+=grain(gl_FragCoord.xy)*(.017+min(.067,c.g*.185));
  `+(label?`vec4 l=texture2D(ink,U);c=mix(c,l.rgb*(.79+.21*lt),l.a);`:'')+`
  gl_FragColor=vec4(c,1.);
 }`})
}
export function printMap(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 draw(canvas.getContext('2d')!); const tex=new T.CanvasTexture(canvas);tex.anisotropy=4;return tex;
}

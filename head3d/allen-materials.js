// made by js_out.py from parts/allen-materials.js
export default THREE => {

function makeStudioEnv(renderer){
  const s=new THREE.Scene(); s.background=new THREE.Color(0x050506);
  const box=(w,h,x,y,z,i,g=.95,b=.90)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(i,i*g,i*b),side:THREE.DoubleSide})); m.position.set(x,y,z); m.lookAt(0,0,0); s.add(m)};
  box(5.0,2.6,-2.9,5.3,.5,9);       // overhead, a little to his right: line on the top edge and on the inner lower rims
  box(.6,4.5,-6.2,.6,.6,2.4);       // thin strip, his right side
  box(.5,4,6.2,.8,.8,1.6);          // thin strip, his left side
  box(2.6,1.7,-3.9,1.6,5.0,2.6);    // dim front box: grey sheen on the face of the frame when he turns to the left of the screen
  box(2.4,4,2.1,0,-5.6,.045,.6,.45);       // very dim, behind him on the light side: grey sheen on the flat side of the left arm
  box(3.0,4,4.6,0,-4.0,.10,.6,.45);
  const g=new THREE.PMREMGenerator(renderer); const rt=g.fromScene(s,.012,.1,100); g.dispose(); return rt.texture;
}
const nasalVertex=`centroid varying float vClearance;
float clearance(vec3 p){
  vec3 q=p*1000.+vec3(2.18,-156.05,-120.);
  if(abs(q.x)>32.) return 10.;
  vec3 ray=-(modelViewMatrix*vec4(p,1.)).xyz;
  vec2 slope=(ray*normalMatrix).xy/max(.01,dot(ray,normalMatrix[2]));
  float t=-sign(q.x)*slope.x;
  float h=-q.y+(q.z-9.)*slope.y;
  float depth=2.8+9.2*smoothstep(15.,26.,h);
  float arc=7.26+.408*(h-14.)+1.2*smoothstep(19.,26.,h)-.95*smoothstep(26.,33.,h);
  float tip=smoothstep(21.,29.,h);
  arc+=.38*tip-step(0.,q.x)*(1.31+.30*tip-.41*smoothstep(.32,.54,t));
  arc+=(t-.30)*depth+6.*pow(max(0.,t-.38),2.);
  arc+=step(0.,q.x)*smoothstep(.32,.53,t)*(.23-.38*smoothstep(15.,21.,h)+.34*tip);
  arc-=.29*tip*step(q.x,0.);
  arc-=1.58*(1.-smoothstep(5.,13.,h))+1.52*(1.-smoothstep(.05,.21,t));
  float gap=abs(q.x)+q.z*t-arc;
  return mix(1.,gap,smoothstep(7.3,10.,-q.y)*smoothstep(.05,.13,t));
}`;
const nasalFragment=`centroid varying float vClearance;
float visibleRim(){return smoothstep(-.52,.52,vClearance);}`;
function frameMaterial(env,angles){
  const m=new THREE.MeshStandardMaterial({name:'Acetate',color:0x050506,roughness:.15,metalness:0,envMap:env,envMapIntensity:1.0});
  const w=new Float32Array(12);
  m.userData.setView=y=>{
    if(!angles) return;
    let i=0; while(i<angles.length-2 && y>angles[i+1]) i++;
    const f=THREE.MathUtils.clamp((y-angles[i])/(angles[i+1]-angles[i]),0,1);
    w.fill(0); w[i+1]=f*f*(3-2*f); w[i]=1-w[i+1];
  };
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('void main() {','attribute float _lift;\nvoid main() {').replace('#include <project_vertex>','#include <project_vertex>\n vec4 lq=projectionMatrix*(mvPosition+vec4(0.,0.,max(0.,_lift),0.)); gl_Position.z=lq.z/lq.w*gl_Position.w;');
    if(!angles) return;
    s.uniforms.frameWeights={value:w};
    const band='varying vec3 vBand; centroid varying vec3 vTurn, vShoulder; varying vec2 vBrow;\n';
    s.vertexShader=nasalVertex+band+'vec2 stripData(vec4 a,vec4 w){ vec4 code=floor(255.*a+.5); return vec2(dot(floor(code/16.),w),dot(mod(code,16.),w)); }\n'+s.vertexShader;
    s.fragmentShader=nasalFragment+band+s.fragmentShader;
    s.vertexShader='attribute vec4 _sheen0,_sheen1,_sheen2,_edge0,_edge1; uniform vec4 frameWeights[3]; varying float vFrameLight, vBounce; centroid varying float vRim; centroid varying vec2 vLip; centroid varying vec3 vPad;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vPad=_edge0.w<-.5 ? _edge1.xyz : vec3(0.);
      if(_edge1.w>.5) {
        float side=sign(position.x);
        float facing=side*dot(normalize(-modelViewMatrix[3].xyz),normalMatrix[0]);
        vPad=vec3(_edge1.xy*vec2(127.,127./12.),side*(.25+.1*clamp(4.*facing,-1.,1.)));
        float bar=smoothstep(.0,.055,facing)*smoothstep(1.,7.,vPad.x)
                 *(1.-smoothstep(58.,78.,vPad.x));
        float lowerBar=mix(-.00068,-.00007,step(0.,side));
        transformed.y+=bar*mix(lowerBar,.00056,smoothstep(1.,5.,vPad.y));
        float shoulder=smoothstep(61.,84.,vPad.x)*(1.-smoothstep(84.,95.,vPad.x));
        transformed.y+=mix(-.00105,.00058,step(0.,side))*shoulder
                     *smoothstep(1.3,4.3,vPad.y)*smoothstep(.0,.09,facing);
        if(side<0.) {
          float q=vPad.x;
          float hook=smoothstep(71.,88.,q)*(1.-smoothstep(90.,104.,q));
          float arch=smoothstep(47.,62.,q)*(1.-smoothstep(63.,78.,q));
          float lip=1.-smoothstep(.7,4.5,vPad.y);
          float reveal=smoothstep(.085,.305,facing);
          transformed.x+=.001*hook*mix(1.98,-1.65,reveal);
          float bend=smoothstep(47.,71.,q)*(1.-smoothstep(85.,108.,q));
          float lower=bend*mix(.35,1.,lip)*smoothstep(.0,.085,facing);
          transformed.xz+=vec2(.00138,-.0068)*lower;
          transformed.y+=.001*(lip*.98*arch
                              -.86*smoothstep(79.,90.,q)*hook*(1.-lip));
        }
      }
      float inside=smoothstep(.08,.88,-sign(position.x)*normal.x);
      vBounce=inside*smoothstep(0.,.001,_lift)*mix(.125,.235,step(0.,position.x));
      vRim=1.;
      float span=1000.*position.x+2.18;
      float eyeX=dot(normalize(-modelViewMatrix[3].xyz),normalMatrix[0]);
      float remote=smoothstep(.012,.135,-sign(span)*eyeX);
      float endCap=smoothstep(61.,66.7,abs(span));
      float height=156.05-1000.*position.y-.00835*span-.000096*span*span;
      vTurn=vec3(span,height,-sign(span)*eyeX);
      if(abs(vPad.z)<.01) vPad.x=smoothstep(7.,22.,height)*mix(1.,.54,step(0.,span))*(1.-smoothstep(38.,55.,-span));
      float returnView=smoothstep(-.010,.093,-sign(span)*eyeX);
      float taper=smoothstep(3.,7.,height);
      float tip=mix(.43+.08*taper,.26+.16*taper,step(0.,span));
      transformed.x-=sign(span)*.001*tip*remote*endCap;
      transformed.y-=.00103*returnView*endCap*smoothstep(4.,8.,height);
      vFrameLight=dot(_sheen0,frameWeights[0])+dot(_sheen1,frameWeights[1])+dot(_sheen2,frameWeights[2]);
      vBand=vec3(0.);
      vBrow=vec2(0.);
      vShoulder=vec3(0.);
      if(_edge1.w>.5) {
        float q=vPad.x;
        vShoulder.x=7.61+.008*q-2.39*smoothstep(59.,73.,q)
                    -1.04*smoothstep(73.,84.,q)-vPad.y;
        vec3 sight=-(modelViewMatrix*vec4(position,1.)).xyz*normalMatrix;
        float side=sign(span);
        float pinZ=112.44+.86*side-.072*(height-4.);
        float pinX=67.58+.05*side-.0074*side*(height-4.);
        vShoulder.z=abs(span)-pinX+side*sight.x/max(.01,sight.z)*(pinZ-1000.*position.z);
      }
      if(_lift < -1.) {
        vec2 light=stripData(_sheen0,frameWeights[0])+stripData(_sheen1,frameWeights[1])+stripData(_sheen2,frameWeights[2]);
        vBand=vec3(-_lift-4.-(.30*light.y-1.2)/2.86,light.x/15.,1.);
        vFrameLight=.017;
      }
      vLip=vec2(0.);
      if (dot(_edge0.xyz,_edge0.xyz)>.5) {
        vec3 radial=normalize(_edge0.xyz), axis=normalize(_edge1.xyz);
        vec3 ray=-(modelViewMatrix*vec4(position,1.)).xyz;
        float slope=dot(ray,normalMatrix*radial)/max(.001,dot(ray,normalMatrix*axis));
        float lip=slope>0. ? -2.06 : -.74;
        float bridge=(1.-smoothstep(.015,.025,abs(position.x+.0022)))*
                     (1.-smoothstep(.149,.161,position.y));
        float contact=smoothstep(.0,.65,-radial.x*sign(position.x+.0022)-radial.y*.85);
        float lower=smoothstep(.18,.85,-radial.y)*(1.-smoothstep(.127,.142,position.y));
        float lateral=position.x+.0022;
        float lug=smoothstep(.051,.060,abs(lateral))*
                  smoothstep(-.08,.26,sign(lateral)*radial.x+.55*radial.y)*
                  smoothstep(.125,.136,position.y);
        float under=smoothstep(.060,.063,abs(lateral))*smoothstep(.22,.82,-radial.y)
                   *smoothstep(.141,.145,position.y);
        lug=max(lug,under);
        float margin=mix(mix(.63*lower,.52,lug),.43+.34*contact,bridge)*(1.-smoothstep(.07,.74,_edge0.w));
        vec3 centre=1000.*position+radial*_edge0.w-axis*(2.8*_edge1.w);
        float x=centre.x+2.18, drop=156.05-centre.y-.00835*x-.000096*x*x;
        float corner=smoothstep(43.,51.,abs(x))*smoothstep(13.,21.,drop)
                    *smoothstep(.22,.72,sign(x)*radial.x-radial.y);
        margin=mix(margin,.58*(1.-smoothstep(.07,.74,_edge0.w)),corner);
        float seat=smoothstep(10.,25.,drop)*smoothstep(47.,54.,-x)*smoothstep(.02,.47,radial.x);
        float cut=.96*seat;
        margin+=cut*(1.-smoothstep(.07,.74,_edge0.w));
        float rollIn=smoothstep(17.,24.,drop)*(1.-smoothstep(20.,26.,-x))
                    *smoothstep(.06,.30,-radial.x)*step(x,0.);
        float inward=smoothstep(.18,.66,radial.y-sign(abs(x)-32.)*sign(x)*radial.x);
        vPad.y=vPad.x*inward*(1.-smoothstep(.0,.68,_edge0.w));
        float returnLip=rollIn*smoothstep(.0,.16,-eyeX);
        vLip=vec2(vFrameLight*(1.-returnLip*mix(.07,.50,smoothstep(.21,.7,-_edge1.w))),rollIn);
        float polish=rollIn*(1.-smoothstep(.08,.54,_edge0.w));
        margin+=.15*polish;
        float viewX=eyeX;
        float top=smoothstep(46.,55.,-x)*smoothstep(.40,.78,radial.y)
                 *(1.-smoothstep(9.,12.,drop));
        float key=top*smoothstep(-.09,.055,viewX);
        float falloff=smoothstep(.054,.205,viewX)*smoothstep(49.,57.,-x);
        float sideLip=remote*smoothstep(60.,65.,abs(x))*
                      smoothstep(.12,.64,sign(x)*radial.x-.45*radial.y);
        float away=-sign(x)*viewX;
        float reach=abs(x)+18.*smoothstep(.17,.36,away);
        float shoulder=smoothstep(49.,56.,reach)*smoothstep(.39,.77,radial.y)
                       *(1.-smoothstep(2.,6.,drop))*smoothstep(.076,.161,away);
        float brow=top*(1.-smoothstep(.015,.113,away))*smoothstep(-.34,-.23,away);
        margin+=.18*brow*(1.-smoothstep(.07,.55,_edge0.w));
        margin+=(max(1.46*key*falloff,1.58*shoulder*shoulder)+.48*sideLip)*(1.-smoothstep(.07,.55,_edge0.w));
        float bend=remote*smoothstep(49.,57.,abs(x))*smoothstep(10.,16.,drop)
                  *smoothstep(.30,.82,sign(x)*radial.x-radial.y);
        float crest=1.-smoothstep(12.,21.,drop);
        float rake=smoothstep(16.,23.,drop)*(1.-smoothstep(24.,30.,drop));
        margin+=bend*.57*crest*(1.-smoothstep(.07,.55,_edge0.w));
        transformed+=.000986*margin*radial;
        float dist=(_edge0.w-margin+slope*(2.8*_edge1.w-lip))*inversesqrt(1.+slope*slope);
        vBrow=vec2(dist+slope*lip*inversesqrt(1.+slope*slope),brow);
        float socket=smoothstep(52.,58.,x)*smoothstep(.52,.88,-radial.x)
                    *smoothstep(-3.,4.,drop)*(1.-smoothstep(18.,24.,drop));
        vBrow.y-=socket;
        vShoulder=vec3(dist,shoulder,step(0.,x));
        float optical=(dist+.16*contact)/(.46+.16*contact);
        vRim=mix(mix(1.,(dist+.405*lower)/.235,lower),optical,bridge);
        vRim=mix(vRim,(dist+.59)/.45,polish);
        vRim=mix(vRim,(dist+.12)/.62,lug);
        vRim=mix(vRim,(dist+.04)/1.04,sideLip);
        vRim=mix(vRim,(dist+.05)/.75,under);
        vRim=mix(vRim,(dist+mix(.32,.02,falloff))/mix(.56,1.6,falloff),key);
        vRim=mix(vRim,(dist+.73*cut)/.43,smoothstep(0.,.32,cut));
        vRim=mix(vRim,(dist+.28)/.44,corner);
        float width=mix(.12,.43,step(0.,x))*crest-mix(.24,-.03,step(0.,x))*rake;
        vRim=mix(vRim,(dist+width+.22)/.58,bend);
        float front=smoothstep(-.46,-.22,_edge1.w);
        float facet=smoothstep(.07,.54,_edge0.w);
        float roll=smoothstep(56.,63.,-x);
        float shine=facet*mix(1.,.65+.08*roll,smoothstep(.55,.74,_edge0.w));
        float strip=shine*mix(.95-.15*roll,.35,falloff);
        vFrameLight=mix(vFrameLight,front*strip,key);
      }
      vClearance=clearance(transformed);`);
    s.fragmentShader='varying float vFrameLight, vBounce; centroid varying float vRim; centroid varying vec2 vLip; centroid varying vec3 vPad;\n'+s.fragmentShader.replace('#include <colorspace_fragment>',`#include <colorspace_fragment>
      float sheen=mix(vFrameLight,vLip.x,vLip.y);
      float crossRim=vBand.x/max(.001,vBand.z);
      vec2 grad=vec2(dFdx(crossRim),dFdy(crossRim));
      float variance=.255*.255+dot(grad,grad)/12.;
      float bandLight=.94*vBand.y*.255*inversesqrt(variance)*exp(-.5*crossRim*crossRim/variance);
      sheen+=bandLight;
      vec3 acetate=vec3(.020,.007,.011)+vec3(1.04,1.,.99)*sheen;
      acetate+=vec3(.06,-.02,-.045)*bandLight;
      acetate+=vec3(1.,.76,.66)*vBounce;
      gl_FragColor.a=smoothstep(-1.,1.,vRim);
      gl_FragColor.rgb=mix(acetate,gl_FragColor.rgb,.10);
      float footprint=min(1.,fwidth(vShoulder.x));
      vec2 hingeGrad=vec2(dFdx(vShoulder.z),dFdy(vShoulder.z));
      vec2 pixel=vec2(dFdx(vBrow.x),dFdy(vBrow.x));
      if(vBrow.y>0.){
        float u=-vTurn.x, yaw=vTurn.z;
        float bend=smoothstep(50.,59.,u);
        float end=smoothstep(60.,65.,u);
        float turn=smoothstep(-.26,.06,yaw);
        float peak=mix(.65,.25,bend)+.22*end+1.19*min(yaw,.06);
        float sigma=.357-.094*bend;
        float w=sqrt(sigma*sigma+dot(pixel,pixel)/12.);
        float d=vBrow.x-peak;
        float g=d/w;
        float light=mix(.56,.99,turn)-.19*end-.48*(1.-turn)*(1.-smoothstep(49.,55.,u));
        float stripe=light*exp(-.5*g*g)*sigma/w;
        float roll=smoothstep(-.89,-.38,d);
        float weight=vBrow.y*(1.-smoothstep(.58,.74,vBrow.x));
        gl_FragColor.a=mix(gl_FragColor.a,roll,weight);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.022,.013,.018)+stripe,weight);
      }
      if(vShoulder.y>0.){
        float d=vShoulder.x, fill=vShoulder.z, yaw=vTurn.z;
        float u=abs(vTurn.x);
        float end=u+81.*yaw;
        float litBrow=1.-smoothstep(68.,73.,end);
        float turn=mix(smoothstep(.216,.282,yaw)*(1.-litBrow),smoothstep(.19,.30,yaw),fill);
        float sweep=smoothstep(48.,56.,u)*(1.-smoothstep(58.,63.,u));
        float rake=.16+.35*sweep-.22*smoothstep(.39,.47,yaw);
        float roll=mix(.55-.48*turn,.14-.05*smoothstep(59.,66.,u),fill);
        float haze=roll*smoothstep(mix(-1.33,-2.06,fill),-.39,d);
        float w=sqrt(.042+.083*footprint*footprint);
        float offset=mix(.34-.55*turn-.24*sweep*turn,.11-rake,fill);
        float g=(d-offset)/w;
        float facet=exp(-.5*g*g)*.205/w;
        float gloss=(1.-fill)*(1.-turn);
        float depth=d-offset;
        float body=smoothstep(-.37,.56,depth*mix(1.,1.42,fill));
        float alpha=mix(haze,1.,body)-.51*gloss*facet;
        float face=fill*smoothstep(.13,.23,yaw);
        float transmission=smoothstep(.39,.90,depth)*(1.-smoothstep(.94,1.54,depth));
        alpha-=.18*face*transmission;
        float coverage=vShoulder.y;
        float limit=smoothstep(-.49,-.03,d+mix(.31*turn,rake,fill))+haze+1.-smoothstep(.12,.52,coverage);
        gl_FragColor.a=mix(min(gl_FragColor.a,limit),clamp(alpha,0.,1.),coverage);
        float light=mix(.12,.84,litBrow)*gloss;
        vec3 polished=vec3(.024,.016,.021)+.18*(1.-body)+facet*light;
        polished+=.079*face*transmission;
        gl_FragColor.rgb=mix(gl_FragColor.rgb,polished,coverage*(1.-smoothstep(.52,.74,d)));
      }
      if(abs(vPad.z)<.01) {
        float side=step(0.,vTurn.x), h=vTurn.y;
        float outboard=smoothstep(44.,52.,abs(vTurn.x));
        float path=h-mix(29.6,24.6,side);
        float grazing=mix(smoothstep(.216,.356,vTurn.z),smoothstep(.16,.30,vTurn.z),side);
        float thin=exp(-.5*path*path/mix(7.6,4.,side));
        float returnFace=side*smoothstep(7.,13.,h)*(1.-smoothstep(20.,29.,h));
        float u=abs(vTurn.x);
        float t=clamp(h-19.,0.,7.);
        float along=61.4-.119*(h-14.)-.058*t*t-u;
        float diagonal=.707*(83.55-u-h);
        float inset=mix(along,diagonal,smoothstep(21.,26.,h));
        float bandWidth=max(.43,.68*fwidth(inset));
        float line=1.-smoothstep(.13,bandWidth+.44,abs(inset-1.11));
        float trans=grazing*outboard*(mix(.76,.35,side)*thin*
                    mix(.56+.44*line,.43+.57*line,side)+.26*returnFace*(.24+.96*line));
        gl_FragColor.a*=1.-trans;
        gl_FragColor.rgb+=vec3(.058,.054,.052)*line*returnFace*grazing;
        vec3 spill=vec3(.042,-.006,.001)*vPad.x+vec3(.266,.095,.046)*vPad.y;
        gl_FragColor.rgb+=spill*(1.-.66*sheen);
        if(vBrow.y<0.){
          float turn=smoothstep(.01,.16,vTurn.z);
          float reach=smoothstep(.11,.40,vTurn.z);
          float weight=-vBrow.y*smoothstep(-.045,.075,vTurn.z);
          float d=vBrow.x+.07+.46*reach;
          float sigma=.235+.14*reach;
          float w=sqrt(sigma*sigma+dot(pixel,pixel)/12.);
          float line=exp(-.5*d*d/(w*w))*sigma/w;
          float amber=1.-smoothstep(-.22,.66,d);
          vec3 wall=vec3(.024,.003,.004)
                  +vec3(.19,.019,.002)*amber*(1.-.46*reach)
                  +vec3(.083,.131,.116)*line*turn;
          gl_FragColor.rgb=mix(gl_FragColor.rgb,wall,weight*(1.-smoothstep(.41,.72,vBrow.x)));
          gl_FragColor.a*=1.-weight*(1.-turn)*.60*amber;
        }
      }
      if(abs(vPad.z)>.1 && abs(vPad.z)<.4) {
        float q=vPad.x, h=vPad.y;
        float lit=step(vPad.z,0.);
        float outside=smoothstep(.21,.265,abs(vPad.z));
        float grazing=1.-smoothstep(.286,.327,abs(vPad.z));
        float rise=smoothstep(51.,68.,q);
        vec3 bar=mix(vec3(.116,.085,.071),vec3(.018,.013,.016),lit);
        bar+=vec3(.049,.034,.026)*grazing;
        bar*=.81+.24*smoothstep(.7,6.,h);
        bar=mix(bar,vec3(.071,.027,.023),.72*smoothstep(48.,80.,q));
        float facing=-vTurn.z;
        float glint=1.-smoothstep(.0,.080,abs(facing));
        float foot=1.-smoothstep(1.3,7.4,h);
        float seam=vShoulder.z-mix(.55*glint-2.6*facing,.86*glint+.12,lit);
        float radius=mix(.29,.48,glint);
        float width=sqrt(radius*radius+min(1.,dot(hingeGrad,hingeGrad))/12.);
        float hinge=exp(-.5*seam*seam/(width*width))*radius/width;
        float pin=smoothstep(6.3,7.75,h);
        float silver=mix(.058+.052*glint,.031+.33*(1.-smoothstep(.077,.165,facing)),lit);
        silver=mix(silver,.18+.51*foot,glint*lit)+.26*pin*(1.-glint*lit);
        float glancing=1.-smoothstep(.11,.26,facing);
        float joint=1.-smoothstep(21.,42.,q);
        bar+=vec3(1.,.94,.88)*hinge*silver*joint;
        float sidePanel=smoothstep(.71,1.59,h)*(1.-smoothstep(6.4,7.48,h));
        float surround=smoothstep(2.,8.,q)*(1.-smoothstep(55.,67.,q));
        bar+=sidePanel*surround*mix(vec3(.019,.015,.018),vec3(.029,.024,.028),lit);
        float turn=smoothstep(54.,68.,q);
        float band=h-(.61+2.15*turn-1.39*smoothstep(73.,89.,q)-.73*turn*lit);
        float fold=smoothstep(51.+lit,59.+lit,q)*(1.-smoothstep(70.,85.+3.*lit,q));
        float strip=1.-smoothstep(.21+.21*lit,.96+.96*lit+.23*turn,abs(band));
        float frontal=1.-smoothstep(.012,.081,-vTurn.z);
        float flank=smoothstep(.14,.29,-vTurn.z);
        strip*=(1.-.97*frontal*lit)*mix(1.,smoothstep(.28,1.09,h),lit*flank);
        strip*=1.-.53*lit*flank*(1.-smoothstep(56.,68.,q));
        float lip=(1.-smoothstep(.40,.96,h))*smoothstep(3.,8.,q)*(1.-smoothstep(52.,62.,q));
        float rimLight=mix(.028+.081*glancing,.066+.30*glancing,lit);
        bar*=1.-.62*(1.-smoothstep(.40,1.05,h))*surround;
        bar+=vec3(1.,.78,.70)*(strip*fold*(.122+.22*lit+.25*(1.-turn)+.08*grazing)
              +lip*rimLight);
        bar+=vec3(.061,.012,.008)*rise*(1.-smoothstep(.6,1.8,h));
        float flankLight=(1.-lit)*smoothstep(.224,.37,facing);
        float crown=vShoulder.x;
        float sigma=sqrt(.044+.083*footprint*footprint);
        float d=(crown-.53)/sigma;
        float rollOff=smoothstep(4.,11.,q)*(1.-smoothstep(60.,78.,q));
        float ridge=(.89*flankLight+.028)*rollOff*.21/sigma*exp(-.5*d*d);
        float studio=smoothstep(6.4,7.58,h)*max(sheen-.095,0.);
        bar+=vec3(.94,.92,.93)*max(studio,ridge);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,bar,outside);
        float underside=(1.-outside)*(1.-smoothstep(.30,1.1,h));
        vec3 bounce=mix(vec3(.206,.138,.104),vec3(.113,.064,.043),lit);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,bounce,underside*.91);
        float thin=1.-smoothstep(.28,1.15,h);
        float extent=min(6.,.46*fwidth(q));
        float contact=smoothstep(82.-extent,91.+extent,q-.85*h);
        float recess=smoothstep(38.,79.,q)*lit*frontal;
        gl_FragColor.a=1.-outside*max(.055*thin*rise+.91*recess,.94*contact);
      }
      if(abs(vPad.z)>.5) {
        float lit=step(vPad.z,0.);
        float edge=smoothstep(.48,.84,vPad.x);
        float foot=smoothstep(-.15,.80,vPad.y);
        float root=1.-smoothstep(.05,.36,vPad.x);
        gl_FragColor.rgb=mix(vec3(.068,.017,.013),vec3(.153,.044,.019),lit)
                          +vec3(.048,.022,.01)*edge+vec3(.074,.031,.017)*foot
                          +vec3(.115,.072,.058)*root;
        gl_FragColor.a=(.94-.044*lit)*(1.-smoothstep(.56,.94,vPad.x))*
                       (1.-smoothstep(.65,.98,abs(vPad.y)));
      }
      gl_FragColor.a*=visibleRim();`);
  };
  return m;
}
function dressFrame(mesh,env){
  if(!mesh.geometry.attributes._lift) mesh.geometry.setAttribute('_lift',new THREE.BufferAttribute(new Float32Array(mesh.geometry.attributes.position.count),1));
  mesh.material=frameMaterial(env,mesh.userData.sheenAngles);
  const g=mesh.geometry, count=mesh.userData.rimIndices;
  if(g.attributes._edge0 && count) {
    const rim=mesh.material;
    rim.transparent=true;
    g.clearGroups();
    g.addGroup(0,count,0);
    g.addGroup(count,g.index.count-count,1);
    const arms=frameMaterial(env,mesh.userData.sheenAngles);
    arms.blending=THREE.CustomBlending;
    arms.blendSrc=THREE.SrcAlphaFactor;
    arms.blendDst=THREE.OneMinusSrcAlphaFactor;
    arms.blendSrcAlpha=THREE.OneFactor;
    arms.blendDstAlpha=THREE.OneMinusSrcAlphaFactor;
    mesh.material=[rim,arms];
    mesh.renderOrder=23;
  }
  return followCamera(mesh);
}
function followCamera(mesh){
  const inv=new THREE.Matrix4(), eye=new THREE.Vector3();
  mesh.onBeforeRender=(r,s,c,g,m)=>{
    const w=c.matrixWorld.elements;
    if(m.envMapRotation) m.envMapRotation.set(0,Math.atan2(w[8],w[10]),0);
    if(m.userData.setView){
      eye.setFromMatrixPosition(c.matrixWorld).applyMatrix4(inv.copy(mesh.matrixWorld).invert());
      m.userData.setView(Math.atan2(eye.x,eye.z)*180/Math.PI);
    }
  };
  return mesh;
}
const LENS={tint:new THREE.Vector3(1.0,.655,.20),floor:new THREE.Vector3(.035,.0,.0),gloss:1};
const LMAP=nasalFragment+`vec3 gain(vec3 s){ return 1.+min(s,vec3(0.)); }
  uniform sampler2D lmap; uniform vec4 lk, parallax; varying vec2 vU; varying float vS, vSeat;
  vec3 rest(out vec3 veil){
    veil=vec3(0.);
    if(lk.z == 0.) return vec3(0.);
    float radius=abs(vS+.0022);
    float cheek=smoothstep(.036,.055,radius);
    float lower=smoothstep(.43,.83,vU.y);
    float nose=smoothstep(.010,.023,radius);
    float gap=mix(.18,1.-.56*lower,nose)+cheek*(1.18-.46*lower);
    gap*=1.-.86*smoothstep(.052,.059,radius);
    float freeGlass=smoothstep(1.25,5.8,vSeat);
    vec2 x=clamp(vU.x+freeGlass*gap*parallax.xy,.004,.996);
    float y=(step(vS,-.002)+clamp(vU.y+freeGlass*mix(1.,gap,.65)*parallax.z,.005,.995))*.5;
    vec3 a=texture2D(lmap,vec2((lk.x+x.x)*lk.z,y)).rgb;
    vec3 b=texture2D(lmap,vec2((lk.x+1.+x.y)*lk.z,y)).rgb;
    a=(a*255.-128.)*(parallax.w/127.);
    b=(b*255.-128.)*(parallax.w/127.);
    veil=mix(max(a,vec3(0.)),max(b,vec3(0.)),lk.y)*(64./255.);
    return mix(min(a,vec3(0.)),min(b,vec3(0.)),lk.y);
  }`;
function lensTintMaterial(map={value:null},lk={value:new THREE.Vector4()}){
  return new THREE.ShaderMaterial({name:'LensTint',transparent:true,depthWrite:false,uniforms:{tint:{value:LENS.tint},lmap:map,lk},
    blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,
    vertexShader:nasalVertex+'attribute float _seat; varying vec2 vU; varying float vS,vSeat; void main(){vClearance=clearance(position);vU=uv; vS=position.x; vSeat=_seat; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:LMAP+`uniform vec3 tint;
    void main(){
      float side=step(0.,vS);
      float away=clamp(-sign(vS)*lk.w,-30.,30.);
      float edge=mix(.0715,.067,side)-.054*(tan(radians(away))+.058);
      edge-=.0012*(1.-smoothstep(.23,.68,vU.y));
      float clear=smoothstep(-.0015,.0008,abs(vS)-edge)
                 *smoothstep(.037,.048,abs(vS))*smoothstep(4.,9.,away);
      float upper=1.-smoothstep(.32,.51,vU.y);
      vec3 light=mix(vec3(1.,.99,1.37+.82*upper),vec3(1.,1.,1.74),side);
      vec3 veil;
      gl_FragColor=vec4(mix(vec3(1.),tint*gain(rest(veil))*mix(vec3(1.),light,clear),visibleRim()),1.);
    }`});
}
function lensAirMaterial(){ // Studio light through unobstructed glass, masked by the actual head and frame coverage.
  return new THREE.ShaderMaterial({name:'LensAir',transparent:true,depthWrite:false,
    blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneMinusDstAlphaFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneMinusDstAlphaFactor,blendDstAlpha:THREE.OneFactor,
    vertexShader:'varying float side; void main(){side=step(0.,position.x); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying float side;
      void main(){
        gl_FragColor=vec4(mix(vec3(.258,.148,.044),vec3(.298,.182,.102),side),1.);
      }`});
}
function lensGlossMaterial(map={value:null},lk={value:new THREE.Vector4()}){
  return new THREE.ShaderMaterial({name:'LensGloss',transparent:true,depthWrite:false,uniforms:{floorC:{value:LENS.floor},gloss:{value:LENS.gloss},lmap:map,lk},
    blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor,
    vertexShader:nasalVertex+'attribute float _seat; varying vec3 vN,vP,vGlass; varying vec2 vU; varying float vS,vSeat; void main(){vClearance=clearance(position);vGlass=position; vU=uv; vS=position.x; vSeat=_seat; vec4 p=modelViewMatrix*vec4(position,1.); vP=p.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*p;}',
    fragmentShader:LMAP+`uniform vec3 floorC,eyeLocal; uniform float gloss; varying vec3 vN,vP,vGlass;
    void main(){ vec3 n=normalize(vN), v=normalize(vP), r=reflect(v,n);
      float y=clamp(lk.w,-7.,26.), side=step(-.002,vS), x=r.x+.645;
      float farTurn=smoothstep(15.,26.,y);
      float base=mix(.010+.000145*(y-14.3)*(y-14.3),
                     .023+.048*(1.-smoothstep(6.,14.,y)),side);
      float curvature=mix(1.03+.00195*(y-9.)*(y-9.)+.64*farTurn,1.02+.09*farTurn,side);
      float slope=mix(.019-.0038*y,.018-.055*farTurn,side);
      float d=r.y-base-x*(slope+curvature*x)+mix(.0045,.0025,side);
      float softness=.0075+.003*abs(x);
      if(side<.5) {
        float end=(x+.240-.038*farTurn+.53*(r.y-.12))/.67;
        float join=max(.034-abs(d-end),0.);
        d=min(d,end)-join*join/.136;
        softness=max(softness,.60*fwidth(d));
      }
      float cornerView=side*(1.-smoothstep(12.,16.,y));
      float onsetLight=cornerView*(1.-smoothstep(8.,13.5,y));
      d+=.010*onsetLight*smoothstep(5.,8.,y)+cornerView*(.002-.019*smoothstep(.20,.32,x));
      softness+=.0025*cornerView;
      float turn=smoothstep(-4.,23.,y);
      float height=smoothstep(-.01,.15,r.y);
      float a=smoothstep(-softness,softness,d)*(.48+.19*turn+.16*height-.037*side+.050*farTurn*(1.-side))*gloss;
      a*=1.-.74*onsetLight*(1.-smoothstep(.6,3.6,vSeat));
      vec3 light=vec3(.96,.755,.65)+vec3(-.065,.047,.077)*turn+vec3(.014,.025,.045)*height;
      light-=vec3(.0,.035,.035)*side;
      light+=vec3(-.067,.029,.116)*onsetLight;
      float strip=r.x-.13*r.y;
      float nasal=.807-.21*smoothstep(17.,27.,-lk.w);
      float temporal=.67-.119*smoothstep(11.,26.,-lk.w);
      float onset=mix(nasal,temporal,side);
      float visible=smoothstep(7.,13.,-lk.w);
      float lower=1.-smoothstep(-.26-.08*visible,-.12*visible,r.y);
      float width=max(mix(.012,.006,visible),.69*fwidth(strip))+mix(.035,.014,visible)*lower;
      float sb=smoothstep(onset-width,onset+width,strip)*(1.-smoothstep(.74,1.,strip))*(.13-mix(.064,.104,visible)*lower);
      light=mix(light,vec3(1.,.80,.71),step(a,sb)); a=max(a,sb);
      vec3 veil;
      vec3 s=rest(veil);
      float away=-sign(vS)*lk.w;
      float corner=smoothstep(.043,.055,abs(vS+.0022))*smoothstep(2.,9.,away);
      float drop=smoothstep(.53,.84,vU.y);
      float wall=1.36+.84*drop-.34*side;
      float blur=max(.43,.72*fwidth(vSeat));
      float cover=corner*(1.-smoothstep(wall-blur,wall+blur,vSeat));
      float lip=1.-smoothstep(.05,blur+.14,abs(vSeat-wall+.69));
      vec3 edge=vec3(.136,.032,.017)+lip*vec3(.122,.102,.076);
      vec4 glass=vec4((floorC*gain(s)+veil)*(1.-a)+light*a,a);
      if (away>4. && abs(vS)>.036) {
        vec3 ray=(eyeLocal-vGlass)/(eyeLocal.z-vGlass.z);
        vec2 temple=1000.*(vGlass.xy+ray.xy*(.055-vGlass.z));
        vec2 ear=temple-43.*ray.xy;
        float turnOff=min(27.,away)-mix(13.,14.,side);
        float tangent=mix(71.4+.225*turnOff+.018*turnOff*turnOff,
                          67.55+.098*turnOff+.030*turnOff*turnOff,side);
        float depthY=155.-temple.y;
        float cheek=tangent+3.56*smoothstep(0.,28.,depthY);
        float dist=abs(temple.x)-cheek;
        float openSide=smoothstep(-.43,.46,dist);
        float aperture=smoothstep(4.,8.,away)*(1.-smoothstep(26.,32.,away));
        float wide=smoothstep(13.,20.,away);
        float crest=abs(ear.x)-mix(89.6,87.8,side)+.032*(ear.y-138.);
        float arch=ear.y-151.+.12*pow(max(0.,abs(ear.x)-83.),2.);
        float cap=ear.y-153.8+.073*pow(max(0.,abs(ear.x)-84.),2.);
        float overlap=(1.-wide)*smoothstep(144.,150.,ear.y);
        arch=mix(arch,cap,overlap);
        crest-=1.65*overlap;
        float outside=max(smoothstep(-.5,.48,crest),smoothstep(-.35,.7,arch));
        float fold=exp(-.57*(crest+1.)*(crest+1.))*smoothstep(126.,137.,ear.y);
        float h=temple.y-151.65+mix(mix(.21,.16,side),.05,wide)*clamp(dist,0.,7.)+.68*wide;
        float arm=smoothstep(-.39,.39,h)*(1.-smoothstep(5.3,7.5,h));
        float offset=abs(ear.x)-mix(85.,83.5,side);
        float roll=ear.y-mix(151.35,151.95,side)+.078*offset*offset;
        float scatter=exp(-mix(.30,.64,side)*roll*roll-.045*offset*offset);
        vec3 acetate=mix(vec3(.125,.029,.014),vec3(.197,.084,.053),side);
        acetate+=vec3(.067,.032,.023)*smoothstep(2.,5.,h);
        vec3 skin=mix(vec3(.50,.162,.061),vec3(.45,.095,.035),side);
        skin+=vec3(.24,.178,.133)*(1.-side)*smoothstep(6.,18.,depthY);
        skin=mix(skin,mix(vec3(.86,.54,.42),vec3(.66,.31,.15),side),fold);
        skin=mix(skin,mix(vec3(.805,.52,.39),vec3(.61,.35,.195),side),scatter);
        vec3 air=mix(vec3(.293,.151,.046),vec3(.308,.183,.107),side);
        vec3 contact=mix(mix(skin,air,outside),acetate,arm);
        float shade=smoothstep(-1.,1.5,depthY)*(1.-smoothstep(7.,11.,depthY));
        vec3 lit=mix(vec3(.514,.231,.089),vec3(.823,.443,.225),side);
        lit=mix(lit,vec3(.318,.137,.066),shade*side);
        lit*=1.-.21*(1.-side)*shade;
        lit+=vec3(.111,.065,.01)*(1.-side)*smoothstep(10.,24.,depthY);
        contact=mix(lit,contact,openSide);
        float local=smoothstep(-2.7,-.28,dist);
        float closeUp=max(.81*arm+.78*(1.-arm)*scatter,.57*fold);
        float w=aperture*mix(.30*local+(.70*closeUp-.16)*openSide,
                           local*mix(.93,.94,openSide)*(1.-.81*arm*smoothstep(.4,3.,dist)),wide);
        float junction=(1.-smoothstep(1.65,4.6,abs(h+.94)))*openSide;
        w=max(w,.91*aperture*junction*(1.-wide));
        w*=mix(.53,1.,parallax.w)*smoothstep(.036,.041,abs(vS));
        glass.rgb+=w*(1.-a)*(contact-floorC*gain(s)-veil);
        glass.a+=w*(1.-a);
      }
      float seatShade=smoothstep(.77,.96,vU.y)*(1.-cover)*
                      (1.-smoothstep(.61-blur*.46,.93+blur*.46,vSeat));
      glass=mix(glass,vec4(.182,.046,.021,1.),.70*seatShade);
      gl_FragColor=mix(glass,vec4(edge,1.),cover)*visibleRim(); }`});
}
function dressLenses(mesh){ const geo=mesh.geometry, tex=mesh.material&&mesh.material.map, keys=mesh.userData.keys, map={value:tex||null}, lk={value:new THREE.Vector4()};
  if(tex){ tex.colorSpace=THREE.NoColorSpace; tex.minFilter=THREE.LinearFilter; tex.generateMipmaps=false; tex.needsUpdate=true; }
  mesh.material=lensTintMaterial(map,lk); mesh.renderOrder=20; const inv=new THREE.Matrix4(), c=new THREE.Vector3();
  const air=new THREE.Mesh(geo,lensAirMaterial()); air.name='LensAir'; air.renderOrder=20.5;
  const g=new THREE.Mesh(geo,lensGlossMaterial(map,lk)); g.name='LensGloss'; g.renderOrder=21;
  const shift=new THREE.Vector4(0,0,0,1);
  g.material.uniforms.eyeLocal={value:c};
  mesh.material.uniforms.parallax=g.material.uniforms.parallax={value:shift};
  if(keys) mesh.onBeforeRender=(r,s,cam)=>{
    c.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv.copy(mesh.matrixWorld).invert());
    const y=Math.atan2(c.x,c.z)*180/Math.PI;
    let i=0; while(i<keys.length-2&&y>keys[i+1]) i++;
    const f=Math.min(1,Math.max(0,(y-keys[i])/(keys[i+1]-keys[i])));
    lk.value.set(i,f*f*(3-2*f),tex&&LENS.map!==false?1/keys.length:0,y);
    const rad=Math.PI/180, yaw=THREE.MathUtils.clamp(y,keys[0],keys[keys.length-1])*rad;
    const pitch=Math.atan2(c.y,Math.hypot(c.x,c.z))-.095;
    const dx=a=>(Math.tan(a*rad)-Math.tan(yaw))*17/52;
    const fade=1-.80*THREE.MathUtils.smoothstep(Math.abs(pitch),.035,.18);
    shift.set(dx(keys[i]),dx(keys[i+1]),THREE.MathUtils.clamp(pitch,-.18,.18)*17/41,fade);
  };
  mesh.add(air,g); return mesh; }

const EYE={light:new THREE.Vector3(-.34,.36,.86),shine:.50,through:1.6};
function dressEye(mesh){
  const x=mesh.userData, tex=mesh.material.map; tex.colorSpace=THREE.NoColorSpace; tex.needsUpdate=true; tex.anisotropy=8; tex.generateMipmaps=true;
  const b=x.basis, u={map:{value:tex},side:{value:x.side},basis:{value:new THREE.Matrix3().set(b[0],b[1],b[2],b[3],b[4],b[5],b[6],b[7],b[8])},gaze:{value:new THREE.Vector2()},
    R:{value:x.radius},eyeMap:{value:x.eyeMap},lidMap:{value:new THREE.Vector2(...x.lidMap)},cam:{value:new THREE.Vector3()},L:{value:EYE.light.clone()},shine:{value:EYE.shine},through:{value:EYE.through}};
  const vs=`varying vec3 vP; void main(){ vP=position; vec4 e=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*e; vec4 q=projectionMatrix*(e+vec4(0.,0.,.010,0.)); gl_Position.z=q.z/q.w*gl_Position.w; }`  // depth test 10 mm nearer: the closed lid film of the skin never covers the eye;
  const head=`varying vec3 vP; uniform sampler2D map; uniform float side,R,eyeMap,shine,through; uniform mat3 basis; uniform vec2 gaze,lidMap; uniform vec3 cam,L;
    mat3 look(vec2 g){ float a=cos(g.x),b=sin(g.x),c=cos(g.y),d=sin(g.y); return mat3(a,0.,-b, 0.,1.,0., b,0.,a)*mat3(1.,0.,0., 0.,c,d, 0.,-d,c); }
    bool ball(vec3 o,vec3 d,vec3 c,float r,out vec3 p){ vec3 q=o-c; float h=dot(q,d),k=h*h-dot(q,q)+r*r; if(k<0.)return false; p=o+d*(-h-sqrt(k)); return true; }
    vec4 lid(vec3 p){ vec2 t=clamp(p.xy/lidMap+.5,0.,1.); return texture2D(map,vec2((side+clamp(t.x,.002,.998))*.5,1.-(512.+256.*(1.-t.y))/768.)); }`;
  const flip=tex.flipY?'':'uvY';
  const smp=tex.flipY?(s=>s):(s=>s.replace('1.-(512.+256.*(1.-t.y))/768.','(512.+256.*(1.-t.y))/768.'));
  const ty=tex.flipY?'1.-(512.*(.5-e.y/eyeMap))/768.':'(512.*(.5-e.y/eyeMap))/768.';
  const eye=new THREE.ShaderMaterial({name:'Eye',uniforms:u,transparent:true,depthWrite:false,vertexShader:vs,fragmentShader:smp(head)+`
    void main(){ vec3 d=normalize(vP-cam),p; if(!ball(cam,d,vec3(0.),R,p)) discard; vec4 k=lid(p); k.r*=smoothstep(.965,.86,length(p.xy)/R); if(k.r<.004) discard;
      vec3 e=(basis*p)*look(gaze); vec3 c=texture2D(map,vec2((side+clamp(.5+e.x/eyeMap,.002,.998))*.5,${ty})).rgb;
      c.b*=through; gl_FragColor=vec4(min(c*k.g*1.35,1.),k.r); }`});
  const wet=new THREE.ShaderMaterial({name:'EyeShine',uniforms:u,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,
    vertexShader:vs,fragmentShader:smp(head)+`
    void main(){ vec3 d=normalize(vP-cam),p,q; mat3 G=look(gaze); if(!ball(cam,d,vec3(0.),R,p)) discard; float a=lid(p).r; vec3 e=(basis*p)*G;
      vec3 ax=(G*vec3(0.,0.,1.))*basis; vec3 cc=ax*R*.40; if(!ball(cam,d,cc,R*.655,q))discard; vec3 n=normalize(q-cc);
      vec3 r=reflect(d,n); vec3 w=normalize(L); vec3 t=normalize(cross(vec3(0.,1.,0.),w)), v=cross(w,t); vec2 s=vec2(dot(r,t),dot(r,v)); float f=step(0.,dot(r,w));
      float turn=dot(ax,normalize(cross(vec3(0.,1.,0.),-d)));
      float oblique=smoothstep(.035,.30,turn);
      s+=vec2(mix(.303,.095,side)-.18*turn,-.013+.034*side+.064*side*oblique);
      float lidShade=1.-oblique*mix(.34,1.,side)*smoothstep(-.09,.10,s.y-.18*s.x);
      float falloff=(1.-.72*smoothstep(.31,.47,turn))*(1.-.21*oblique);
      float strip=(1.-side)*oblique*(1.-smoothstep(.027,.105,abs(s.y-.32*s.x-.17)));
      s.x*=1.+.75*oblique*smoothstep(.03,.26,s.x);
      s=mat2(.80,-.60,.60,.80)*s;
      vec2 u=s/vec2(.35,.26);
      float rad=length(u), aa=clamp(.52*fwidth(rad),.17,.52);
      float disc=1.-smoothstep(1.-aa,1.+aa,rad);
      float slit=length((u-vec2(-.11,.28))/vec2(.82,.38));
      float bar=smoothstep(.4,1.36,slit)*mix(1.,.38,smoothstep(-.17,.70,u.y));
      bar*=mix(.59,1.,smoothstep(-.87,.25,u.x));
      float h=disc*max(bar*lidShade,.79*strip)*f*falloff*(1.-smoothstep(.40,.50,length(e.xy)/R));
      gl_FragColor=vec4(vec3(.56,.515,.525)*h*a*shine,0.); }`});
  mesh.material=eye; mesh.renderOrder=10; const s=new THREE.Mesh(mesh.geometry,wet); s.name='EyeShine'; s.renderOrder=20.75; mesh.add(s);
  const inv=new THREE.Matrix4(); mesh.onBeforeRender=(r,sc,c)=>{ inv.copy(mesh.matrixWorld).invert(); u.cam.value.setFromMatrixPosition(c.matrixWorld).applyMatrix4(inv); u.L.value.copy(EYE.light).transformDirection(c.matrixWorld).transformDirection(inv); };
  mesh.userData.gaze=u.gaze.value; mesh.userData.glassesOn=on=>{ u.through.value=on?EYE.through:1; }; return mesh;
}
const HAIR={minPx:.42,edgeIn:.17,edgeOut:.36,gain:1,grow:`
  vec3 hairGrow(vec3 p) {
    float ax = abs(p.x), up = p.y-.2165, rise = max(.5*(up+sqrt(up*up+.000036))-.0026,0.);
    float m = 1.-exp(-rise/.014), front = smoothstep(.010,.080,p.z)*(1.-smoothstep(.052,.088,ax));
    float lift = smoothstep(.2175,.238,p.y)*(1.-smoothstep(.243,.276,p.y)), low = smoothstep(.196,.216,p.y)*(1.-smoothstep(.220,.240,p.y));
    float fwd = smoothstep(.210,.234,p.y)*(1.-smoothstep(.252,.279,p.y));
    vec3 o = normalize(vec3(p.x, (p.y-.196)*1.15, p.z*.8));
    return p + o*.0035*m*(1.+1.0*smoothstep(.018,.058,ax)) + front*vec3(0., .0052*lift-.0032*low, .0072*fwd);
  }`};
function dressHair(pts,scalp){
  const g=pts.geometry, x=pts.userData, S=x.segments||5, n=g.attributes.position.count; const V=[],I=[];
  for(let i=0;i<=S;i++) V.push(-1,i/S,0, 1,i/S,0); for(let i=0;i<S;i++){ const a=2*i; I.push(a,a+1,a+3); if(i<S-1) I.push(a,a+3,a+2); }
  const G=new THREE.InstancedBufferGeometry(); G.setAttribute('position',new THREE.Float32BufferAttribute(V,3)); G.setIndex(I); G.instanceCount=n;
  const put=(k,s)=>{ const a=g.attributes[s]; let q=a.array, m=a.itemSize; if(a.isInterleavedBufferAttribute){ q=new a.array.constructor(n*m); for(let i=0;i<n;i++) for(let c=0;c<m;c++) q[i*m+c]=a.data.array[i*a.data.stride+a.offset+c]; } G.setAttribute(k,new THREE.InstancedBufferAttribute(q,m,a.normalized)); };
  put('iP','position'); put('iN','normal'); put('iC','color'); put('iD1','_d1'); put('iD2','_d2'); put('iD3','_d3'); put('iC2','_c2');
  const mask=pts.name==='Hair' && scalp, jawMask=pts.name==='Beard' && scalp;
  const count=scalp ? scalp.uniforms.wk.value.length : 0;
  const coverage=mask ? `
    uniform sampler2D fringe; uniform vec2 tilt; uniform vec4 K;
    ${scalp.projection}
    float support(vec3 p){
        vec4 tips=lockCoords(scalpArc(p));
      float alpha=0., total=0.;
        for(int i=0;i<2;i++){
          vec2 px=(i==0 ? tips.xy : tips.zw)+576.*lockTile[i];
          float weight=lockWeight(lockMix[i],p.y);
          vec4 surface=textureLod(fringe,px/vec2(1152.,576.*${count}.),0.);
          float temple=smoothstep(.052,.068,p.x)*(1.-smoothstep(.175,.191,p.y));
          alpha+=weight*surface.a*(1.-temple*smoothstep(.070,.185,surface.r));
        total+=weight;
      }
      return alpha/max(total,1e-6);
    }` : jawMask ? `
    uniform sampler2D jaw;
    uniform vec2 tilt;
    uniform vec4 K;
    uniform mat3 lockR[2];
    uniform vec3 lockT[2];
    uniform vec2 lockTile[2],lockMix;
    float beardSupport(vec3 p){
      float density=0.;
      for(int i=0;i<2;i++){
        vec3 eye=lockR[i]*p+lockT[i];
        vec2 px=(eye.xy/eye.z*K.xy+K.zw+.5)*(1600./3125.)-vec2(512.,640.);
        vec2 uv=(clamp(px,vec2(4.),vec2(572.,316.))/vec2(576.,320.)+lockTile[i])/vec2(2.,${count}.);
        vec4 area=textureLod(jaw,uv,1.5);
        density+=lockMix[i]*(1.-smoothstep(.0025,.021,area.r))*area.a;
      }
      return density;
    }` : '';
  const beard=pts.name==='Beard';
  const m=new THREE.ShaderMaterial({name:pts.name,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    uniforms:{look:{value:0},res:{value:new THREE.Vector2(1,1)},range:{value:x.range},wMax:{value:x.widthMax},cam:{value:new THREE.Vector3()},k:{value:new THREE.Vector4(HAIR.minPx,HAIR.edgeIn,HAIR.edgeOut,HAIR.gain)}},
    vertexShader:`attribute vec3 iP,iN; attribute vec4 iC,iD1,iD2,iD3,iC2; uniform vec2 res; uniform float range,wMax; uniform vec3 cam; uniform vec4 k; varying vec3 vC; varying vec3 vE;
    ${beard?'':HAIR.grow}
    ${coverage}
    void main(){ float t=position.y,u=1.-t; vec3 a=iD1.xyz*range,b=iD2.xyz*range,c=iD3.xyz*range; vec3 p=iP+3.*u*u*t*a+3.*u*t*t*b+t*t*t*c; vec3 d=3.*u*u*a+6.*u*t*(b-a)+3.*t*t*(c-b); ${beard?'':'vec3 g=hairGrow(p); d=(hairGrow(p+d*.02)-g)/.02;'}
      vec4 e=modelViewMatrix*vec4(${beard?'p':'g'},1.); vec4 q=projectionMatrix*e; vec4 q2=projectionMatrix*(e+vec4(normalize(mat3(modelViewMatrix)*d+1e-9)*.0004,0.)); vec2 s=(q2.xy/q2.w-q.xy/q.w)*res; s=length(s)>1e-5?normalize(s):vec2(0.,1.);
      float f=dot(normalize(cam-iP),iN), show=1.-smoothstep(k.y,k.z,f); float w=iC.a*wMax*k.w*(1.-.9*t*t*t)*show; float hw=.5*w*length(projectionMatrix[1].xyz)*length(modelViewMatrix[1].xyz)*res.y*.5/q.w;
      float al=min(1.,hw/k.x); float h=max(hw,k.x); if(show<.01){ gl_Position=vec4(2.,2.,2.,1.); return; }
      al *= 1. - .85 * smoothstep(.165,.205,iP.y);
      ${mask ? 'al *= smoothstep(.67,.95,support(iP)) * smoothstep(.21,.60,support(p));' : ''}
      ${jawMask ? `
      float lower=1.-smoothstep(.055,.079,iP.y);
      if(lower>0.){
        float rooted=smoothstep(.28,.82,beardSupport(iP));
        float tip=smoothstep(.08,.74,beardSupport(p));
        float arc=smoothstep(.069,.085,iP.z+11.*iP.x*iP.x);
        float rise=smoothstep(.004,.070,-tilt.y);
        float density=mix(rooted*(.025+.975*tip),.42+.58*rooted*tip,rise);
        al*=mix(1.,arc*density,lower);
      }` : ''}
      float o=h+.75; q.xy+=vec2(-s.y,s.x)*position.x*o*2./res*q.w; gl_Position=q; vE=vec3(position.x*o,h,al); vC=mix(iC.rgb,iC2.rgb,smoothstep(.05,.7,t)); }`,
    fragmentShader:`uniform float look; varying vec3 vC; varying vec3 vE; void main(){ float a=clamp(vE.y+.5-abs(vE.x),0.,1.)*min(1.,2.*vE.y)*vE.z; if(a<.004) discard; gl_FragColor=vec4(look>.5?mix(vec3(.105),vec3(1.,.31,0.),smoothstep(.3,.8,dot(vC,vec3(.3,.59,.11)))):vC,a); }`});
  if(mask) for(const key of ['fringe','tilt','K','lockR','lockT','lockTile','lockMix','tracking','lockPair']) m.uniforms[key]=scalp.uniforms[key];
  if(jawMask) for(const key of ['jaw','tilt','K','lockR','lockT','lockTile','lockMix']) m.uniforms[key]=scalp.uniforms[key];
  const o=new THREE.Mesh(G,m); o.name=pts.name; o.frustumCulled=false; o.renderOrder=5; const inv=new THREE.Matrix4();
  o.onBeforeRender=(r,s,c)=>{ r.getDrawingBufferSize(m.uniforms.res.value); inv.copy(o.matrixWorld).invert(); m.uniforms.cam.value.setFromMatrixPosition(c.matrixWorld).applyMatrix4(inv); m.uniformsNeedUpdate=true; };
  const P=pts.parent; o.position.copy(pts.position); o.quaternion.copy(pts.quaternion); o.scale.copy(pts.scale); P.add(o); P.remove(pts); return o;
}
function lookAtVisitor(head,eyes,amount=.85,max=.24){ for(const m of eyes) m.userData.gaze.set(THREE.MathUtils.clamp(-head.rotation.y*amount,-max,max),THREE.MathUtils.clamp(-head.rotation.x*amount,-max,max)); }
function dress(root,scalp){ const E=[]; root.traverse(o=>{ if(o.isMesh&&o.name==='Glasses') followCamera(o) }); root.traverse(o=>{ if(o.isMesh&&(o.name==='EyeL'||o.name==='EyeR')) E.push(o) }); const H=[]; root.traverse(o=>{ if(o.isPoints&&(o.name==='Hair'||o.name==='Beard')) H.push(o) }); H.forEach(o=>dressHair(o,scalp)); E.forEach(dressEye); return E; }

return {makeStudioEnv, frameMaterial, dressFrame, LENS, lensTintMaterial, lensAirMaterial, lensGlossMaterial, dressLenses, EYE, dressEye, HAIR, dressHair, lookAtVisitor, dress}
}

// Allen, real 3D bust. Source pictures are projected on the mesh; the key pictures blend with the angle between the camera and the head.
// createBust({THREE, GLTFLoader, renderer, base, manager}) -> {object, pose({headYaw, headPitch, bodyYaw, bodyPitch}), update(camera, time), look('real' | 'lens' | 'wire'), nodes}
// Angles in radians. + yaw = nose to the right of the screen, + pitch = he looks up.
import parts from './allen-materials.js'
export async function createBust({THREE, GLTFLoader, renderer, base = './', manager}) {
  const A = parts(THREE), J = await (await fetch(base + 'views.json')).json(), G = await new GLTFLoader(manager).loadAsync(base + 'allen.glb')
  const tl = new THREE.TextureLoader(manager), object = new THREE.Group(), N = {}; object.add(G.scene); G.scene.traverse(o => {if (o.name) N[o.name] = o})
  const {Head, Body, Skin, Cloth} = N, S = J.S, look = {value: 0}, rel = {value: new THREE.Matrix4()}
  const load = v => tl.loadAsync(base + v.file).then(t => {t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t})
  const m3 = a => new THREE.Matrix3().set(...a.flat()), v3 = a => new THREE.Vector3(...a)
  const crownProjection = `
    uniform mat3 lockR[2];
    uniform vec3 lockT[2];
    uniform vec2 lockTile[2], lockMix;
    uniform sampler2D tracking;
    uniform vec2 lockPair;
    float lockWeight(float w, float y) {
      float arc = smoothstep(.175,.215,y) * smoothstep(.012,.095,abs(tilt.y));
      return mix(w, w*w*w, arc);
    }
    vec3 scalpArc(vec3 p) {
      vec2 q = p.yz - vec2(.191,.014);
      vec2 arc = mat2(tilt.x, tilt.y, -tilt.y, tilt.x) * q;
      return p + vec3(0., arc - q) * smoothstep(.157,.175,p.y);
    }
    vec2 crownPx(vec3 eye) {
      vec2 px = (eye.xy / eye.z * K.xy + K.zw + .5) * (1600. / 3125.);
      return clamp(px - vec2(512.,192.), vec2(3.), vec2(573.));
    }
    vec4 lockCoords(vec3 p) {
      vec2 a = crownPx(lockR[0]*p + lockT[0]);
      vec2 b = crownPx(lockR[1]*p + lockT[1]);
      vec2 mid = .5*(a+b);
      vec2 st = clamp(mid, vec2(2.), vec2(574.,358.)) / vec2(576.,648.);
      st.y = (st.y + lockPair.x) / ${J.crown.length-1}.;
      vec3 matchData = textureLod(tracking,st,0.).rgb;
      float side = smoothstep(.046,.062,abs(p.x)) * (1.-smoothstep(.084,.105,p.z))
         * smoothstep(292.,326.,mid.y);
      if (side > 0.) {
st.y = ((clamp(mid.y,290.,574.)+72.)/648. + lockPair.x) / ${J.crown.length-1}.;
matchData = mix(matchData, textureLod(tracking,st,0.).rgb, side);
      }
      vec2 motion = (matchData.rg*255. - 128.) / vec2(3.,12.);
      vec2 residual = motion - (b-a);
      float confidence = matchData.b * (1. - smoothstep(7.,17.,length(residual)));
      confidence *= max(side,smoothstep(.165,.185,p.y) * (1. - smoothstep(300.,354.,mid.y)));
      residual *= confidence;
      return clamp(vec4(a - lockPair.y*residual, b + (1.-lockPair.y)*residual),3.,573.);
    }`
  const material = async (V, isHead) => {
    const n = V.length, T = await Promise.all(V.map(load)), u = {look, rel, wk: {value: new Float32Array(n)}, K: {value: new THREE.Vector4(...V[0].K)}, box: {value: V.map(v => new THREE.Vector4(...v.box))},
      Rh: {value: V.map(v => m3(v.R))}, th: {value: V.map(v => v3(v.t))}, Rb: {value: V.map(v => m3(v.Rb))}, tb: {value: V.map(v => v3(v.tb))}}
    T.forEach((t, i) => {u['t' + i] = {value: t}})
    const details = isHead ? J.crown : J.fabric
    u.lockPair = {value: new THREE.Vector2()}
    u.lockMix = {value: new THREE.Vector2(1,0)}
    u.lockR = {value: details.slice(0,2).map(v => m3(v.R))}
    u.lockT = {value: details.slice(0,2).map(v => v3(v.t))}
    u.lockTile = {value: details.slice(0,2).map(v => new THREE.Vector2(...v.tile))}
    if (isHead) {
      u.fringe = {value: await load({file: 'crown.webp'})}
      u.locks = {value: await load({file: 'locks.webp'})}
      const flow = await load({file: 'flow.webp'})
      flow.colorSpace = THREE.NoColorSpace
      u.flow = {value: flow}
      const tracking = await load({file:'tracking.webp'})
      tracking.colorSpace = THREE.NoColorSpace
      u.tracking = {value: tracking}
      const skinFlow = await load({file:'skinflow.webp'})
      skinFlow.colorSpace = THREE.NoColorSpace
      u.skinFlow = {value: skinFlow}
      u.skinPair = {value: new THREE.Vector2()}
      u.wb = {value: new Array(n).fill(0)}
      u.foldR = {value: [m3(V[0].Rb),m3(V[1].Rb)]}
      u.foldT = {value: [v3(V[0].tb),v3(V[1].tb)]}
      for (const name of ['temple','jaw','jawflow']) {
const tex = await load({file: name+'.webp'})
if (name==='jawflow') tex.colorSpace = THREE.NoColorSpace
u[name] = {value: tex}
      }
      u.lockYaw = {value: new THREE.Vector2()}
      u.eyeLocal = {value: new THREE.Vector3()}
      u.azimuth = {value: 0}
      u.tilt = {value: new THREE.Vector2(1,0)}
    } else {
      u.fabric = {value: await load({file:'fabric.webp'})}
      u.seams = {value: await load({file:'seams.webp'})}
      u.seams.value.colorSpace = THREE.NoColorSpace
      const profile = new THREE.DataTexture(new Uint8Array(details.flatMap(v=>v.hood)),288,details.length,THREE.RGFormat)
      profile.minFilter = profile.magFilter = THREE.LinearFilter
      profile.needsUpdate = true
      u.hood = {value: profile}
      u.shoulder = {value: await load({file:'shoulder.webp'})}
      const heights = new Uint8Array(details.flatMap(v=>v.shoulder.flatMap(h=>[h>>8,h&255])))
      const contour = new THREE.DataTexture(heights,1536,2*details.length,THREE.RGFormat)
      contour.minFilter = contour.magFilter = THREE.LinearFilter
      contour.needsUpdate = true
      u.contour = {value: contour}
      u.jaw = Skin.material.uniforms.jaw
      u.rimTile = {value: details.slice(0,2).map(v=>new THREE.Vector2())}
    }
    const s = [...Array(n).keys()], vis = i => `v${i >> 2}.${'xyzw'[i & 3]}`
    const shoulderProjection = `
      uniform sampler2D contour;
      vec3 stripCoord(vec2 px, float row) {
float line = abs(px.x-800.) + px.y;
vec2 st = vec2(clamp((line-1023.5)/1536.,.00033,.99967),
               (2.*row+step(800.,px.x)+.5)/${2*details.length}.);
float h = 768. + dot(textureLod(contour,st,0.).rg,vec2(256.,1.)*(255./16.));
return vec3(min(1.5*st.x,.9995),st.y,px.y-h);
      }
      float shoulderBand(vec2 px) {
return smoothstep(1030.,1080.,abs(px.x-800.)+px.y)
     * (1.-smoothstep(1660.,1770.,px.y));
      }`
    const m = new THREE.ShaderMaterial({uniforms: u, transparent: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 _vis0, _vis1, _fill; ${isHead ? 'attribute float _follow; uniform mat4 rel; uniform vec2 tilt; uniform float azimuth;' : ''} centroid varying vec3 vX, vC; centroid varying float vF; centroid varying vec4 v0, v1;
${isHead ? 'centroid varying float neckOffset, vSeam; centroid varying vec3 vB;' + A.HAIR.grow : shoulderProjection + `
  uniform mat3 lockR[2];
  uniform vec3 lockT[2];
  uniform vec4 K;
  uniform vec2 lockPair;
  vec2 clothProject(int i, vec3 p) {
    vec3 q = lockR[i]*p + lockT[i];
    return (q.xy/q.z*K.xy+K.zw+.5)*(1600./3125.);
  }`}
${isHead ? '' : 'varying float vSkin;'}
void main(){ ${isHead ? '' : 'vSkin = _fill.a;'} vX = position; v0 = _vis0; v1 = _vis1; vC = _fill.rgb; vec3 p = position; vF = ${isHead ? '_follow; p = mix((rel * vec4(p, 1.)).xyz, p, vF)' : '0.'};
  ${isHead ? `
  float cap = smoothstep(.167, .201, p.y) * (1. - smoothstep(.044, .090, p.z));
  float locks = (1. - smoothstep(-.055, -.012, p.x)) * smoothstep(.209,.243,p.y);
  vec3 lift = (.0045 + .005 * locks) * cap * normalize(p - vec3(0., .191, .008));
  float lobe = 1. - smoothstep(.117,.142,p.y);
  float ear = smoothstep(.073,.087,abs(p.x) + .008*lobe)
            * (1. - smoothstep(.009,.022,p.z - .019*lobe))
            * smoothstep(.080,.099,p.y) * (1. - smoothstep(.158,.176,p.y));
  float temple = smoothstep(.142,.157,p.y) * (1. - smoothstep(.166,.185,p.y))
               * smoothstep(.067,.078,abs(p.x)) * (1. - smoothstep(-.006,.011,p.z));
  lift += vec3(sign(p.x)*max(.0028*ear,.0022*temple), ear*mix(.0012,-.0024,lobe), 0.);
  float fringe = smoothstep(.048,.062,abs(p.x)) * smoothstep(.022,.043,p.z)
               * (1.-smoothstep(.078,.098,p.z)) * (1.-smoothstep(.091,.111,p.y));
  float nearSide = smoothstep(.025,.28,sign(p.x)*azimuth);
  float overlap = smoothstep(.012,.105,abs(tilt.y));
  lift.y -= .0016*ear*lobe*(1.-smoothstep(.101,.117,p.y))*(1.-overlap);
  fringe *= (1.-.36*nearSide)*(1.-overlap);
  lift.x += sign(p.x)*fringe*(.0024*smoothstep(.059,.075,p.y)
                            + .0032*smoothstep(.071,.087,p.y));
  lift.x+=sign(p.x)*.0036*smoothstep(.18,.40,-sign(p.x)*azimuth)
    *smoothstep(.043,.054,abs(p.x))*smoothstep(.048,.064,p.z)
    *(1.-smoothstep(.086,.102,p.z))*smoothstep(.048,.062,p.y)
    *(1.-smoothstep(.078,.091,p.y))*(1.-overlap);
  float cheek = smoothstep(.225,.335,-sign(p.x)*azimuth)
              * smoothstep(.045,.055,abs(p.x))*smoothstep(.048,.064,p.z)
              * (1.-smoothstep(.095,.107,p.z))*(1.-overlap)
              * smoothstep(.091,.104,p.y)*(1.-smoothstep(.121,.132,p.y));
  lift.x += sign(p.x)*.0025*cheek;
  p += lift; vX += lift;
  float neck = smoothstep(.051,.059,abs(vX.x))
             * smoothstep(-.022,-.003,vX.z)*(1.-smoothstep(.017,.033,vX.z))
             * smoothstep(.027,.044,vX.y)*(1.-smoothstep(.086,.096,vX.y));
  float exposedNeck = max(1.-smoothstep(.044,.058,vX.y),
                          smoothstep(.025,.19,sign(vX.x)*azimuth));
  neckOffset = sign(vX.x)*(.00125+.0024*smoothstep(.041,.060,vX.y))
             * neck*exposedNeck;
  p.x += neckOffset;
  vSeam = _fill.a*(1.-smoothstep(.030,.044,position.y)); vB = (inverse(rel)*vec4(p,1.)).xyz;
  float bar = smoothstep(.140,.150,p.y)*(1.-smoothstep(.159,.168,p.y))
            * smoothstep(.018,.033,p.z)*(1.-smoothstep(.070,.082,p.z));
  float dz = p.z-.050;
  float arc = .0732 - .244*dz - 1.9*dz*dz - .0039*step(0.,p.x);
  float excess = max(0.,abs(p.x)-arc);
  p.x -= sign(p.x)*bar*excess;
  vX.x -= sign(vX.x)*bar*excess;
  float brow = smoothstep(.155,.164,p.y)*(1.-smoothstep(.168,.182,p.y))
             * smoothstep(.058,.069,abs(p.x))*(1.-smoothstep(.062,.080,p.z))
             * smoothstep(.01,.10,-sign(p.x)*azimuth);
  float roll = smoothstep(.155,.162,p.y)*(1.-smoothstep(.174,.189,p.y))
             * smoothstep(.064,.073,abs(p.x))*(1.-smoothstep(.034,.056,p.z));
  roll *= step(0.,p.x)*(1.-smoothstep(.14,.30,azimuth));
  float margin = sign(p.x)*max(.0028*roll,.0034*brow);
  float hollow = smoothstep(.150,.157,p.y)*(1.-smoothstep(.160,.168,p.y))
               * smoothstep(.070,.079,abs(p.x))*(1.-smoothstep(.023,.045,p.z));
  margin += sign(p.x)*.0024*hollow*smoothstep(.025,.094,-sign(p.x)*azimuth);
  p.x += margin;
  vX.x += margin;
  p = hairGrow(p);
  ` : `
  vec2 a = clothProject(0,p), b = clothProject(1,p);
  vec2 mid = mix(a,b,lockPair.y);
  float dist = mix(stripCoord(a,lockPair.x).z,stripCoord(b,lockPair.x+1.).z,lockPair.y);
  float band = shoulderBand(mid);
  float margin = .0055*band*(1.-smoothstep(14.,64.,dist));
  p.xy += vec2(sign(mid.x-800.),1.)*margin;
  p.y += .0026*smoothstep(.043,.057,p.y)*(1.-band);
  vX = p;
  `}
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
      fragmentShader: `precision highp float; centroid varying vec3 vX, vC; centroid varying float vF; centroid varying vec4 v0, v1; uniform float look, wk[${n}]; uniform vec4 K, box[${n}]; uniform mat3 Rh[${n}], Rb[${n}]; uniform vec3 th[${n}], tb[${n}];
${s.map(i => `uniform sampler2D t${i};`).join('')}
${isHead ? 'uniform sampler2D fringe, locks, flow, temple, jaw, jawflow; uniform vec2 tilt, lockYaw; uniform float azimuth; uniform vec3 eyeLocal;' + crownProjection + `
uniform sampler2D skinFlow;
uniform vec2 skinPair;
uniform mat3 foldR[2];
uniform vec3 foldT[2];
centroid varying float neckOffset, vSeam;
centroid varying vec3 vB;
uniform float wb[${n}];
vec2 foldPx(int i, vec3 surface) {
  vec3 body = foldR[i]*surface+foldT[i];
  vec3 p = mix(body,lockR[i]*surface+lockT[i],vF);
  return (p.xy/p.z*K.xy+K.zw+.5)*(1600./3125.)-vec2(512.,640.);
}
vec2 jawPx(int i) {
  vec3 p = lockR[i]*vX + lockT[i];
  return (p.xy/p.z*K.xy+K.zw+.5)*(1600./3125.) - vec2(512.,640.);
}
vec4 beardColor(vec3 skin) {
  vec2 a = jawPx(0), b = jawPx(1), mid = .5*(a+b);
  float wing = (1.-smoothstep(.018,.023,abs(vX.x)))
             * smoothstep(.098,.108,vX.z) * smoothstep(.104,.111,vX.y);
  float tip = smoothstep(.122,.129,vX.z)*(1.-smoothstep(.133,.141,vX.y));
  float alar = wing * max(tip,(1.-smoothstep(.120,.125,vX.y))
                              * smoothstep(5.,19.,min(a.y,b.y)));
  float wall = smoothstep(.099,.108,vX.z)*smoothstep(.111,.118,vX.y)
             * (1.-smoothstep(.131,.140,vX.y))*(1.-smoothstep(.022,.028,abs(vX.x)))
             * (1.-smoothstep(.025,.12,abs(tilt.y)));
  alar = max(alar,wall);
  float depth = max(0.,.132-.42*abs(vX.x)-vX.z);
  float recess = smoothstep(.002,.007,depth)*smoothstep(.113,.117,vX.y)
               * smoothstep(.003,.006,abs(vX.x))*(1.-smoothstep(.014,.018,abs(vX.x)));
  float shift = min(13.,2900.*depth*max(0.,-tilt.y))*recess;
  vec2 st = clamp(mid,vec2(2.),vec2(574.,318.))/vec2(576.,320.);
  st.y = (st.y + lockPair.x)/${J.crown.length-1}.;
  vec3 data = textureLod(jawflow,st,0.).rgb;
  vec2 d = (data.rg*255.-128.)/vec2(3.,12.) - (b-a);
  float tufts = smoothstep(139.,169.,abs(mid.x-288.))*smoothstep(69.,90.,mid.y)
              * (1.-smoothstep(145.,163.,mid.y));
  d *= data.b * (1.-smoothstep(5.+6.*tufts,13.+6.*tufts,length(d))) * smoothstep(0.,9.,mid.y);
  if (wall>0. && mid.y<9.) {
    vec2 t = vec2(mid.x/576.,((mid.y+520.)/648.+lockPair.x)/${J.crown.length-1}.);
    vec3 f = textureLod(tracking,t,0.).rgb;
    vec2 r = (f.rg*255.-128.)/vec2(3.,12.)-(b-a);
    d += wall*r*f.b*(1.-smoothstep(3.,8.,length(r)))*(1.-smoothstep(0.,9.,mid.y));
  }
  vec3 col = vec3(0.);
  vec4 curls = vec4(0.);
  float fill = 0., backing = 0.;
  float total = 0.;
  float arcZ = vX.z + 11.*vX.x*vX.x;
  float under = smoothstep(.069,.085,arcZ)
              * (1.-smoothstep(.053,.066,abs(vX.x)))
              * (1.-smoothstep(.046,.072,vX.y))
              * smoothstep(.004,.070,-tilt.y);
  for (int i=0;i<2;++i) {
    vec2 pt = i==0 ? a-lockPair.y*d : b+(1.-lockPair.y)*d;
    vec2 uv = clamp(pt,vec2(3.),vec2(573.,317.))/vec2(576.,320.);
    uv = (uv + lockTile[i])/vec2(2.,${n}.);
    vec4 sampleJaw = texture2D(jaw,uv,-.35);
    if (tufts > 0.) {
      vec4 hi = textureLod(jaw,uv,0.), low = textureLod(jaw,uv,1.35);
      float gain = .52+1.95*lockMix.x*lockMix.y;
      hi.a = clamp(hi.a+gain*(hi.a-low.a),0.,1.);
      hi.rgb *= 1.+gain*clamp((hi.r-low.r)/(.004+low.r),-.44,.55)
                * (1.-smoothstep(.028,.085,low.r))*smoothstep(.6,1.,low.a);
      sampleJaw = mix(sampleJaw,hi,tufts);
    }
    if (alar > 0.) {
      vec4 nose = textureLod(jaw,uv,0.);
      if (shift > 0.) {
        vec2 shadowUV = uv + vec2(0.,shift/(320.*${n}.));
        nose.rgb = min(nose.rgb,textureLod(jaw,shadowUV,0.).rgb);
      }
      if (pt.y < 17.) {
        vec2 bridge = (pt+vec2(0.,448.)+576.*lockTile[i])/vec2(1152.,576.*${n}.);
        nose = mix(textureLod(fringe,bridge,0.),nose,smoothstep(5.,17.,pt.y));
      }
      float clear = smoothstep(.035,.12,nose.r)*smoothstep(.04,.17,nose.b/max(nose.r,.001));
      float seat = (1.-smoothstep(.008,.065,abs(tilt.y)))*smoothstep(-42.,-15.,pt.y);
      float shade = seat*(1.-smoothstep(.02,.15,nose.r));
      nose.rgb = mix(skin*(1.-.87*shade),nose.rgb,mix(clear,1.,smoothstep(9.,21.,pt.y)));
      sampleJaw = mix(sampleJaw,nose,alar);
    }
    if (under > 0.) {
      vec2 inner = uv - vec2(0.,16./(320.*${n}.));
      vec3 fibers = textureLod(jaw,inner,0.).rgb;
      float neck = smoothstep(.003,.014,textureLod(jaw,uv,1.65).r);
      sampleJaw.rgb = mix(sampleJaw.rgb,fibers,under*neck);
    }
    fill += lockMix[i]*sampleJaw.a*sampleJaw.a;
    if (tufts>0. || (mid.y>142. && mid.y<200. && abs(mid.x-288.)>130.)) {
      vec2 outUV = uv + vec2(sign(vX.x)*5./1152.,0.);
      backing += lockMix[i]*smoothstep(.42,.94,textureLod(jaw,outUV,2.).a);
    }
    curls += lockMix[i]*vec4(sampleJaw.rgb*sampleJaw.a,sampleJaw.a);
    float weight = lockMix[i]*smoothstep(.8,.99,sampleJaw.a)
                 * (1.-smoothstep(264.,284.,abs(pt.x-288.)))
                 * max(alar,smoothstep(27.,54.,pt.y))*(1.-smoothstep(285.,311.,pt.y));
    total += weight;
    col += weight*sampleJaw.rgb;
  }
  float face = smoothstep(.020,.040,vX.y)*(1.-smoothstep(.101,.116,vX.y))
             * smoothstep(.034,.064,vX.z);
  vec3 base = mix(skin,col/max(total,.00001),max(alar,max(face,under))*total);
  float margin = smoothstep(.048,.061,abs(vX.x)) * smoothstep(.034,.044,vX.z)
               * (1.-smoothstep(.082,.100,vX.z)) * smoothstep(36.,62.,mid.y)
               * (1.-smoothstep(163.,181.,mid.y));
  float farJaw = smoothstep(.015,.125,-sign(vX.x)*azimuth)
               * smoothstep(.040,.052,abs(vX.x))*smoothstep(.036,.049,vX.z)
               * (1.-smoothstep(.091,.105,vX.z))
               * smoothstep(105.,141.,mid.y)*(1.-smoothstep(191.,207.,mid.y));
  margin = max(margin,farJaw)*(1.-smoothstep(.012,.105,abs(tilt.y)));
  float cover = mix(curls.a,smoothstep(.055,.86,curls.a),.55);
  float variance = max(0.,fill-curls.a*curls.a);
  float dense = smoothstep(.13,.52,backing)*smoothstep(136.,156.,mid.y)
              * (1.-smoothstep(181.,194.,mid.y))*smoothstep(140.,160.,abs(mid.x-288.));
  float clarity = curls.a+1.55*variance*smoothstep(.32,.8,curls.a);
  clarity += dense*min(1.-curls.a,4.*variance+.35*lockMix.x*lockMix.y);
  cover = mix(cover,min(1.,clarity),farJaw);
  return vec4(mix(base,curls.rgb/max(.001,curls.a),margin),mix(1.,cover,margin));
}
float glint(vec2 pt) {
  vec2 t = (texture2D(flow, pt / vec2(2250.,448. * ${n}.)).rg * 255. - 128.) / 126.;
  float coherence = min(length(t), 1.);
  t /= max(.001, coherence);
  vec2 h = normalize(vec3(.48, -.16 - tilt.y, 1.)).xy;
  float th2 = .5 * (dot(h,h) + dot(t, vec2(h.x*h.x-h.y*h.y, 2.*h.x*h.y)));
  return coherence * pow(clamp(1. - th2, 0., 1.), 4.);
}
vec3 strandColor(vec2 pt) {
  vec2 scale = 1. / vec2(2250.,448. * ${n}.);
  vec2 dx = dFdx(pt), dy = dFdy(pt);
  float level = max(0., log2(.5 * max(length(dx), length(dy))));
  vec2 a = .22 * (dx + dy), b = .22 * (dx - dy);
  vec3 rgb = (sqrt(textureLod(locks, (pt+a)*scale, level).rgb)
            + sqrt(textureLod(locks, (pt-a)*scale, level).rgb)
            + sqrt(textureLod(locks, (pt+b)*scale, level).rgb)
            + sqrt(textureLod(locks, (pt-b)*scale, level).rgb)) * .25;
  return rgb * rgb;
}` : `
${shoulderProjection}
uniform sampler2D fabric, seams, hood, jaw, shoulder;
uniform vec2 rimTile[2];
uniform mat3 lockR[2];
uniform vec3 lockT[2];
uniform vec2 lockTile[2], lockMix, lockPair;
vec2 clothPx(int i) {
  vec3 p = lockR[i]*vX + lockT[i];
  return (p.xy/p.z*K.xy+K.zw+.5)*(1600./3125.) - vec2(64.,816.);
}
float hoodDistance(vec2 pt, float row) {
  vec2 pixel = pt+vec2(64.,816.);
  float x = 800.-abs(pixel.x-800.);
  vec2 heights = texture2D(hood,vec2(clamp((x-424.)/288.,0.,1.),
                         (row+.5)/${details.length}.)).rg;
  float y = 768.+127.5*mix(heights.r,heights.g,step(800.,pixel.x));
  return pixel.y-y;
}
vec4 weave(vec3 base) {
  const vec2 size = vec2(1472.,448.);
  vec2 a = clothPx(0), b = clothPx(1);
  vec2 uv = clamp(.5*(a+b),vec2(3.),size-3.)/size;
  uv.y = (uv.y+lockPair.x)/${details.length-1}.;
  vec3 track = textureLod(seams,uv,0.).rgb;
  vec2 d = (track.rg*255.-128.)/vec2(3.,10.) - (b-a);
  d *= track.b*(1.-smoothstep(4.,12.,length(d)));
  vec3 col = vec3(0.);
  float sum = 0.;
  for(int i=0;i<2;i++) {
    vec2 pt = i==0 ? a-lockPair.y*d : b+(1.-lockPair.y)*d;
    vec2 margin = min(pt,size-pt);
    vec2 st = (clamp(pt,vec2(3.),size-3.)/size+lockTile[i])/vec2(2.,${Math.ceil(details.length/2)}.);
    vec4 sampleCloth = texture2D(fabric,st,-.35);
    float w = lockMix[i]*smoothstep(.1,.96,sampleCloth.a)
            * smoothstep(3.,18.,margin.y)*smoothstep(4.,32.,margin.x);
    col += w*sampleCloth.rgb;
    sum += w;
  }
  float d0 = hoodDistance(a,lockPair.x);
  float d1 = hoodDistance(b,lockPair.x+1.);
  float dist = mix(d0,d1,lockPair.y);
  float behind = 1.-smoothstep(176.,229.,abs(mix(a.x,b.x,lockPair.y)-736.));
  dist -= .45*behind;
  float width = max(1.65+1.8*behind,.62*fwidth(dist));
  float coverage = mix(1.,smoothstep(-width,width,dist),smoothstep(.040,.052,vX.y));
  vec3 cloth = base*(1.-sum)+col;
  float inner = (1.-smoothstep(.065,.081,abs(vX.x)))
              * (1.-smoothstep(-.008,.018,vX.z))
              * smoothstep(.022,.033,vX.y);
  if (inner>0.) {
    vec3 lining = vec3(0.);
    float total = 0.;
    for (int i=0; i<2; ++i) {
      vec2 p = (i==0 ? a : b)+vec2(-448.,176.);
      vec2 tile = clamp(p,vec2(2.),vec2(574.,318.))/vec2(576.,320.);
      vec4 fold = textureLod(jaw,(tile+rimTile[i])/vec2(2.,${J.head.length}.),0.);
      float valid = lockMix[i]*smoothstep(.18,.85,fold.a);
      float shade = smoothstep(.034,.040,vX.y);
      vec3 tint = mix(fold.rgb,min(fold.rgb,vec3(.005,.004,.004)),shade);
      lining += valid*sqrt(tint);
      total += valid;
    }
    lining /= max(.001,total);
    cloth = mix(cloth,lining*lining,inner*smoothstep(.0,.60,total));
  }
  vec2 pa = a+vec2(64.,816.), pb = b+vec2(64.,816.);
  vec2 mid = mix(pa,pb,lockPair.y);
  float band = shoulderBand(mid);
  float foldBand = (1.-smoothstep(238.,261.,abs(mid.x-800.)))
                 * (1.-smoothstep(10.,19.,abs(dist)))*smoothstep(.040,.052,vX.y);
  if (foldBand>0.) {
    vec2 size = vec2(576.,320.);
    vec2 grid = vec2(2.,${J.head.length}.);
    float h = mix(d0,d1,lockPair.y);
    vec4 seam = vec4(0.);
    float weight = 0.;
    for (int i=0;i<2;i++) {
      vec2 pt = (i==0 ? pa : pb)-vec2(512.,640.);
      pt.y -= i==0 ? d0 : d1;
      vec2 uv = (clamp(pt,vec2(2.),size-2.)/size+rimTile[i])/grid;
      vec2 dy = vec2(0.,1./(size.y*grid.y));
      vec2 inward = vec2(sign(800.-mid.x)*2./(size.x*grid.x),0.);
      float above = textureLod(jaw,uv-10.*dy+inward,2.).a;
      vec3 lining = textureLod(jaw,uv+4.*dy,1.5).rgb;
      vec3 tint = textureLod(jaw,uv+max(1.5,h)*dy,.55).rgb;
      float alpha = textureLod(jaw,uv+h*dy,.8).a;
      alpha = clamp(alpha,smoothstep(-3.,9.,h),smoothstep(-8.,2.,h));
      float w = (i==0 ? 1.-lockPair.y : lockPair.y)
              * (1.-smoothstep(.05,.46,above))*(1.-smoothstep(.03,.08,lining.r));
      seam += w*vec4(tint*alpha,alpha);
      weight += w;
    }
    float valid = foldBand*smoothstep(.02,.52,weight);
    float soft = smoothstep(-5.,6.5,h);
    coverage = mix(coverage,soft,foldBand*behind);
    coverage = mix(coverage,seam.a/max(.001,weight),valid);
    cloth = mix(cloth,seam.rgb/max(.001,seam.a),valid*smoothstep(.04,.42,seam.a));
  }
  if (band>0.) {
    vec3 sa = stripCoord(pa,lockPair.x), sb = stripCoord(pb,lockPair.x+1.);
    float offset = mix(sa.z,sb.z,lockPair.y);
    if (offset<14.) {
      float dy = (clamp(offset,-9.,14.)-2.5)/(48.*${details.length}.);
      vec4 left = textureLod(shoulder,sa.xy+vec2(0.,dy),0.);
      vec4 right = textureLod(shoulder,sb.xy+vec2(0.,dy),0.);
      vec4 rim = mix(left,right,lockPair.y);
      float sleeve = smoothstep(1230.,1260.,mid.y);
      rim.a = mix(rim.a,smoothstep(-5.5,5.5,offset),sleeve);
      coverage = mix(coverage,rim.a,band);
      cloth = mix(cloth,rim.rgb,band*(1.-smoothstep(6.,14.,offset))
                *(1.-sleeve));
    }
  }
  return vec4(cloth,coverage);
}`}
${isHead ? '' : `varying float vSkin;
vec3 jet(vec3 a) {
  float hi = max(a.r,max(a.g,a.b)), lo = min(a.r,min(a.g,a.b)), y = dot(a,vec3(.30,.52,.18));
  float skin = vSkin*smoothstep(1.25,1.75,a.r/max(a.g,1e-4))*smoothstep(.0025,.010,a.r);
  float metal = smoothstep(.07,.16,lo)*(1.-smoothstep(1.35,1.9,hi/max(lo,1e-4)));
  vec3 black = vec3(.985,.99,1.02)*(.80*y/(1.+13.*y));
  return mix(black,a,max(skin,metal));
}`}
vec2 at(int i){ vec3 y = mix(Rb[i] * vX + tb[i], Rh[i] * vX + th[i], vF); return ((y.xy / y.z * K.xy + K.zw) + .5 - box[i].xy) / box[i].zw; }
void main(){ vec4 c = vec4(0.); float s = 0., w, energy = 0.; vec2 uv;
  const vec3 Y = vec3(.2126,.7152,.0722);
  float base = 0.;
  ${isHead ? `
  float faceBand = smoothstep(.089,.110,vX.y)
                 * (1.-smoothstep(.158,.175,vX.y))
                 * smoothstep(.048,.083,vX.z);
  float orbital = smoothstep(.110,.129,vX.y)
                * smoothstep(.008,.023,abs(vX.x));
  vec3 ref = Rh[3]*vX+th[3];
  vec2 st = (ref.xy/ref.z*K.xy+K.zw+.5-vec2(1082.,800.))/vec2(960.,600.);
  float fade = 1.-smoothstep(.43,.49,max(abs(st.x-.5),abs(st.y-.5)));
  st.y = (clamp(st.y,.01,.99)+skinPair.x)*60./float(textureSize(skinFlow,0).y);
  vec2 drift = (textureLod(skinFlow,st,0.).rg*255.-128.)*.1*faceBand*fade;
  ` : ''}
  ${s.map(i => `uv = at(${i});
  w = (wk[${i}] + 1e-4) * (${vis(i)} + 1e-5);
  ${isHead ? `{
      float keyDelta = ${i}.-skinPair.x;
      if (keyDelta==0. || keyDelta==1.)
        uv += drift*(keyDelta-skinPair.y)*smoothstep(.01,.09,wk[${i}])/box[${i}].zw;
    vec4 texel = texture2D(t${i},uv,-.31*faceBand);
    ${i===4 ? `// The deglared plate retains the edge of the softbox above
    vec2 glint = (uv*box[4].zw+box[4].xy)*(1600./3125.)-vec2(798.,549.);
    glint.y += .44*glint.x;
    float glare = 1.-smoothstep(.72,1.,length(glint/vec2(32.,17.)));
    if (glare>0.) {
      vec3 clean = textureLod(t3,at(3),.96).rgb;
      texel.rgb = mix(texel.rgb,clean,glare);
      base += w*glare*dot(Y,clean-textureLod(t4,uv,2.2).rgb);
    }` : ''}
    vec2 patchUV = (uv*box[${i}].zw + box[${i}].xy - vec2(1088.,960.))/vec2(384.,192.);
    if (all(lessThan(abs(patchUV-.5),vec2(.49)))) {
      patchUV.y = (patchUV.y+${i}.)/${n}.;
      vec4 patchColor = textureLod(temple,patchUV,0.);
      texel.rgb = mix(texel.rgb,patchColor.rgb,patchColor.a);
    }
    c += w * texel;
  }` : `c += w * texture2D(t${i}, uv, -.24);`}
  base += w * dot(Y, texture2D(t${i}, uv, ${isHead ? 'mix(1.65,1.03,faceBand)' : '1.4'}).rgb);
  energy += w*w; s += w;`).join('\n          ')}
  float blend = clamp(2. * (1. - energy / max(s*s, 1e-14)), 0., 1.);
  float luma = dot(c.rgb,Y);
  float detail = (luma - base) / max(.5 * (luma + base) + .0007*s, 1e-9);
  ${isHead ? `
  float crown = smoothstep(.164,.204,vX.y);
  float beard = 1. - smoothstep(.09,.115,vX.y);
  float strength = (.24 + .30 * blend) * crown + (.14 + .21 * blend) * beard;
  float soft = 1.-smoothstep(.24,.64,abs(detail));
  float glancing = smoothstep(.033,.055,vX.x);
  strength += faceBand * soft * (.15 + .40*blend + .69*orbital + .16*glancing);
  float cheekBand = faceBand * smoothstep(.106,.119,vX.y)
                  * (1.-smoothstep(.146,.155,vX.y)) * smoothstep(.058,.083,vX.z);
  vec2 footprint = fwidth(ref.xy/ref.z)*K.xy*(1600./3125.);
  cheekBand *= 1.-smoothstep(1.55,2.85,max(footprint.x,footprint.y));
  float relief = 0.;
  if (cheekBand > 0.) {
    vec2 a = crownPx(lockR[0]*vX+lockT[0]), b = crownPx(lockR[1]*vX+lockT[1]);
    vec2 mid = .5*(a+b);
    vec2 tc = vec2(mid.x/576.,((mid.y+72.)/648.+lockPair.x)/${J.crown.length-1}.);
    vec3 track = textureLod(tracking,tc,0.).rgb;
    vec2 d = (track.rg*255.-128.)/vec2(3.,12.)-(b-a);
    d *= track.b*(1.-smoothstep(1.5,4.,length(d)));
    float support = 0.;
    for (int i=0;i<2;++i) {
      vec2 pos = (i==0 ? a:b)+(float(i)-lockPair.y)*d;
      vec2 st = (pos+576.*lockTile[i])/vec2(1152.,576.*${n}.);
      vec3 hi = textureLod(fringe,st,0.).rgb;
      vec3 lo = textureLod(fringe,st,1.25).rgb;
      vec3 wide = textureLod(fringe,st,2.75).rgb;
      float fine = dot(hi-lo,Y)/(.5*dot(hi+lo,Y)+.004);
      float edge = abs(lo.r-wide.r)/(.5*(lo.r+wide.r)+.01);
      float valid = smoothstep(.044,.13,min(hi.r,wide.r))
                   *(1.-smoothstep(.13,.34,edge))*(1.-smoothstep(.22,.46,abs(fine)));
      float weight = lockMix[i]*valid*cheekBand*soft;
      support += weight;
      relief += weight*fine;
    }
    relief = .90*relief - support*(.49+.62*orbital)*detail;
  }
  float shadow = (1. - smoothstep(.006, .036, base / max(s,1e-7))) *
                 (crown * (.065 + .070 * blend) + beard * (.025 + .025 * blend));
  ` : 'float strength = .32 + .14 * blend; float shadow = 0.;'}
  c.rgb *= 1. - shadow + strength * clamp(detail, -.75, .58) ${isHead ? '+ relief' : ''};
  vec4 m = max(v0, v1); s = max(s, 1e-7); c /= s; vec3 f = mix(vC / 12.92, pow((vC + .055) / 1.055, vec3(2.4)), step(.04045, vC)); c.rgb = mix(f, c.rgb, smoothstep(0., .1, max(max(m.x, m.y), max(m.z, m.w)))); c.a = 1.;
  ${isHead ? `
  if ((vX.y < .116 && vX.y > .020 && vX.z > .034) ||
      (vX.y < .141 && vX.y >= .116 && abs(vX.x)<.028 && vX.z>.098)) c = beardColor(c.rgb);
  float contour = max(1.-smoothstep(.053,.065,vX.y),
                      smoothstep(.015,.064,sign(vX.x)*azimuth));
  float contact = smoothstep(.047,.055,abs(vX.x))*(1.-smoothstep(.023,.035,vX.z))
                * smoothstep(.003,.013,vX.y)*(1.-smoothstep(.089,.099,vX.y))
                * mix(1.,contour,smoothstep(.033,.041,vX.y));
  if (contact > 0.) {
    vec3 shadowRGB = vec3(0.);
    float coverage = 0.;
    vec3 surface = vX+vec3(neckOffset,0.,0.);
    surface.y = mix(surface.y,vB.y,smoothstep(.050,.058,vX.y)*(1.-smoothstep(.072,.088,vX.y)));
    vec2 a = foldPx(0,surface), b = foldPx(1,surface);
    float turn = lockYaw.y-lockYaw.x;
    float travel = turn*(vX.x<0. ? .35 : .18);
    float band = smoothstep(.022,.032,vX.y)*(1.-smoothstep(.087,.096,vX.y))
               * (1.-smoothstep(.012,.027,vX.z));
    float bend = (1.-step(0.,vX.x))*(1.-smoothstep(.049,.062,vX.y));
    vec2 drift = vec2(travel-(b.x-a.x),bend*(1.2*turn-(b.y-a.y)))*band;
    for (int i=0;i<2;++i) {
      vec2 px = i==0 ? a : b;
      px += (float(i)-lockPair.y)*drift;
      vec2 tile = clamp(px,vec2(2.),vec2(574.,318.))/vec2(576.,320.);
      vec4 fold = textureLod(jaw,(tile+lockTile[i])/vec2(2.,${n}.),0.);
      float valid = lockMix[i]*fold.a*(1.-smoothstep(303.,318.,px.y));
      shadowRGB += valid*sqrt(fold.rgb);
      coverage += valid;
    }
    shadowRGB /= max(.001,coverage);
    float outline = smoothstep(.056,.065,vX.y);
    c.rgb = mix(c.rgb,shadowRGB*shadowRGB,contact*mix(coverage,1.,outline));
    c.a = mix(c.a,coverage,contact*outline);
  }
  float ear = smoothstep(.063,.074,abs(vX.x)) * (1. - smoothstep(.034,.055,vX.z))
            * smoothstep(.077,.093,vX.y) * (1. - smoothstep(.166,.184,vX.y));
  float sideSkin = smoothstep(.048,.064,abs(vX.x)) * (1.-smoothstep(.081,.103,vX.z))
                 * smoothstep(.090,.111,vX.y) * (1.-smoothstep(.191,.208,vX.y));
  if (vX.y > .157 || ear > 0. || sideSkin > 0.) {
    vec4 edge = vec4(0.); float sum = 0.;
    vec2 browUV = (ref.xy/ref.z*K.xy+K.zw+.5-vec2(1082.,740.))/vec2(960.,300.);
    float forehead = smoothstep(.168,.18,vX.y)*(1.-smoothstep(.205,.218,vX.y))
                   * smoothstep(.068,.092,vX.z)
                   * (1.-smoothstep(.40,.48,max(abs(browUV.x-.5),abs(browUV.y-.5))));
    vec2 span = fwidth(ref.xy/ref.z)*K.xy*(1600./3125.);
    forehead *= 1.-smoothstep(1.55,2.9,max(span.x,span.y));
    if (forehead>0.) {
      browUV.y = (60.*${n-1}.+30.*(lockPair.x+browUV.y))/float(textureSize(skinFlow,0).y);
      vec2 offset = (textureLod(skinFlow,browUV,0.).rg*255.-128.)*(.1*1600./3125.);
      vec3 clear = vec3(0.);
      for (int i=0;i<2;++i) {
        vec2 pos = crownPx(lockR[i]*vX+lockT[i])+(float(i)-lockPair.y)*offset;
        vec2 coord = (pos+576.*lockTile[i])/vec2(1152.,576.*${n}.);
        vec3 hi = textureLod(fringe,coord,0.).rgb;
        vec3 low = textureLod(fringe,coord,1.).rgb;
        float l = dot(hi,Y), avg = dot(low,Y);
        float contrast = (l-avg)/(.5*(l+avg)+.005);
        float mask = smoothstep(.04,.15,avg)*(1.-smoothstep(.2,.48,abs(contrast)));
        clear += lockMix[i]*hi*(1.+mask*contrast*(.46+.22*blend));
      }
      c.rgb = mix(c.rgb,clear,.84*forehead);
    }
    vec3 tip = scalpArc(vX);
    float cap = smoothstep(.226,.252,vX.y);
    vec3 curl = mix(vX, tip, 1. - smoothstep(.053,.102,vX.z));
    vec3 fibers = vec3(0.);
    vec3 specular = vec3(0.);
    vec4 sampleEdge; vec3 earColor = vec3(0.); float valid = 0.;
    float aboveHinge = smoothstep(.151,.157,vX.y)*(1.-smoothstep(.177,.190,vX.y))
                     * smoothstep(.055,.068,abs(vX.x))*(1.-smoothstep(.068,.083,vX.z))
                     * smoothstep(.01,.10,-sign(vX.x)*azimuth);
    vec4 templeEdge = vec4(0.);
    vec4 tips = lockCoords(tip), curls = lockCoords(curl);
    vec4 sides = mix(tips,lockCoords(vX),smoothstep(.025,.055,vX.z));
    for (int i=0; i<2; ++i) {
      float lockW = lockWeight(lockMix[i],vX.y);
      uv = i==0 ? tips.xy : tips.zw;
      sampleEdge = texture2D(fringe, (uv + 576.*lockTile[i]) / vec2(1152.,576.*${n}.));
      edge += lockW * sampleEdge;
      sum += lockW;
      if (sideSkin > 0. || ear > 0.) {
        uv = i==0 ? sides.xy : sides.zw;
        vec2 sideUV = (uv+576.*lockTile[i])/vec2(1152.,576.*${n}.);
        sampleEdge = textureLod(fringe,sideUV,0.);
        float cheek = smoothstep(.026,.053,vX.z) * smoothstep(.088,.109,vX.y)
                    * (1.-smoothstep(.177,.200,vX.y));
        if (cheek > 0.) {
          vec4 low = textureLod(fringe,sideUV,1.15);
          float light = dot(sampleEdge.rgb,Y), avg = dot(low.rgb,Y);
          float fine = (light-avg)/(.5*(light+avg)+.002);
          float protect = smoothstep(.96,1.,min(low.a,sampleEdge.a))
                        * smoothstep(.014,.080,avg)*(1.-smoothstep(.29,.72,abs(fine)));
          sampleEdge.rgb *= 1.+cheek*protect*fine*(.36+.25*blend);
        }
        float nearSide = sign(vX.x)*lockYaw[i];
        if (aboveHinge > 0.) {
          vec2 raw = crownPx(lockR[i]*vX + lockT[i]);
          float bar = smoothstep(317.,338.,raw.y);
          float yaw = mix(lockYaw.x,lockYaw.y,lockPair.y);
          float depth = .024+.014*smoothstep(.08,.34,abs(azimuth));
          float shift = radians(lockYaw[i]-yaw)*2650.*(vX.z-depth);
          float cut = clamp(357.+1.85*nearSide,334.,352.);
          vec2 clearUV = vec2(mix(uv.x,raw.x+shift,bar),min(raw.y,cut));
          float keySide = step(vX.x,0.);
          clearUV.x -= keySide*bar*1.2;
          float contact = smoothstep(cut-1.,cut+16.,raw.y);
          float flare = smoothstep(cut+5.,cut+25.,raw.y);
          vec2 tile = clearUV+576.*lockTile[i], size = vec2(1152.,576.*${n}.);
          vec4 clearSkin = textureLod(fringe,tile/size,0.);
          float swing = smoothstep(.145,.22,abs(azimuth));
          float wrap = mix(5.6*flare-.8*contact,9.4*flare,keySide);
          tile.x -= sign(vX.x)*mix(wrap,mix(4.,6.,keySide)*smoothstep(cut-4.,cut+16.,raw.y),swing);
          vec4 softEdge = textureLod(fringe,tile/size,contact*(1.9-1.24*swing));
          clearSkin.rgb = mix(softEdge.rgb,clearSkin.rgb,smoothstep(.08,.50,clearSkin.a));
          clearSkin.rgb *= 1.-contact*mix(.62,.29,keySide)*(1.-smoothstep(.64,1.,softEdge.a));
          clearSkin.a = softEdge.a;
          templeEdge += lockW * vec4(clearSkin.rgb*clearSkin.a,clearSkin.a);
          float clean = aboveHinge*(1.-smoothstep(341.,353.,uv.y));
          earColor += clean*lockW*clearSkin.a*clearSkin.rgb;
          valid += clean*lockW*clearSkin.a;
        }
        float lower = mix(473.,402.,smoothstep(-5.,9.,nearSide));
        float upper = mix(312.,340.,smoothstep(-5.,9.,nearSide));
        float safe = max(smoothstep(lower,lower+13.,uv.y),1.-smoothstep(upper-11.,upper,uv.y));
        float outer = smoothstep(213.,225.,abs(uv.x-288.))*smoothstep(-9.,-4.,nearSide);
        w = max(safe,outer) * lockW * sampleEdge.a;
        earColor += w * sampleEdge.rgb; valid += w;
      }
      if (vX.y <= .185) continue;
      vec2 pt = (i==0 ? curls.xy : curls.zw) * (3125. / 1600.);
      float fade = 1. - smoothstep(412.,442.,pt.y);
      pt.y = min(pt.y, 444.);
      pt += vec2(1125.,448.) * lockTile[i];
      vec3 strand = strandColor(pt);
      fibers += lockW * strand;
      vec3 local = textureLod(locks, pt / vec2(2250.,448. * ${n}.), 4.).rgb;
      float unlit = 1. - smoothstep(.003,.010, dot(local,Y));
      float shine = dot(strand,Y);
      float filament = smoothstep(.0009,.005,shine) * (1. - smoothstep(.032,.085,strand.r));
      vec3 reflection = mix(strand, vec3(shine), .28) / (1. + 13. * shine);
      specular += lockW * fade * unlit * filament * glint(pt) * reflection;
    }
    edge /= max(sum, 1e-6);
    float fadeEdge = smoothstep(.155,.161,vX.y)*(1.-smoothstep(.177,.189,vX.y))
                   * smoothstep(.063,.072,abs(vX.x))*(1.-smoothstep(.045,.064,vX.z));
    fadeEdge *= step(0.,vX.x)*(1.-smoothstep(.14,.30,azimuth));
    edge.a = mix(edge.a,smoothstep(.045,.955,edge.a),ear*(1.-fadeEdge));
    edge.a *= mix(1., smoothstep(.045,.16,edge.a), smoothstep(.175,.205,vX.y));
    float rim = smoothstep(.157,.173,vX.y);
    float roots = smoothstep(.165,.176,vX.y) * (1. - smoothstep(.022,.050,vX.z));
    float exposed = smoothstep(.0,.085,tilt.y) * smoothstep(.202,.235,vX.y)
                  * (1. - smoothstep(.075,.095,vX.z + .26*abs(vX.x)));
    c.rgb = mix(c.rgb, edge.rgb, max(roots, exposed));
    fibers /= max(sum, 1e-6);
    vec3 axis = normalize(vX - vec3(0.,.186,.012));
    vec3 halfVector = normalize(vec3(-.34,.49,1.));
    vec2 raised = mat2(tilt.x, tilt.y, -tilt.y, tilt.x) * axis.yz;
    float catchLight = max(0., dot(halfVector.yz, raised - axis.yz));
    float sheen = smoothstep(.003,.018,dot(fibers,Y)) *
                  (1. - smoothstep(.060,.14,dot(fibers,Y)));
    fibers *= 1. + sheen * min(.72, 6. * catchLight) *
              smoothstep(.24,.27,vX.y) * smoothstep(-.10,.55,dot(halfVector,axis));
    c.rgb = mix(c.rgb, fibers, cap);
    float reveal = smoothstep(.08,.40,length(vec2(2.8 * min(tilt.y,0.),min(azimuth,0.))));
    c.rgb += 3.15 * reveal * smoothstep(.185,.211,vX.y) * specular / max(sum,1e-6);
    float covering = max(ear * smoothstep(0.,.3,valid),sideSkin * smoothstep(0.,.96,valid));
    c.rgb = mix(c.rgb, earColor / max(valid, 1e-6), covering);
    float coverage = ear * smoothstep(.087,.096,vX.y + .35*(abs(vX.x)-.075));
    c.a = mix(c.a, edge.a, max(fadeEdge,max(coverage,rim)));
    c.rgb = mix(c.rgb,edge.rgb,fadeEdge*(1.-smoothstep(.68,1.,edge.a)));
    float templeFade = 1.-smoothstep(.78,1.,templeEdge.a)*smoothstep(.013,.108,templeEdge.r);
    c.rgb = mix(c.rgb,templeEdge.rgb/max(.025,templeEdge.a),aboveHinge*templeFade);
    c.a = mix(c.a,templeEdge.a/max(sum,1e-6),aboveHinge);
    float away = -sign(vX.x)*azimuth;
    if (abs(vX.x)>.050 && vX.y>.14 && vX.y<.16 && away<.085) {
      float z=1000.*vX.z;
      float lit=step(vX.x,0.);
      float lip=mix(152.35,153.15,lit)-2.55*smoothstep(43.,61.,z);
      float gap=lip-1000.*vX.y;
      float seat=smoothstep(23.,28.5,z)*(1.-smoothstep(32.,45.,z));
      seat*=1.-lit*smoothstep(-.13,.015,away);
      float hook=smoothstep(-2.55,-.45,gap)*(1.-smoothstep(.35,mix(2.9,1.55,lit),gap));
      float bar=smoothstep(49.,61.,z)*(1.-smoothstep(76.,84.,z));
      float shade=smoothstep(-1.35,.12,gap)*(1.-smoothstep(.85,3.25,gap));
      float exposure=1.-smoothstep(-.015,.085,away);
      float falloff=smoothstep(.050,.060,abs(vX.x));
      c.rgb*=1.-exposure*falloff*(.91*hook*seat+mix(.83,.55,lit)*shade*bar);
    }
    float upperFold = smoothstep(.145,.154,vX.y);
    float shell = smoothstep(.074,.081,abs(vX.x))*(1.-smoothstep(.021,.037,vX.z));
    float farEar = mix(smoothstep(.067,.156,away),smoothstep(.032,.081,away),upperFold)
                 * shell * smoothstep(.111,.126,vX.y)*(1.-smoothstep(.157,.166,vX.y));
    if (farEar > 0.) {
      vec2 helix = crownPx(Rh[3]*vX + th[3]);
      float seat = vX.x+(eyeLocal.x-vX.x)*(.115-vX.z)/(eyeLocal.z-vX.z);
      float roll = smoothstep(.061,.066,-seat)*smoothstep(.13,.20,away);
      helix.x -= (4.5+4.*roll)*step(vX.x,0.)*(1.-smoothstep(.20,.28,away));
      vec4 fold = textureLod(fringe,(helix+vec2(0.,1728.))/vec2(1152.,576.*${n}.),0.);
      float clean = smoothstep(207.,217.,abs(helix.x-288.));
      float overlap = aboveHinge*(1.-smoothstep(.145,.225,away));
      float backing = overlap*templeEdge.a/max(sum,1e-6);
      c.rgb = mix(c.rgb,fold.rgb,farEar*clean*smoothstep(.04,.55,fold.a));
      c.a = mix(c.a,fold.a+(1.-fold.a)*backing,farEar);
    }
    float lobe = shell*smoothstep(.13,.18,azimuth)*(1.-smoothstep(.19,.228,azimuth))
               * smoothstep(.090,.099,vX.y)*(1.-smoothstep(.119,.128,vX.y))*step(vX.x,0.);
    if(lobe>0.){
      vec2 p = crownPx(Rh[4]*vX+th[4]);
      vec2 size = vec2(1152.,576.*${n}.);
      p.y += 2304.;
      vec4 e = textureLod(fringe,p/size,0.);
      p.x += max(0.,azimuth-.135)*2650.*max(.0,.051-vX.z);
      e.rgb = textureLod(fringe,p/size,0.).rgb;
      c.rgb = mix(c.rgb,e.rgb,lobe*smoothstep(.02,.32,e.a));
      c.a = mix(c.a,e.a,lobe);
    }
    float crossover = mix(smoothstep(.192,.266,away),
                          smoothstep(.116,.225,away),step(0.,vX.x));
    float cheekEdge = crossover
                    * smoothstep(.042,.052,abs(vX.x))
                    * (1.-smoothstep(.096,.110,vX.z))
                    * smoothstep(.088,.099,vX.y)*(1.-smoothstep(.125,.135,vX.y))
                    * (1.-smoothstep(.012,.105,abs(tilt.y)));
    if (cheekEdge>0.) {
      vec4 skin = vec4(0.);
      float interior = 0.;
      for(int i=0;i<2;i++){
        vec2 pt = i==0 ? sides.xy : sides.zw;
        float dy = max(0.,mix(456.,475.,smoothstep(.21,.30,away))-pt.y);
        pt += vec2(-sign(vX.x)*.078,1.)*dy;
        vec2 st = (pt+576.*lockTile[i])/vec2(1152.,576.*${n}.);
        vec4 s = textureLod(fringe,st,0.);
        skin += lockMix[i]*vec4(s.rgb*s.a,s.a);
        interior += lockMix[i]*textureLod(fringe,st+vec2(sign(vX.x)*5./1152.,0.),1.).a;
      }
      c.rgb = mix(c.rgb,skin.rgb/max(.001,skin.a),cheekEdge*(1.-smoothstep(.36,.98,interior)));
      c.a = mix(c.a,skin.a,cheekEdge);
    }
    if (abs(vX.x) > .047 && vX.z < .098 && vX.y < .164 && away > .0) {
      vec2 ray = vec2(tan(azimuth),.094 + tilt.y) - vX.xy/1.30;
      float gap = .114-vX.z;
      vec2 seat = vX.xy + ray * gap;
      vec2 q = max(vec2(-seat.x-.046,.139-seat.y),vec2(0.));
      float lip = max(length(q)-.017,(q.x+q.y-.0225)*.7071);
      float upper = smoothstep(.134,.149,seat.y);
      float spread = mix(.0015,.0025+.024*gap,upper);
      float shade = 1.-smoothstep(.0006,spread,abs(lip));
      shade *= mix(.12,1.,upper);
      shade *= smoothstep(.0,.105,away)*(1.-smoothstep(.150,.161,seat.y));
      shade *= smoothstep(.044,.054,-seat.x);
      c.rgb *= 1.-shade*mix(.74,.53,smoothstep(.045,.10,gap));
      vec3 sight = (eyeLocal-vX)/(eyeLocal.z-vX.z);
      vec2 glass = vX.xy + sight.xy*(.115-vX.z);
      float side = step(0.,vX.x);
      if (vX.y>.146 && vX.z<.051 && c.a>0. && c.a<1.) {
        float x = 1000.*glass.x+2.18;
        float top = 156.05-.00835*x-.000096*x*x+.65
                  + 8.9*(1.-smoothstep(46.,68.,abs(x)));
        vec2 d = vec2(abs(x)-66.8,1000.*glass.y-top);
        float dist = length(max(d,vec2(0.)));
        float soft = 1.-smoothstep(.0,3.5,dist);
        float join = smoothstep(.149,.156,vX.y)*smoothstep(.023,.092,away)
                   * (1.-smoothstep(.17,.27,away));
        float edge = join*soft*(1.-c.a);
        c.rgb *= 1.-.58*edge;
        c.a += edge*sqrt(c.a)*.63;
      }
      float lateral = abs(glass.x)-.0044*step(vX.x,0.);
      vec2 corner = max(vec2(lateral-.0426,.138-glass.y),vec2(0.));
      float pane = (1.-smoothstep(.014,.0165,length(corner)))
                 * (1.-smoothstep(.156,.161,glass.y))
                 * smoothstep(.039,.049,lateral)*smoothstep(.085,.152,away);
      float behind = 1.-smoothstep(.024,.044,vX.z);
      float scatter = smoothstep(.075,.51,c.r);
      float crest = .150-.44*(abs(vX.x)-.087);
      float roll = 1.-smoothstep(.0004,.0032,abs(vX.y-crest));
      float bowl = 1.-smoothstep(.001,.007,abs(vX.y-crest+.005));
      vec3 backlight = vec3(.79,1.04,1.18)*c.rgb
                     + vec3(.015,.029,.040)*scatter;
      backlight *= 1.-.29*bowl;
      backlight += vec3(.19,.13,.12)*roll*scatter;
      backlight = mix(backlight,.82*c.rgb+vec3(.034,.020,.022)
                                +vec3(.061,.028,.025)*roll,side);
      c.rgb = mix(c.rgb,backlight,pane*behind);
      float tangent = vX.z + 5.5*vX.x*vX.x;
      float grazing = 1.-smoothstep(.084,.101,tangent);
      c.rgb *= 1.-mix(.65,.32,side)*pane*grazing*(1.-behind);
    }
  }
  if (abs(vX.x)<.039 && vX.y>.125 && vX.y<.183 && vX.z>.067) {
    vec3 sight = (eyeLocal-vX)/(eyeLocal.z-vX.z);
    vec2 seat = 1000.*(vX.xy+sight.xy*(.1215-vX.z))+vec2(2.18,-156.05);
    float x = abs(seat.x-.0074*seat.y);
    float y = seat.y+.00835*seat.x;
    float wall = 6.12+.395*y-x;
    float gap = min(6.10-y,min(.93*wall,1.42*(y+2.55)));
    float hole = (1.-smoothstep(-.25,1.75,gap))
               * (1.-smoothstep(-.35,1.4,-min(wall,min(6.10-y,y+2.55))));
    float u = min(x,5.);
    float slope = .22*u;
    float arch = (-5.78-.11*u*u-1.10*(x-u)-y)*inversesqrt(1.+slope*slope);
    float contact = smoothstep(-1.7,-.38,arch)*(1.-smoothstep(.03,2.21,arch))
                  * (1.-smoothstep(4.,7.,x));
    c.rgb *= 1.-max(.73*hole,.79*contact);
  }
  float arc = smoothstep(.055,.135,sign(vX.x)*azimuth)
            * (1.-smoothstep(.225,.30,sign(vX.x)*azimuth))
            * smoothstep(.063,.075,vX.y)*(1.-smoothstep(.094,.100,vX.y));
  float joinMask = smoothstep(.048,.058,abs(vX.x))*(1.-smoothstep(.038+.032*arc,.059+.022*arc,vX.z))
                 * smoothstep(.051,.061,vX.y)*(1.-smoothstep(.106,.120,vX.y))
                 * (1.-smoothstep(.012,.098,abs(tilt.y)))
                 * smoothstep(-.055,.04,sign(vX.x)*azimuth);
  if (joinMask>0.) {
    vec3 p = vX+vec3(neckOffset,0.,0.);
    vec2 a = foldPx(0,p), b = foldPx(1,p), mid = .5*(a+b);
    vec2 st = clamp(mid,vec2(2.),vec2(574.,318.))/vec2(576.,320.);
    st.y = (st.y+lockPair.x)/${J.crown.length-1}.;
    vec3 flow = textureLod(jawflow,st,0.).rgb;
    vec2 d = (flow.rg*255.-128.)/vec2(3.,12.)-(b-a);
    d *= flow.b*(1.-smoothstep(9.,18.,length(d)));
    vec4 rim = vec4(0.);
    for(int i=0;i<2;i++){
      vec2 px = i==0 ? a-lockPair.y*d : b+(1.-lockPair.y)*d;
      vec2 tile = clamp(px,vec2(2.),vec2(574.,318.))/vec2(576.,320.);
      vec4 s = textureLod(jaw,(tile+lockTile[i])/vec2(2.,${n}.),0.);
      rim += lockMix[i]*vec4(s.rgb*s.a,s.a);
    }
    float side = sign(vX.x);
    float yaw = side*mix(lockYaw.x,lockYaw.y,lockPair.y);
    float sweep = smoothstep(3.,7.,yaw)*(1.-smoothstep(14.,18.,yaw))
                * smoothstep(79.,94.,mid.y)*(1.-smoothstep(128.,150.,mid.y));
    float t = side>0. ? lockPair.y : 1.-lockPair.y;
    sweep *= smoothstep(0.,.36,min(t,1.-t));
    float overlapColor = 0.;
    if(sweep>0.) {
      vec2 pos = mix(a,b,lockPair.y);
      float turn = side*(lockYaw.y-lockYaw.x);
      float travel = mix(1.84,2.35,smoothstep(82.,123.,mid.y));
      travel = mix(travel,1.86,smoothstep(5.,9.,yaw)*step(0.,side));
      vec2 front = pos+vec2(t*turn*travel,0.);
      vec2 back = pos+vec2((1.-t)*turn*(side>0. ? .18 : .35),0.);
      vec2 size = vec2(576.,320.);
      vec2 grid = vec2(2.,${n}.);
      vec4 tuft = textureLod(jaw,(clamp(front,vec2(2.),size-2.)/size+
                                 (side>0. ? lockTile[0] : lockTile[1]))/grid,0.);
      vec2 neckUV = (clamp(back,vec2(2.),size-2.)/size+
                    (side>0. ? lockTile[1] : lockTile[0]))/grid;
      vec4 neck = textureLod(jaw,neckUV,0.);
      vec4 soft = textureLod(jaw,neckUV,2.);
      float exposed = smoothstep(.043,.15,soft.r)*smoothstep(5.,10.,yaw);
      neck.a = mix(neck.a,soft.a,.76*exposed);
      float bare = smoothstep(.044,.155,soft.r);
      float hair = tuft.a*(1.-smoothstep(.049,.15,tuft.r));
      float skin = (1.-hair)*neck.a*mix(.6+.4*bare,1.,smoothstep(7.,10.,yaw));
      vec4 both = vec4(tuft.rgb*hair+neck.rgb*skin,hair+skin);
      vec3 dye = sqrt(tuft.rgb)*hair+sqrt(neck.rgb)*skin;
      both.rgb = mix(both.rgb,dye*dye/max(.001,both.a),exposed);
      vec2 outStep = vec2(7.*side/1152.,0.);
      float border = 1.-textureLod(jaw,neckUV+outStep,2.).a;
      overlapColor = sweep*max(border,exposed*hair)*smoothstep(80.,96.,mid.y);
      rim = mix(rim,both,max(overlapColor,sweep*(1.-smoothstep(.84,1.,min(rim.a,tuft.a*neck.a)))));
    }
    float mask = joinMask*smoothstep(33.,54.,mid.y)*(1.-smoothstep(136.,153.,mid.y));
    c.rgb = mix(c.rgb,rim.rgb/max(.001,rim.a),mask*max(overlapColor,1.-smoothstep(.70,1.,min(c.a,rim.a))));
    c.a = mix(c.a,rim.a,mask);
  }` : `c = weave(c.rgb);
  c.rgb = jet(c.rgb);`}
  ${isHead ? `if (vSeam > 0.) {
    vec3 near = vec3(0.); float sum = 1e-6;
    ${s.map(i => `if (wb[${i}] > .001) { vec3 y = Rb[${i}]*vB+tb[${i}]; near += wb[${i}]*texture2D(t${i},((y.xy/y.z*K.xy+K.zw)+.5-box[${i}].xy)/box[${i}].zw).rgb; sum += wb[${i}]; }`).join('\n    ')}
    c.rgb = mix(c.rgb,near/sum,vSeam);
  }` : ''}
  if (look > .5) { float l = pow(dot(sqrt(c.rgb), vec3(.3, .59, .11)), 1.1); c.rgb = mix(vec3(.01), vec3(1., .08, 0.), smoothstep(.1, .75, l)); }
  gl_FragColor = c; #include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a;
}`.replace('gl_FragColor = c; #include', 'gl_FragColor = c;\n#include')})
    const locks = details.map(v => ({...v, rotation: m3(v.R)}))
    const yaw = V.map(v => v.yaw); m.userData.weights = (a, ab = 0) => {
      {
let j = 0
while (j < locks.length-2 && a > locks[j+1].yaw) j++
const t = THREE.MathUtils.smoothstep(a, locks[j].yaw, locks[j+1].yaw)
u.lockPair.value.set(j, THREE.MathUtils.clamp((a-locks[j].yaw)/(locks[j+1].yaw-locks[j].yaw),0,1))
u.lockMix.value.set(1-t,t)
for (let i=0; i<2; ++i) {
  const view = locks[j+i]
  if (isHead) {
    u.lockYaw.value.setComponent(i,view.yaw)
    const fold = J.fabric.find(v=>v.k===view.k)
    u.foldR.value[i].set(...fold.R.flat())
    u.foldT.value[i].fromArray(fold.t)
  }
  else u.rimTile.value[i].fromArray(J.crown.find(v=>v.k===view.k).tile)
  u.lockR.value[i].copy(view.rotation)
  u.lockT.value[i].fromArray(view.t)
  u.lockTile.value[i].fromArray(view.tile)
}
      }
      const w = u.wk.value; let k = 0; while (k < n - 2 && a > yaw[k + 1]) k++
      const f = THREE.MathUtils.clamp((a - yaw[k]) / (yaw[k + 1] - yaw[k]), 0, 1), g = f * f * (3 - 2 * f)
      if (isHead) u.skinPair.value.set(k,f)
      if (isHead) {let q = 0; while (q < n - 2 && ab > yaw[q + 1]) q++; const h = THREE.MathUtils.smoothstep(ab, yaw[q], yaw[q + 1]); u.wb.value.fill(0); u.wb.value[q] = 1 - h; u.wb.value[q + 1] = h}
      for (let i = 0; i < n; i++) w[i] = .02 * Math.exp(-Math.abs(a - yaw[i]) / 6); w[k] += 1 - g; w[k + 1] += g }
    return m }
  Skin.material = await material(J.head, true); Cloth.material = await material(J.body, false); if (N.Lining) N.Lining.material = new THREE.MeshBasicMaterial({color: 0x050405, side: THREE.DoubleSide}); Skin.frustumCulled = Cloth.frustumCulled = false
  for (const k of ['Wire', 'WireBody']) if (N[k]) N[k].visible = false
  let eyes = []
  if (N.Glasses) A.dressFrame(N.Glasses,A.makeStudioEnv(renderer)); if (N.Lenses) A.dressLenses(N.Lenses); if (N.EyeL) eyes = A.dress(G.scene, {uniforms:Skin.material.uniforms, projection:crownProjection})
  const eyeGlass = new THREE.Vector3(); let paint = null
  if (N.Lenses) {
    const q = N.Lenses.geometry.attributes.position, lo = new THREE.Vector3(9, 9, 9), hi = new THREE.Vector3(-9, -9, -9), d = new THREE.Vector3()
    for (let i = 0; i < q.count; i++) if (d.fromBufferAttribute(q, i).x < 0) {lo.min(d); hi.max(d)}
    eyeGlass.addVectors(lo, hi).multiplyScalar(.5)
    paint = new THREE.Mesh(N.Lenses.geometry, new THREE.ShaderMaterial({name: 'LensPaint', transparent: true, depthWrite: false, uniforms: {k: {value: 0}, hot: {value: new THREE.Vector3(1, .302, 0)}, near: {value: 0}, mid: {value: eyeGlass.x}},
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'varying float s; uniform float near, mid; void main(){s = position.x; vec3 q = position; q.x += .0022 * smoothstep(mid, mid + .02, q.x) * step(q.x, 0.); vec4 p = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * p; vec4 n = projectionMatrix * vec4(p.xy, p.z + near, 1.); gl_Position.z = n.z / n.w * gl_Position.w;}',
      fragmentShader: 'varying float s; uniform float k; uniform vec3 hot; void main(){if (s > 0.) discard; gl_FragColor = vec4(hot * k, k);}'}))
    paint.renderOrder = 90; paint.visible = false; paint.frustumCulled = false; N.Lenses.add(paint)
  }
  const lead = J.lead.map(r => ({y: r[0], m: new THREE.Matrix4().fromArray(r, 1)})).map(o => {const p = v3([0, 0, 0]), q = new THREE.Quaternion(); o.m.decompose(p, q, v3([1, 1, 1])); return {y: o.y, p, q}})
  const hq = new THREE.Quaternion(), e = new THREE.Euler(), inv = new THREE.Matrix4(), c = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion()
  const deg = 180 / Math.PI, side = (o, cam) => {inv.copy(o.matrixWorld).invert(); c.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv); return Math.atan2(c.x, c.z) * deg}
  let gaze = 0
  return {object, nodes: N, eyes,
    pose({headYaw = 0, headPitch = 0, bodyYaw = 0, bodyPitch = 0} = {}) {hq.setFromEuler(e.set(-headPitch, headYaw, 0, 'YXZ')); Body.rotation.set(-bodyPitch, bodyYaw, 0, 'YXZ'); gaze = headYaw || headPitch ? 1 : 0; if (eyes.length) {const k = .85, m = .24, C = THREE.MathUtils.clamp; for (const x of eyes) x.userData.gaze.set(C(-headYaw * k, -m, m), C(headPitch * k, -m, m))}},
    update(cam) {
      object.updateMatrixWorld(true); const y = side(object, cam); let i = 0; while (i < lead.length - 2 && y > lead[i + 1].y) i++
      const a = lead[i], b = lead[i + 1], f = THREE.MathUtils.clamp((y - a.y) / (b.y - a.y), 0, 1); P.lerpVectors(a.p, b.p, f); Q.slerpQuaternions(a.q, b.q, f)
      Head.quaternion.copy(Q).multiply(hq); Head.position.copy(P); object.updateMatrixWorld(true)
      rel.value.copy(Head.matrixWorld).invert().multiply(Body.matrixWorld); {const ab = side(Body, cam); Skin.material.userData.weights(side(Head, cam), ab)}
      const pitch = Math.atan2(c.y, Math.hypot(c.x, c.z)) - .094
      Skin.material.uniforms.azimuth.value = Math.atan2(c.x, c.z)
      Skin.material.uniforms.eyeLocal.value.copy(c)
      Skin.material.uniforms.tilt.value.set(Math.cos(pitch), Math.sin(pitch))
      Cloth.material.userData.weights(side(Body, cam)) },
    /** k = 0 clear glass, 1 = the lens on the left of the picture is flat orange. */
    paint(k, near = 0) {if (paint) {paint.visible = k > .002; paint.material.uniforms.k.value = k; paint.material.uniforms.near.value = near}},
    /** The middle of that lens in the world. */
    glass(v) {return N.Lenses ? N.Lenses.localToWorld(v.copy(eyeGlass)) : v.set(0, 0, 0)},
    look(k) {look.value = k === 'lens' ? 1 : 0; object.traverse(o => {if (/^(Hair|Beard)$/.test(o.material?.name)) o.material.uniforms.look.value = look.value})}}
}

import * as THREE from './three.module.min.js';
import { OrbitControls } from './OrbitControls.js';
const $=s=>document.querySelector(s), box=$('#visor'), cv=$('#lienzo');
const small=matchMedia('(max-width:700px)').matches, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const L3=(r,g,b)=>new THREE.Color().setRGB(r,g,b,THREE.LinearSRGBColorSpace);
// ---------- carga con progreso real
const FILES={'modelo.json':0,'geometria.json':0,'tin.jpg':0,'tmid.jpg':0,'tout.jpg':0,'tfar.jpg':0};
const TOTAL=+box.dataset.bytes; let got=0;
const prog=n=>{got+=n;const p=Math.min(99,Math.round(got/TOTAL*100));$('#barra i').style.width=p+'%';$('#pct').textContent=(got/1048576).toFixed(1).replace('.',',')+' de '+(TOTAL/1048576).toFixed(1).replace('.',',')+' MB';};
async function get(f){const r=await fetch(f);if(!r.ok)throw new Error(f+' '+r.status);const rd=r.body.getReader(),c=[];for(;;){const{done,value}=await rd.read();if(done)break;c.push(value);prog(value.length);}return new Blob(c);}
async function tex(f,rep){const b=f in FILES?await get(f):await(await fetch(f)).blob();const im=await createImageBitmap(b,{imageOrientation:'flipY'});const t=new THREE.Texture(im);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;return t;}
async function start(){
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance',logarithmicDepthBuffer:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,small?1.6:2));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,1.2,24000),root=new THREE.Group();root.rotation.x=-Math.PI/2;scene.add(root);
const [mj,mb,tin,tmid,tout,tfar]=await Promise.all([get('modelo.json'),get('geometria.json'),tex('tin.jpg'),tex('tmid.jpg'),tex('tout.jpg'),tex('tfar.jpg')]);
const man=JSON.parse(await mj.text());
let ab;{const t=atob(JSON.parse(await mb.text()).gz),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);ab=u.buffer;}const h=new Uint8Array(ab,0,2);
if(h[0]===0x1f&&h[1]===0x8b)ab=await new Response(new Blob([ab]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
const fac={},fem={};await Promise.all(['r0','r1','r2','i','c'].flatMap(k=>[tex(`fac_${k}.jpg`,1).then(t=>fac[k]=t),tex(`fem_${k}.jpg`,1).then(t=>fem[k]=t)]));
// ---------- materiales (mismos valores que el render)
const C={concrete:[.60,.59,.57,.85],step:[.74,.735,.72,.85],stair:[.36,.35,.35,.85],white:[.84,.84,.83,.42],stucco:[.78,.76,.72,.8],dark:[.02,.022,.028,.4],steel:[.6,.62,.64,.4],blue:[.006,.02,.30,.35],rib:[.010,.035,.42,.4],railing:[.012,.03,.20,.45],edge:[.7,.78,.88,.4],led:[.9,.9,.95,.5],joint:[.42,.43,.45,.7],paving:[.47,.41,.35,.9],gravel:[.5,.49,.47,.95],door:[.05,.10,.30,.6],glass:[.03,.04,.05,.08],pier:[.23,.13,.09,.8],frame:[.1,.1,.11,.5],shutter:[.45,.46,.47,.6],gate:[.03,.03,.035,.5],salmon:[.62,.40,.27,.95],panel:[.012,.035,.32,.6],membrane:[.86,.86,.85,.7],truss:[.86,.87,.87,.4],apron:[.060,.130,.028,1],grassA:[.040,.098,.020,1],grassB:[.060,.135,.029,1],seam:[.16,.28,.66,.5],road:[.115,.116,.12,.95],road2:[.18,.178,.172,.95],paver:[.40,.30,.235,.95],field:[.155,.145,.062,1],ct_conc:[.40,.385,.36,.95],ct_turf:[.045,.105,.032,1],ct_navy:[.022,.030,.052,1],ct_sand:[.27,.29,.17,1],ct_grey:[.30,.31,.34,.95],ct_aqua:[.30,.55,.47,.9],ct_rose:[.38,.17,.14,.95],ct_red:[.36,.085,.060,.95],ct_gg:[.16,.21,.145,.95],ct_green:[.075,.17,.085,.95],ct_blue:[.13,.27,.50,.95],ct_blue2:[.07,.14,.28,.95],fpost:[.10,.18,.13,.6],line:[.86,.87,.85,.9],roadline:[.7,.7,.68,.9],flag:[.02,.06,.5,.6],goal:[.9,.9,.9,.4],net:[.8,.8,.8,.8],screen:[.02,.08,.5,.3],lamp:[.9,.9,.9,.3],lamp2:[.8,.8,.8,.4],asphalt:[.09,.092,.098,.95],asphalt2:[.12,.12,.125,.95],grass_dry:[.16,.17,.06,1],curb:[.7,.7,.68,.9],grass_g:[.07,.17,.03,1],seat:[.012,.045,.46,.4],seatleg:[.35,.36,.38,.6],paint:[1,1,1,.3],carglass:[.015,.018,.022,.08],tyre:[.02,.02,.02,.9],rim:[.6,.6,.62,.4],carlight:[.9,.9,.9,.2],cartail:[.4,.01,.01,.3],leaf:[.075,.135,.032,.9],bark:[.11,.075,.05,1],palmbark:[.2,.14,.09,1],palmleaf:[.085,.15,.03,.7]};
const mats={},HALF={in:200,mid:600,out:3000,far:16000},TX={in:tin,mid:tmid,out:tout,far:tfar};
const mapOf=k=>k.startsWith('water')?k.slice(6):k.startsWith('ground')?k.slice(7):k.startsWith('roof_')?(k==='roof_in'?'in':k.includes('mid')?'mid':'out'):null;
function mat(k){if(mats[k])return mats[k];let m;const o=mapOf(k);
 if(k==='roof')m=new THREE.MeshStandardMaterial({color:L3(.010,.060,.44),roughness:.25,metalness:.1,transparent:true,opacity:.84,side:2,envMapIntensity:.8});
 else if(k==='fence'||k==='pglass')m=new THREE.MeshStandardMaterial({color:k==='fence'?L3(.05,.10,.07):L3(.55,.72,.72),roughness:.4,transparent:true,opacity:k==='fence'?.2:.14,side:2,depthWrite:false});
 else if(k==='poly'||k==='glassrail')m=new THREE.MeshStandardMaterial({color:L3(.5,.65,.75),roughness:.1,transparent:true,opacity:.3,side:2,depthWrite:false});
 else if(o){m=new THREE.MeshStandardMaterial({map:TX[o],roughness:k.startsWith('water')?.13:.95,side:k.startsWith('roof')?2:0});if(k.startsWith('water')){m.color=L3(.42,.52,.56);m.envMapIntensity=1.1;}}
 else if(k.startsWith('facade')){const t=k.split('_')[1];m=new THREE.MeshStandardMaterial({map:fac[t],emissiveMap:fem[t],emissive:0xffffff,emissiveIntensity:0,roughness:.8,side:2});}
 else{const c=C[k]||[.5,.5,.5,.8];m=new THREE.MeshStandardMaterial({color:L3(c[0],c[1],c[2]),roughness:c[3],side:2});}
 if(k.startsWith('ct_')){m.polygonOffset=true;m.polygonOffsetFactor=m.polygonOffsetUnits=-1;}
 if(/^(line|roadline|grassB)$/.test(k)){m.polygonOffset=true;m.polygonOffsetFactor=k==='grassB'?-2:-6;m.polygonOffsetUnits=k==='grassB'?-2:-6;}
 return mats[k]=m;}
const E0=750204.82-750216,N0=4039721.56-4039720,sa=Math.sin(Math.PI/60),ca=Math.cos(Math.PI/60);
const f32=a=>new Float32Array(ab,a[0],a[1]),u32=a=>new Uint32Array(ab,a[0],a[1]);
const roofParts=[],ctx=[];
const lista=[];for(const e of man.mesh){if(e.k!=='dark'){lista.push([e,u32(e.i)]);continue;}const p=f32(e.p),x=u32(e.i),a=[],b=[];for(let i=0;i<x.length;i+=3)(p[3*x[i]+2]>18.5&&Math.abs(p[3*x[i]])<90&&Math.abs(p[3*x[i]+1])<75?b:a).push(x[i],x[i+1],x[i+2]);lista.push([e,new Uint32Array(a)]);if(b.length)lista.push([e,new Uint32Array(b),true]);}
for(const[e,ix,foco]of lista){const g=new THREE.BufferGeometry(),p=f32(e.p),o=mapOf(e.k);g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(ix,1));
 if(e.u){const u=f32(e.u).slice();for(let i=0;i<u.length;i++)u[i]/=12.4;g.setAttribute('uv',new THREE.BufferAttribute(u,2));}
 if(o){const H=HALF[o],n=p.length/3,u=new Float32Array(n*2);for(let i=0;i<n;i++){const x=p[3*i],y=p[3*i+1];u[2*i]=(E0+x*sa-y*ca+H)/(2*H);u[2*i+1]=(N0+x*ca+y*sa+H)/(2*H);}g.setAttribute('uv',new THREE.BufferAttribute(u,2));}
 g.computeVertexNormals();
 if(o&&!e.k.startsWith('roof')){const nn=g.attributes.normal;for(let i=0;i<nn.count;i++)nn.setXYZ(i,0,0,1);}
 const m=new THREE.Mesh(g,mat(e.k));const env=/_far|_out|ground|water/.test(e.k);m.castShadow=!env&&!/^(net|line|roadline|grass|apron|fence|pglass|road|field|paver|ct_)/.test(e.k);m.receiveShadow=!/_far|_out/.test(e.k);
 if(foco||/^(roof|edge|led|rib|lamp|seam)$/.test(e.k))roofParts.push(m);root.add(m);}
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),Z=new THREE.Vector3(0,0,1),P=new THREE.Vector3(),SC=new THREE.Vector3();
for(const e of man.inst){const t=f32(e.t),n=t.length/6;for(const q of e.parts){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(f32(q.p),3));g.setIndex(new THREE.BufferAttribute(u32(q.i),1));g.computeVertexNormals();
 const im=new THREE.InstancedMesh(g,mat(q.k),n);for(let i=0;i<n;i++){Q.setFromAxisAngle(Z,t[6*i+3]);im.setMatrixAt(i,M4.compose(P.set(t[6*i],t[6*i+1],t[6*i+2]),Q,SC.set(t[6*i+4],t[6*i+4],t[6*i+5])));}
 const c=new THREE.Color();if(q.k==='paint'&&e.c){const cc=f32(e.c);for(let i=0;i<n;i++)im.setColorAt(i,c.setRGB(cc[3*i],cc[3*i+1],cc[3*i+2],THREE.LinearSRGBColorSpace));}
 if(q.k==='leaf')for(let i=0;i<n;i++){const v=.75+.55*((i*.618)%1);im.setColorAt(i,c.setRGB(v*1.05,v,v*.9,THREE.LinearSRGBColorSpace));}
 im.castShadow=e.n!=='seat';im.receiveShadow=true;im.frustumCulled=false;root.add(im);}}
// ---------- cielo, luz y modos
const skyU={top:{value:new THREE.Color()},mid:{value:new THREE.Color()},hor:{value:new THREE.Color()},sun:{value:new THREE.Color()},dir:{value:new THREE.Vector3()},disc:{value:1}};
const skyM=new THREE.ShaderMaterial({side:1,depthWrite:false,fog:false,uniforms:skyU,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform vec3 top,mid,hor,sun,dir;uniform float disc;varying vec3 d;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.1+vec2(3.1,1.7);a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.16,y));c=mix(c,top,smoothstep(.10,.65,y));float s=max(dot(v,dir),0.);
vec2 q=v.xz/(y+.12);float cl=smoothstep(.50,.82,fb(q*vec2(.5,1.3)+2.))*smoothstep(.02,.16,y)*.6;c=mix(c,mix(vec3(1.),sun,.55)*(.55+.45*length(hor)),cl);
c+=sun*(pow(s,18.)*.16+pow(s,350.)*.55)+sun*smoothstep(.99985,.99993,s)*6.*disc;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const dome=new THREE.Mesh(new THREE.SphereGeometry(20000,48,24),skyM);scene.add(dome);
const sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;const ms=small?2048:4096;sun.shadow.mapSize.set(ms,ms);Object.assign(sun.shadow.camera,{left:-175,right:175,top:150,bottom:-150,near:50,far:900});sun.shadow.bias=-.0012;sun.shadow.normalBias=.45;scene.add(sun,sun.target);
const hemi=new THREE.HemisphereLight(0xffffff,0x998877,1);scene.add(hemi);
const fl=[[-50,17,30],[50,17,30],[-50,17,-22],[50,17,-22]].map(([x,y,z])=>{const s=new THREE.SpotLight(0xfff1dc,0,150,1.15,.7,1.1);s.position.set(x,y+4,z);s.target.position.set(-x*.35,0,-z*.5);scene.add(s,s.target);return s;});
scene.fog=new THREE.Fog(0xffffff,900,15000);
const pm=new THREE.PMREMGenerator(renderer),envS=new THREE.Scene(),envD=new THREE.Mesh(new THREE.SphereGeometry(50,32,16),skyM);envS.add(envD);let envT;
const MODES={dia:{az:128,el:47,sun:0xfff1df,si:3.6,top:[.03,.13,.55],mid:[.12,.34,.92],hor:[.42,.66,1.0],sg:[1,.93,.8],hs:0xbcd6ff,hg:0x8f7f6c,hi:.75,env:.55,exp:.92,fog:0xa9cdf2,fn:1500,ff:22000,em:0,fl:0,lamp:0},
 tarde:{az:292,el:7,sun:0xff9a50,si:3.1,top:[.07,.10,.30],mid:[.62,.34,.34],hor:[1.0,.50,.24],sg:[1,.52,.2],hs:0xb9a4cf,hg:0x70564a,hi:.95,env:.62,exp:.98,fog:0xe79c78,fn:900,ff:15000,em:.55,fl:460,lamp:1}};
let mode;
function setMode(k){mode=k;const m=MODES[k],a=m.az*Math.PI/180,e=m.el*Math.PI/180,d=new THREE.Vector3(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e));
 skyU.dir.value.copy(d);skyU.top.value.setRGB(...m.top,THREE.LinearSRGBColorSpace);skyU.mid.value.setRGB(...m.mid,THREE.LinearSRGBColorSpace);skyU.hor.value.setRGB(...m.hor,THREE.LinearSRGBColorSpace);skyU.sun.value.setRGB(...m.sg,THREE.LinearSRGBColorSpace);
 sun.position.copy(d).multiplyScalar(420);sun.color.set(m.sun);sun.intensity=m.si;hemi.color.set(m.hs);hemi.groundColor.set(m.hg);hemi.intensity=m.hi;
 skyU.disc.value=0;const t=pm.fromScene(envS,0,.1,100);skyU.disc.value=1;scene.environment=t.texture;scene.environmentIntensity=m.env;if(envT)envT.dispose();envT=t;
 renderer.toneMappingExposure=m.exp;scene.fog.color.set(m.fog);scene.fog.near=m.fn;scene.fog.far=m.ff;fl.forEach(s=>s.intensity=m.fl);
 for(const k in mats)if(k.startsWith('facade'))mats[k].emissiveIntensity=m.em;
 const on=(n,c,i)=>{if(mats[n]){mats[n].emissive.setHex(c);mats[n].emissiveIntensity=i;}};on('lamp',0xfff4e0,m.lamp*7);on('led',0xfff4e0,m.lamp*2.4);on('lamp2',0xffb870,m.lamp*5);on('glass',0xffb468,m.lamp*.55);on('screen',0x1238c8,.5+m.lamp*.8);
 renderer.shadowMap.needsUpdate=true;document.querySelectorAll('[data-modo]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.modo===k));dirty=60;}
// ---------- cámara  (x norte, y oeste, z alto) -> (x,z,-y)
const V=(x,y,z)=>new THREE.Vector3(x,z,-y);
const VIEWS={aerea:[V(-168,-165,72),V(4,4,4)],bahia:[V(-112,-168,50),V(6,12,8)],grada:[V(-61,-45,14.2),V(8,14,2)],cesped:[V(-30,-20,1.7),V(12,46,8)],tribuna:[V(8,-52,15.6),V(-3,56,8)],preferencia:[V(14,-128,19),V(6,-52,9)],sur:[V(-150,-34,24),V(-60,-14,8)],norte:[V(150,-92,44),V(40,-12,5)],planta:[V(-1,0,330),V(0,0,0)]};
const ctl=new OrbitControls(cam,cv);ctl.enableDamping=true;ctl.dampingFactor=.08;ctl.maxPolarAngle=1.555;ctl.minDistance=2;ctl.maxDistance=1500;ctl.autoRotateSpeed=.45;ctl.zoomToCursor=true;
let fly=null,dirty=60;
function go(k,now){const[p,t]=VIEWS[k];document.querySelectorAll('[data-vista]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.vista===k));const nar=cam.aspect<1&&!['grada','cesped','tribuna'].includes(k)?Math.min(1.75,1.15/cam.aspect):1,pp=t.clone().add(p.clone().sub(t).multiplyScalar(nar));
 if(now||calm){cam.position.copy(pp);ctl.target.copy(t);ctl.update();fly=null;}else fly={a:cam.position.clone(),b:pp,c:ctl.target.clone(),d:t.clone(),s:performance.now(),h:Math.min(70,cam.position.distanceTo(pp)*.18)};dirty=60;}
ctl.addEventListener('start',()=>{fly=null;spin(false);});ctl.addEventListener('change',()=>dirty=Math.max(dirty,8));
const spin=v=>{ctl.autoRotate=v;$('#girar').setAttribute('aria-pressed',v);dirty=60;};
document.querySelectorAll('[data-modo]').forEach(b=>b.onclick=()=>setMode(b.dataset.modo));
document.querySelectorAll('[data-vista]').forEach(b=>b.onclick=()=>{spin(false);go(b.dataset.vista);});
$('#girar').onclick=()=>spin(!ctl.autoRotate);
$('#techo').onclick=e=>{const v=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',v);roofParts.forEach(m=>m.visible=!v);renderer.shadowMap.needsUpdate=true;dirty=60;};
$('#nombres').onclick=e=>{const v=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',v);$('#rotulos').hidden=!v;dirty=60;};
$('#pantalla').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():box.requestFullscreen?.())?.catch?.(()=>{});};
const LB=[['Tribuna',-3,54,24],['Fondo Norte',70,2,22],['Preferencia',0,-52,22],['Fondo Sur',-70,2,22],['Bahía de Cádiz',150,620,10],['Estación Bahía Sur',-252,-70,16],['C.C. Bahía Sur',290,190,18]].map(([n,x,y,z])=>{const s=document.createElement('span');s.textContent=n;$('#rotulos').append(s);return[s,V(x,y,z)];});
const tmp=new THREE.Vector3(),cajasFijas=[...document.querySelectorAll('#visor h1,#visor h1+p,.mandos')];
let W=0,H=0;const size=()=>{const w=box.clientWidth,h=box.clientHeight;if(w===W&&h===H||!w||!h)return;W=w;H=h;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<1?48:38;cam.updateProjectionMatrix();dirty=60;};new ResizeObserver(size).observe(box);size();
let seen=true;const io=new IntersectionObserver(e=>{seen=e[0].isIntersecting;dirty=20;});io.observe(box);
function frame(now){requestAnimationFrame(frame);if(!seen)return;
 if(fly){let u=Math.min(1,(now-fly.s)/1700);const k=u*u*(3-2*u);cam.position.lerpVectors(fly.a,fly.b,k);cam.position.y+=Math.sin(Math.PI*k)*fly.h;ctl.target.lerpVectors(fly.c,fly.d,k);if(u>=1)fly=null;dirty=60;}
 ctl.update();if(cam.position.y<1.5)cam.position.y=1.5;if(ctl.autoRotate)dirty=5;if(dirty<=0)return;dirty--;dome.position.copy(cam.position);renderer.render(scene,cam);
 if(!$('#rotulos').hidden){const caja=[],R=box.getBoundingClientRect();for(const q of cajasFijas){const r=q.getBoundingClientRect();if(r.width)caja.push([(r.left+r.right)/2-R.left,r.bottom-R.top,r.width/2,r.height,1]);}for(const[s,p]of LB){tmp.copy(p).project(cam);const x=(tmp.x+1)/2*W,y=(1-tmp.y)/2*H,w=s.offsetWidth/2+4,h=s.offsetHeight+4;let v=tmp.z<1&&Math.abs(tmp.x)<.97&&Math.abs(tmp.y)<.95;
  if(v&&caja.some(q=>Math.abs(q[0]-x)<q[2]+w&&y>q[1]-q[3]&&y-h<q[1]))v=false;if(v)caja.push([x,y,w,h]);
  s.style.visibility=v?'visible':'hidden';s.style.transform=`translate(-50%,-100%) translate(${x}px,${y}px)`;}}}
setMode(box.dataset.inicio||'dia');go('aerea',true);requestAnimationFrame(frame);$('#carga').hidden=true;box.dataset.listo=1;
window.__v={go,setMode,spin,renderer};
}
start().catch(e=>{console.error(e);$('#carga p').textContent='Este navegador no ha podido abrir el modelo 3D. Debajo tienes los renders.';$('#barra').hidden=true;$('#pct').textContent='';});

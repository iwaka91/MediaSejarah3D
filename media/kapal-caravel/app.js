import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildShip } from './model.js';
const $=s=>document.querySelector(s);
const PARTS=[
 {k:'sail',n:'Layar lateen',a:'Vela latina / lateen sail',f:'Layar segitiga ini bisa disetel mendekati arah datangnya angin. Kapal tetap tidak bisa melaju lurus melawan angin, jadi pelaut berbelok-belok zig-zag menuju tujuan.',e:'Kuat',c:'Dua layar segitiga dengan layar belakang lebih kecil adalah ciri umum tipe ini.',cam:[-6,9,-34],t:[0,9.5,0]},
 {k:'yard',n:'Tiang dan andang',a:'Mastro e verga / mast and yard',f:'Tiang menopang andang, yaitu batang panjang yang dipasang miring. Sisi terpanjang layar diikat pada andang ini.',e:'Interpretasi',c:'Panjang andang, 26 m dan 20 m, mengikuti kapal replika modern.',cam:[13,13,-21],t:[2.5,12,0]},
 {k:'deck',n:'Geladak utama',a:'Convés / main deck',f:'Tempat awak bekerja: menarik tali, mengurus jangkar, dan menurunkan perbekalan lewat palka. Hanya ada satu geladak utama yang rendah.',e:'Interpretasi',c:'Letak palka, tong, dan peti adalah perkiraan untuk pembelajaran.',cam:[10,10.5,-11],t:[1.5,1.4,0]},
 {k:'castle',n:'Bangunan buritan',a:'Castelo de popa / sterncastle',f:'Ruang terlindung di belakang, dengan lantai atas untuk mengawasi pelayaran. Bentuknya rendah dan hanya satu tingkat.',e:'Interpretasi',c:'Bentuk rendahnya didukung sumber, tetapi susunan ruangnya tidak diketahui.',cam:[-1,9.5,-13],t:[-8,3,0]},
 {k:'rudder',n:'Kemudi dan tuas',a:'Leme e cana do leme / rudder and tiller',f:'Bilah kayu di belakang kapal mengatur arah. Juru mudi menggerakkannya dengan tuas panjang, bukan roda kemudi.',e:'Kuat',c:'Roda kemudi baru dipakai jauh setelah masa kapal ini.',cam:[-20.5,10,-11],t:[-11,2.2,0]},
 {k:'keel',n:'Lunas',a:'Quilha / keel',f:'Balok panjang di dasar kapal, tulang punggung lambung. Lunas juga membantu menahan kapal agar tidak hanyut ke samping saat berlayar.',e:'Kuat',c:'Lunas adalah ciri umum kapal tipe ini. Air dibuat bening agar terlihat.',cam:[8,2.4,-23],t:[-1,-.6,0],under:true},
 {k:'plank',n:'Papan lambung',a:'Tabuado / carvel planking',f:'Papan disusun rata, tepi bertemu tepi, di atas rangka. Hasilnya lambung yang halus, bukan bertumpuk seperti sirap.',e:'Kuat',c:'Teknik ini juga tampak pada temuan bangkai kapal Iberia abad ke-15.',cam:[9,3.2,-13],t:[3,.9,-2]},
 {k:'bow',n:'Haluan',a:'Proa / bow',f:'Ujung depan yang melengkung untuk membelah ombak. Caravel tidak punya menara tinggi di sini seperti kapal besar sesudahnya.',e:'Interpretasi',c:'Lengkung haluan disusun dari model museum dan kapal replika.',cam:[22,5.5,-10],t:[10,2.2,0]}];
const HOME={p:[24,10,-38],t:[-.9,9.6,0]};

let renderer;try{renderer=new THREE.WebGLRenderer({canvas:$('#c'),antialias:true,powerPreference:'high-performance'})}catch(e){$('#load').textContent='Perangkat ini belum mendukung tampilan 3D. Coba buka dengan Chrome versi terbaru.';throw e}
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let dpr=Math.min(devicePixelRatio||1,1.75);renderer.setPixelRatio(dpr);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.3,900);
const SUN=new THREE.Vector3(.42,.52,-.74).normalize();
scene.add(new THREE.HemisphereLight(0xd6e6f0,0x3b4a4c,1.35));
const sun=new THREE.DirectionalLight(0xffe2b8,3.5);sun.position.copy(SUN).multiplyScalar(50).add(new THREE.Vector3(0,8,0));sun.target.position.set(0,8,0);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:110});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0025;sun.shadow.normalBias=.1;scene.add(sun,sun.target);
const fill=new THREE.DirectionalLight(0xb4cfe0,1.5);fill.position.set(-30,12,30);scene.add(fill);

const HAZE=new THREE.Color('#d9dcd2'),TOP=new THREE.Color('#5f93b3'),DEEP=new THREE.Color('#0d3d4d');
const end='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const sky=new THREE.Mesh(new THREE.SphereGeometry(600,32,20),new THREE.ShaderMaterial({side:1,depthWrite:false,uniforms:{a:{value:TOP},b:{value:HAZE},d:{value:DEEP},s:{value:SUN},w:{value:0}},
 vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform vec3 a,b,d,s;uniform float w;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){float r=0.,q=.5;for(int i=0;i<5;i++){r+=q*n(p);p=p*2.03+7.;q*=.5;}return r;}
 void main(){vec3 q=normalize(v);float y=max(q.y,0.);vec3 c=mix(b,a,pow(smoothstep(0.,.75,y),.62));
 float k=smoothstep(.48,.78,fb(q.xz/(y+.16)*vec2(.9,2.1)))*smoothstep(.02,.22,y)*.62;c=mix(c,vec3(.95,.93,.88),k);
 c+=vec3(1.,.78,.5)*pow(max(dot(q,s),0.),24.)*.25;
 vec3 u=mix(d*1.7,d*.45,smoothstep(0.,-.6,q.y));c=mix(c,mix(b,u,w),smoothstep(.004,-.03,q.y));gl_FragColor=vec4(c,1.);${end}}`}));
scene.add(sky);
const sea=new THREE.Mesh(new THREE.PlaneGeometry(1100,1100).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,uniforms:{t:{value:0},o:{value:1},a:{value:TOP},b:{value:HAZE},d:{value:DEEP},s:{value:SUN}},
 vertexShader:'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
 fragmentShader:`varying vec3 w;uniform float t,o;uniform vec3 a,b,d,s;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float H(vec2 p){float r=n(p*.16+vec2(t*.16,t*.05))*1.5;p=mat2(.8,.6,-.6,.8)*p;r+=n(p*.42+vec2(-t*.22,t*.2))*.62;r+=n(p*1.05+vec2(t*.4,-t*.25))*.24;r+=n(p*2.7+vec2(-t*.5,t*.45))*.08;return r;}
 void main(){float D=length(w-cameraPosition);vec2 p=w.xz;float e=.06+D*.004;float f=1./(1.+D*.012);float h0=H(p);
 vec3 N=normalize(vec3(-(H(p+vec2(e,0))-h0)/e*f*.55,1.,-(H(p+vec2(0,e))-h0)/e*f*.55));vec3 E=normalize(cameraPosition-w);
 float fr=.03+.97*pow(1.-max(dot(N,E),0.),4.2);vec3 R=reflect(-E,N);vec3 sk=mix(b,a,pow(clamp(R.y*1.3,0.,1.),.6));
 vec3 c=mix(d*(.75+h0*.28),sk*.86,clamp(fr,0.,.9));
 c+=vec3(1.,.85,.6)*pow(max(dot(R,s),0.),180.)*1.5*f;
 float hx=clamp(p.x/11.4,-1.,1.);float hw=3.15*pow(max(1.-pow(abs(hx),2.6),0.),.72);if(p.x<0.)hw=max(hw,1.1*step(-11.,p.x));
 float ed=length(vec2(max(abs(p.x)-10.6,0.),max(abs(p.y)-hw,0.)));
 c*=mix(.5,1.,smoothstep(0.,6.5,ed+max(0.,-p.y-hw)*.3));
 float fo=smoothstep(.75,.0,ed+n(p*2.2+t*.5)*.75)*(.35+.65*n(p*5.+t*.4));c=mix(c,vec3(.86,.9,.88),fo*.75);
 c=mix(c,b,smoothstep(40.,430.,D));gl_FragColor=vec4(c,max(o,fo*.8)*mix(1.,.0,smoothstep(480.,545.,length(p))));${end}}`}));
sea.renderOrder=2;scene.add(sea);

const{ship,meshes,spots,tris}=buildShip();scene.add(ship);renderer.shadowMap.needsUpdate=true;
const ctl=new OrbitControls(cam,renderer.domElement);Object.assign(ctl,{enableDamping:true,dampingFactor:.07,enablePan:false,minDistance:7,maxDistance:130,maxPolarAngle:1.53,rotateSpeed:.7,autoRotateSpeed:-.5});
ctl.target.set(...HOME.t);

/* ---------- antarmuka ---------- */
const nav=$('#list'),pins=$('#pins'),card=$('#card'),app=$('#app');let cur=-1,fly=null,off=[0,0],wide=true,clear=0;
PARTS.forEach((p,i)=>{const b=document.createElement('button');b.innerHTML=`<i>${i+1}</i><span>${p.n}</span>`;b.onclick=()=>pick(i);nav.append(b);
  const q=document.createElement('button');q.className='pin';q.textContent=i+1;q.setAttribute('aria-label',p.n);q.onclick=()=>pick(i);pins.append(q);p.el=q;p.pos=spots[p.k]});
const fit=()=>{const a=cam.aspect*(wide?.8:1);return Math.max(1,(cur<0?.95:1.12)/a)};
function go(p,t){const T=new THREE.Vector3(...t),P=new THREE.Vector3(...p).sub(T).multiplyScalar(fit()).add(T);if(p[1]>0)P.y=Math.max(P.y,.8);
  if(still){cam.position.copy(P);ctl.target.copy(T);fly=null;return}
  const s0=new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)),s1=new THREE.Spherical().setFromVector3(P.clone().sub(T));let d=s1.theta-s0.theta;d-=Math.round(d/(2*Math.PI))*2*Math.PI;s1.theta=s0.theta+d;fly={u:0,s0,s1,t0:ctl.target.clone(),t1:T}}
function pick(i){cur=i;const p=PARTS[i];spin(false);ctl.maxPolarAngle=p.under?1.75:1.53;app.classList.add('open');
  $('#num').textContent=i+1;$('#name').textContent=p.n;$('#alt').textContent=p.a;$('#fn').textContent=p.f;$('#ev').textContent=p.e==='Kuat'?'Bukti kuat':'Interpretasi';$('#ev').className=p.e==='Kuat'?'ok':'';$('#why').textContent=p.c;card.scrollTop=0;
  PARTS.forEach((q,j)=>q.el.classList.toggle('on',j===i));go(p.cam,p.t)}
function home(){cur=-1;app.classList.remove('open');PARTS.forEach(q=>q.el.classList.remove('on'));go(HOME.p,HOME.t);ctl.maxPolarAngle=1.53}
function spin(v){ctl.autoRotate=v;$('#spin').setAttribute('aria-pressed',v)}
$('#prev').onclick=()=>pick((cur+7)%8);$('#next').onclick=()=>pick((cur+1)%8);$('#close').onclick=home;$('#reset').onclick=()=>{spin(false);home()};
$('#spin').onclick=()=>spin(!ctl.autoRotate);$('#about').onclick=()=>{$('#info').showModal();$('#info').scrollTop=0};$('#ok').onclick=()=>$('#info').close();$('#info').onclick=e=>{if(e.target===$('#info'))$('#info').close()};
addEventListener('keydown',e=>{if($('#info').open)return;if(e.key==='ArrowRight')pick((cur+1)%8);if(e.key==='ArrowLeft')pick((cur+8-(cur<0?0:1))%8);if(e.key==='Escape')home()});
ctl.addEventListener('start',()=>{fly=null;spin(false)});
let W=1,Hh=1;function size(){const r=app.getBoundingClientRect();W=r.width;Hh=r.height;wide=W>=820&&W>Hh;app.classList.toggle('wide',wide);renderer.setSize(W,Hh,false);cam.aspect=W/Hh;cam.updateProjectionMatrix()}
addEventListener('resize',()=>{size();const q=cur<0?HOME:{p:PARTS[cur].cam,t:PARTS[cur].t};go(q.p,q.t)});
const ray=new THREE.Raycaster(),blockers=[meshes.hull,meshes.sail,meshes.deck],v=new THREE.Vector3();let fr=0;
function place(force){PARTS.forEach((p,i)=>{v.copy(p.pos).project(cam);p.el.style.transform=`translate(${((v.x*.5+.5)*W).toFixed(1)}px,${((-v.y*.5+.5)*Hh).toFixed(1)}px)`;
  if(force||fr%64===i*8){v.copy(p.pos).sub(cam.position);const d=v.length();ray.set(cam.position,v.normalize());ray.far=d-.6;const sub=p.pos.y<-1&&clear<.5;p.el.classList.toggle('dim',sub||ray.intersectObjects(blockers,false).length>0)}})}
const clock=new THREE.Clock();let acc=0,cnt=0;
function step(dt){fr++;
  if(fly){fly.u=Math.min(1,fly.u+dt/1.5);const k=fly.u<.5?4*fly.u**3:1-(-2*fly.u+2)**3/2;const s=new THREE.Spherical(THREE.MathUtils.lerp(fly.s0.radius,fly.s1.radius,k),THREE.MathUtils.lerp(fly.s0.phi,fly.s1.phi,k),THREE.MathUtils.lerp(fly.s0.theta,fly.s1.theta,k));ctl.target.lerpVectors(fly.t0,fly.t1,k);cam.position.setFromSpherical(s).add(ctl.target);if(fly.u>=1)fly=null}
  ctl.update();
  const under=cur>=0&&PARTS[cur].under?1:0;const e=still?1:1-Math.exp(-dt*4);clear+=(under-clear)*e;sea.material.uniforms.o.value=1-.86*clear;sky.material.uniforms.w.value=clear;
  if(!still){sea.material.uniforms.t.value+=dt;sea.position.y=.1*Math.sin(sea.material.uniforms.t.value*.7)}
  const pr=$(wide?'#side':'#card'),ox=wide?pr.offsetWidth/2:0,oy=wide?0:(cur>=0?card.offsetHeight/2-20:16);off[0]+=(ox-off[0])*e;off[1]+=(oy-off[1])*e;cam.setViewOffset(W,Hh,off[0],off[1],W,Hh);
  renderer.render(scene,cam);place()}
function loop(){const raw=clock.getDelta();step(Math.min(raw,.05));acc+=raw;if(++cnt===45){if(acc/cnt>.036&&dpr>.75){dpr=Math.max(.75,dpr*.8);renderer.setPixelRatio(dpr);size()}acc=cnt=0}}
size();{const T=new THREE.Vector3(...HOME.t);cam.position.set(...HOME.p).sub(T).multiplyScalar(fit()).add(T)}
off=[wide?$('#side').offsetWidth/2:0,wide?0:16];step(0);place(true);$('#load').remove();
if(location.hash==='#uji')window.T={pick,home,step,place,tris,calls:()=>renderer.info.render.calls,look:(p,t)=>{fly=null;cam.position.set(...p);ctl.target.set(...t);step(0)},PARTS};
else renderer.setAnimationLoop(loop);

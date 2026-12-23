import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const V=(x,y,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(a,l=0,h=1)=>Math.min(h,Math.max(l,a));
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};

/* ---------- garis lambung (1 unit = 1 meter, +X haluan) ---------- */
const BT=[[0,.50],[.15,.78],[.35,.96],[.5,1],[.65,.95],[.8,.72],[.9,.45],[.96,.22],[1,.03]];
const bCurve=new THREE.SplineCurve(BT.map(p=>new THREE.Vector2(...p)));
const bPts=bCurve.getPoints(300);
const beam=t=>{for(let i=1;i<bPts.length;i++)if(bPts[i].x>=t){const a=bPts[i-1],b=bPts[i];return mix(a.y,b.y,(t-a.x)/((b.x-a.x)||1))}return .03};
export const sheer=t=>t>.45?2.2+1.5*((t-.45)/.55)**2:2.2+.9*((.45-t)/.45)**2;
const KEEL=-2.95;
const sternX=v=>mix(-10.3,-11.9,v), stemX=v=>6.6+5.2*Math.sin(clamp(v,0,1.2)*Math.PI/2);
const vOf=(t,y)=>(y-KEEL)/(sheer(t)-KEEL);
const X=(t,v)=>mix(sternX(v),stemX(v),t);
function half(t,v){
  v=clamp(v);
  let mid=Math.pow(1-Math.pow(1-v,2.6),.62); mid*=1-.07*ss(.72,1,v);
  const st=v<.3?.05:.05+.95*Math.pow((v-.3)/.7,.6);
  const bw=Math.pow(v,.95);
  let s=mix(st,mid,ss(0,.42,t)); s=mix(s,bw,ss(.55,1,t));
  return Math.max(.09,3.3*beam(t)*s);
}
const tOf=(x,v)=>(x-sternX(v))/(stemX(v)-sternX(v));

/* ---------- tekstur kayu dan kain ---------- */
function canvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function tex(c,srgb=true){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t}
function planks(rows,h0,s0,l0,seams=true){
  const W=1024,H=512,col=document.createElement('canvas'),bmp=document.createElement('canvas');
  col.width=bmp.width=W;col.height=bmp.height=H;const g=col.getContext('2d'),b=bmp.getContext('2d');const rh=H/rows;
  for(let r=0;r<rows;r++){
    const y=r*rh,cut=[0,(r*.37%1)*W,((r*.37+.52)%1)*W].sort((a,b)=>a-b);
    for(let k=0;k<3;k++){const x0=cut[k],x1=k<2?cut[k+1]:W;const l=l0+(rnd()-.5)*9;
      g.fillStyle=`hsl(${h0+(rnd()-.5)*5} ${s0}% ${l}%)`;g.fillRect(x0,y,x1-x0,rh);b.fillStyle='#bbb';b.fillRect(x0,y,x1-x0,rh)}
    for(let i=0;i<46;i++){const yy=y+rnd()*rh,x=rnd()*W,len=80+rnd()*420,a=.05+rnd()*.16;
      for(const c of [g,b]){c.strokeStyle=rnd()>.3?`rgba(30,16,6,${a})`:`rgba(255,235,200,${a*.5})`;c.lineWidth=.6+rnd()*1.3;c.beginPath();c.moveTo(x,yy);c.bezierCurveTo(x+len*.3,yy+rnd()*4-2,x+len*.6,yy+rnd()*4-2,x+len,yy);c.stroke()}}
    if(seams){for(const [c,s] of [[g,'rgba(24,13,6,.75)'],[b,'#222']]){c.fillStyle=s;c.fillRect(0,y,W,2.2);
      for(const x of cut.slice(1)){c.fillRect(x,y,2,rh)}
      c.fillStyle=c===g?'rgba(24,13,6,.55)':'#555';for(const x of cut.slice(1))for(const d of[-9,9])for(const e of[.28,.72]){c.beginPath();c.arc(x+d,y+rh*e,1.7,0,7);c.fill()}}}
  }
  return{map:tex(col),bumpMap:tex(bmp,false)}
}
const sailTex=()=>tex(canvas(1024,1024,(g,W,H)=>{
  g.fillStyle='#e9dcc0';g.fillRect(0,0,W,H);
  for(let i=0;i<2600;i++){g.fillStyle=`rgba(${rnd()>.5?'120,95,60':'255,250,235'},${rnd()*.05})`;g.fillRect(rnd()*W,rnd()*H,30+rnd()*160,1)}
  for(let i=0;i<2600;i++){g.fillStyle=`rgba(${rnd()>.5?'120,95,60':'255,250,235'},${rnd()*.05})`;g.fillRect(rnd()*W,rnd()*H,1,30+rnd()*160)}
  for(let i=0;i<14;i++){const x=rnd()*W,y=rnd()*H,r=60+rnd()*170,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(130,100,60,.10)');q.addColorStop(1,'rgba(130,100,60,0)');g.fillStyle=q;g.fillRect(0,0,W,H)}
}));

/* ---------- pembentuk geometri ---------- */
function grid(nu,nv,fn,uvfn,colfn){
  const p=[],uv=[],c=[],ix=[];
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const a=fn(i/nu,j/nv);p.push(a.x,a.y,a.z);const q=uvfn?uvfn(i/nu,j/nv,a):[i/nu,j/nv];uv.push(q[0],q[1]);const k=colfn?colfn(a):[1,1,1];c.push(...k)}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;ix.push(a,b,a+1,b,b+1,a+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();return g}
function flip(g){const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t}g.computeVertexNormals();return g}
/* batang meruncing sepanjang titik-titik */
function spar(pts,r,seg=8,uvs=.25){
  if(typeof r==='number'){const k=r;r=()=>k}
  const n=pts.length-1,cv=n>1?new THREE.CatmullRomCurve3(pts):new THREE.LineCurve3(pts[0],pts[1]);const N=n>1?Math.max(12,n*3):4;
  const L=cv.getLength();const g=[];
  const up=Math.abs(cv.getTangent(0).y)>.95?V(1,0,0):V(0,1,0);
  const s=grid(N,seg,(u,v)=>{const p=cv.getPoint(u),t=cv.getTangent(u),a=V(0,0,0).crossVectors(t,up).normalize(),b=V(0,0,0).crossVectors(a,t);const q=v*Math.PI*2,R=r(u);return p.addScaledVector(a,Math.cos(q)*R).addScaledVector(b,Math.sin(q)*R)},(u,v)=>[u*L*uvs,v*.4]);
  g.push(s);
  if(seg>4)for(const u of[0,1]){const c=new THREE.CircleGeometry(Math.max(r(u),.001),seg);c.lookAt(cv.getTangent(u).multiplyScalar(u?1:-1));const p=cv.getPoint(u);c.translate(p.x,p.y,p.z);g.push(col(c))}
  return mergeGeometries(g.map(plain))}
function col(g,k=[1,1,1]){const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(k,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
function plain(g){if(!g.attributes.color)col(g);return g.index?g.toNonIndexed():g}
function box(w,h,d,x,y,z,ry=0,rz=0,k){const g=new THREE.BoxGeometry(w,h,d);const uv=g.attributes.uv,p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<uv.count;i++){const lx=w>=d;const a=lx?p.getX(i):p.getZ(i),b=Math.abs(n.getY(i))>.5?(lx?p.getZ(i):p.getX(i)):p.getY(i);uv.setXY(i,a*.2,b*.35)}g.rotateZ(rz);g.rotateY(ry);g.translate(x,y,z);return col(g,k)}
/* balok lengkung pada bidang tengah kapal */
function rib(pts,w,h){const n=pts.length-1;const at=(i,a)=>{const p=pts[i],q=pts[Math.min(n,i+1)],o=pts[Math.max(0,i-1)];const t=q.clone().sub(o).normalize(),m=V(-t.y,t.x);const c=[[1,1],[1,-1],[-1,-1],[-1,1],[1,1]][a];return V(p.x+m.x*h/2*c[0],p.y+m.y*h/2*c[0],c[1]*w/2)};
  const g=grid(n,4,(u,v)=>at(Math.round(u*n),Math.round(v*4)),(u,v)=>[u*n*.12,v*.3]).toNonIndexed();g.computeVertexNormals();return g}

export function buildShip(){
  const ship=new THREE.Group();
  const hullT=planks(9,26,31,31),deckT=planks(11,34,27,55),beamT=planks(4,24,38,27,false),mastT=planks(3,31,32,42,false);
  const std=(o)=>new THREE.MeshStandardMaterial({roughness:.85,vertexColors:true,...o});
  const M={
    hull:std({...hullT,bumpScale:2.2,side:2,roughness:.78}),deck:std({...deckT,bumpScale:1.6,side:2,roughness:.92}),
    dark:std({...beamT,bumpScale:1.2,side:2}),spar:std({...mastT,bumpScale:1,side:2,roughness:.7}),
    rope:std({color:0x8d7450,roughness:1,side:2}),iron:std({color:0x2b2a2a,roughness:.55,metalness:.6}),
    sail:std({map:sailTex(),roughness:1,side:2,emissive:0x5a4a33,emissiveIntensity:.35})};
  const bag={};const add=(m,...g)=>{(bag[m]??=[]).push(...g.map(plain))};

  /* lambung */
  const tar=a=>{const k=ss(-.1,.95,a.y),n=.94+.06*Math.sin(a.x*3.1+a.y*5);return[mix(.34,1,k)*n,mix(.33,1,k)*n,mix(.36,1,k)*n]};
  const skin=(s,off=0,v0=0,v1=1,t0=0,t1=1)=>grid(110,v0?6:34,(u,w)=>{const t=mix(t0,t1,u),v=mix(v0,v1,w);return V(X(t,v),mix(KEEL,sheer(t),v),s*Math.max(.02,half(t,v)-off))},(u,w,a)=>[a.x/9,mix(v0,v1,w)*2.2],tar);
  add('hull',skin(1),flip(skin(-1)));
  add('hull',flip(skin(1,.14,.7,1)),skin(-1,.14,.7,1));
  /* panel buritan */
  add('hull',grid(8,20,(u,w)=>{const v=w;return V(sternX(v),mix(KEEL,sheer(0),v),mix(-1,1,u)*half(0,v))},(u,w,a)=>[a.z/9+.3,w*2.2],tar));
  /* lunas, linggi haluan, linggi buritan */
  const stem=[];for(let i=0;i<=16;i++){const v=i/16*1.1;stem.push(V(stemX(v)+.05,mix(KEEL,sheer(1),v)))}
  add('dark',rib([V(-10.5,KEEL-.17),V(-4,KEEL-.17),V(2,KEEL-.17),V(6.4,KEEL-.17)],.34,.42),rib([V(6.2,KEEL-.17),...stem],.32,.42),rib([V(-10.4,KEEL-.3),V(-11.98,sheer(0)+.1)],.3,.34));
  /* pengeret (wales) dan papan bibir */
  const line=(s,vf,o,t0=0,t1=1,n=60)=>{const r=[];for(let i=0;i<=n;i++){const t=mix(t0,t1,i/n),v=vf(t);r.push(V(X(t,v),mix(KEEL,sheer(t),v),s*(half(t,v)+o)))}return r};
  const strip=(P,w,h)=>grid(P.length-1,4,(u,q)=>{const p=P[Math.round(u*(P.length-1))],s=Math.sign(p.z)||1;const c=[[1,1],[1,-1],[-1,-1],[-1,1],[1,1]][Math.round(q*4)];return V(p.x,p.y+c[0]*h/2,p.z+s*c[1]*w/2)},(u,q,a)=>[a.x/7,q*.3]);
  for(const s of[1,-1]){for(const[v,w,h]of[[.985,.32,.13],[.86,.16,.2],[.73,.15,.2]])add('dark',strip(line(s,()=>v,v>.95?-.06:.03,0,.995),w,h));
    /* rusuk luar tegak pendek */
    for(let i=0;i<15;i++){const t=.3+i*.045;const P=[];for(let k=0;k<=5;k++){const v=mix(.71,.98,k/5);P.push(V(X(t,v),mix(KEEL,sheer(t),v),s*(half(t,v)+.05)))}add('dark',spar(P,.065,5))}}

  /* geladak utama */
  const dH=t=>sheer(t)-.95;
  const deck=(t0,t1,h,inset,vv)=>grid(60,8,(u,w)=>{const t=mix(t0,t1,u),y=h(t),v=vv??vOf(t,y),k=mix(-1,1,w);return V(X(t,v),y+.09*(1-k*k),k*Math.max(.02,half(t,v)-inset))},(u,w,a)=>[a.x/7,a.z/3.3]);
  add('deck',flip(deck(.0,.985,dH,.1)));

  /* bangunan buritan satu tingkat */
  const T1=.27,cH=1.05,wall=1.5;const top=t=>sheer(t)+wall;
  const cs=(t,y,s,o=0)=>{const k=(y-sheer(t))/wall;return V(X(t,1)-(1-t/T1)*.32*k,y,s*(half(t,1)-.08*k+o))};
  for(const s of[1,-1]){const f=(o)=>grid(24,5,(u,w)=>{const t=u*T1;return cs(t,mix(sheer(t),sheer(t)+wall,w),s,o)},(u,w,a)=>[a.x/9+.2,w*.62+.1]);
    add('hull',s>0?f(0):flip(f(0)),s>0?flip(f(-.12)):f(-.12));
    const P=[];for(let i=0;i<=14;i++)P.push(cs(i/14*T1,top(i/14*T1)+.03,s,-.05));add('dark',strip(P,.26,.12));
    const Q=[];for(let i=0;i<=14;i++)Q.push(cs(i/14*T1,sheer(i/14*T1)+cH-.02,s,.03));add('dark',strip(Q,.12,.16));
  }
  add('hull',grid(8,5,(u,w)=>{const a=cs(0,mix(sheer(0),sheer(0)+wall-.35,w),1);return V(a.x,a.y,a.z*mix(-1,1,u))},(u,w,a)=>[a.z/9+.3,w*.6+.1]));
  {const a=cs(0,sheer(0)+wall-.33,1);add('dark',box(.24,.12,a.z*2+.1,a.x,a.y,0));for(const y of[sheer(0)+.02,sheer(0)-.85]){const w=half(0,clamp(vOf(0,y)));add('dark',box(.16,.18,w*2+.12,sternX(vOf(0,y))-.05,y,0))}}
  const qd=t=>sheer(t)+cH-.05;
  add('deck',flip(grid(24,8,(u,w)=>{const t=u*T1,a=cs(t,qd(t),1,-.08),k=mix(-1,1,w);return V(a.x,a.y+.07*(1-k*k),a.z*k)},(u,w,a)=>[a.x/7+.4,a.z/3.3])));
  /* sekat depan bangunan buritan, pintu, tangga, pagar */
  const fx=X(T1,1),fy0=dH(T1)-.02,fy1=qd(T1)+.04,fw=half(T1,1)-.1;
  add('hull',grid(10,4,(u,w)=>{const y=mix(fy0,fy1,w);return V(fx-.02,y,mix(-1,1,u)*Math.min(fw,half(T1,vOf(T1,Math.min(y,sheer(T1))))-.08))},(u,w,a)=>[a.y/6,a.z/3.6]));
  add('dark',box(.18,.2,fw*2+.05,fx+.04,fy1,0));
  add('dark',box(.06,1.6,.86,fx+.03,fy0+.82,.75,0,0,[.62,.6,.6]),box(.1,.12,1.1,fx+.05,fy0+1.66,.75),box(.1,1.65,.1,fx+.05,fy0+.82,.25),box(.1,1.65,.1,fx+.05,fy0+.82,1.25));
  add('iron',box(.03,.05,.5,fx+.08,fy0+1.25,.62),box(.03,.05,.5,fx+.08,fy0+.45,.62));
  {const lz=-1.15,x0=fx+.95,x1=fx+.12;for(const z of[lz-.32,lz+.32])add('dark',spar([V(x0,fy0,z),V(x1,fy1+.1,z)],.05,5));for(let i=1;i<7;i++){const k=i/7;add('deck',box(.2,.05,.64,mix(x0,x1,k),mix(fy0,fy1,k),lz))}}
  for(let i=0;i<=8;i++){const z=mix(-fw+.05,fw-.05,i/8);if(i===2)continue;add('dark',spar([V(fx,fy1,z),V(fx,fy1+.62,z)],.045,6))}
  add('dark',box(.1,.09,fw-.95+1.05,fx,fy1+.64,(fw-.05-.75)/2+.05),box(.1,.09,.55,fx,fy1+.64,-fw+.32));

  /* kemudi dan tuasnya */
  const px=y=>-10.4+(y-(KEEL-.3))*(-1.58/(sheer(0)+.1-KEEL+.3));
  {const s=new THREE.Shape(),y0=KEEL-.25,y1=1.2,y2=4.95;s.moveTo(px(y0)-.2,y0);s.lineTo(px(y1)-.2,y1);s.lineTo(px(y2)-.2,y2);s.lineTo(px(y2)-.52,y2);s.lineTo(px(y1)-.62,y1);s.bezierCurveTo(px(.4)-1.0,.5,px(-1)-1.5,-1,px(y0)-1.55,y0+.12);s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:.2,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1});g.translate(0,0,-.1);const uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getY(i)*.16,p.getX(i)*.3);col(g);const c=g.attributes.color;for(let i=0;i<c.count;i++){const k=tar({x:p.getX(i),y:p.getY(i)});c.setXYZ(i,...k)}add('hull',g);
    for(const y of[-2.4,-1,.5,2])add('iron',box(y<0?1.25:.75,.1,.27,px(y)-(y<0?.35:.15),y,0,0,-.0));
    add('spar',spar([V(px(4.8)-.62,4.72,0),V(-11,4.98,0),V(-9.5,5.02,0)],u=>mix(.115,.06,u),8))}

  /* tiang, andang, layar */
  const ropes=(a,b,r=.032,sag=0)=>add('rope',spar(sag?[a,a.clone().lerp(b,.5).add(V(0,-sag,0)),b]:[a,b],r,4));
  const rigs={};
  function rig(o){
    const d=V(-Math.cos(o.ang),Math.sin(o.ang)),n=V(-Math.sin(o.ang),-Math.cos(o.ang));
    const cy=Math.cos(o.yaw),sy=Math.sin(o.yaw);
    const turn=p=>{const x=p.x-o.x,z=p.z;return V(o.x+x*cy,p.y,-x*sy+z+.36)};
    const at=(s,h,z=0)=>turn(V(o.tack.x+d.x*s+n.x*h,o.tack.y+d.y*s+n.y*h,z));
    /* tiang */
    add('spar',spar([V(o.x,o.y0,0),V(o.x,o.top,0)],u=>mix(o.r,o.r*.55,u),12));
    add('dark',spar([V(o.x,o.top-.05,0),V(o.x,o.top+.16,0)],o.r*.85,10));
    const ce=new THREE.CylinderGeometry(o.r*1.35,o.r*1.6,.22,12);ce.translate(o.x,o.y0+.1,0);add('dark',ce);
    for(let i=1;i<5;i++){const y=mix(o.y0,o.top,i/5.6);add('rope',spar([V(o.x,y-.12,0),V(o.x,y+.12,0)],mix(o.r,o.r*.55,i/5.6)+.025,10))}
    /* andang: melengkung halus, menebal di tengah */
    const Y=[];for(let i=0;i<=10;i++){const u=i/10,s=mix(-o.pre,o.yard-o.pre,u);Y.push(at(s,-.13+.5*Math.pow(2*u-1,2)-.5*Math.pow(2*clamp(o.pre/o.yard)-1,2)*0,0))}
    const yr=u=>o.yr*(.42+.58*Math.sin(Math.PI*clamp(u,.02,.98)));add('spar',spar(Y,yr,10));
    const yc=new THREE.CatmullRomCurve3(Y);
    for(const u of[.36,.41,.46,.51,.56,.61]){const a=yc.getPoint(u-.004),b=yc.getPoint(u+.004);add('rope',spar([a,b],yr(u)+.03,10))}
    /* kain */
    const S=o.foot,N=26,bill=(a,b,c)=>o.bil*(20*a*b*c+1.1*c*(1-c)*(a+b));
    const yo=s=>.5*Math.pow(2*(s+o.pre)/o.yard-1,2)+.05;
    const P=(i,j)=>{const c=i/N,k=i===N?0:j/(N-i);const a=(1-c)*(1-k),b=(1-c)*k;const s=b*S+c*o.cs,h=c*o.h;return{p:at(s,h+yo(s)*(1-c),bill(a,b,c)+c*o.lee),uv:[s/S*1,h/S*1]}};
    const pos=[],uv=[],ix=[],id=[];let q=0;for(let i=0;i<=N;i++){id.push([]);for(let j=0;j<=N-i;j++){const r=P(i,j);pos.push(...r.p.toArray());uv.push(...r.uv);id[i].push(q++)}}
    for(let i=0;i<N;i++)for(let j=0;j<N-i;j++){ix.push(id[i][j],id[i][j+1],id[i+1][j]);if(j<N-i-1)ix.push(id[i][j+1],id[i+1][j+1],id[i+1][j])}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();add('sail',g);
    /* jahitan panel sejajar sisi belakang, tali tepi, ikatan ke andang */
    const cont=(c,k)=>{const a=(1-c)*(1-k),b=(1-c)*k,s=b*S+c*o.cs;return at(s,c*o.h+yo(s)*(1-c),bill(a,b,c)+c*o.lee)};
    const seams=o.seams;for(let m=1;m<seams;m++){const f=m/seams,L=[];for(let i=0;i<=12;i++){const c=(i/12)*f,b=f-c,a=1-f;const s=b*S+c*o.cs;L.push(at(s,c*o.h+yo(s)*(1-c),bill(a,b,c)+c*o.lee))}add('seam',spar(L,.022,4))}
    const e1=[],e2=[];for(let i=0;i<=14;i++){e1.push(cont(i/14*.999,0));e2.push(cont(i/14*.999,1))}add('rope',spar(e1,.04,5),spar(e2,.04,5));
    for(let s=.3;s<S;s+=.85){const u=(s+o.pre)/o.yard,p=yc.getPoint(clamp(u)),w=yr(u)+.03,t=yc.getTangent(clamp(u));add('rope',spar([p.clone().addScaledVector(t,-.025),p.clone().addScaledVector(t,.025)],w,7));ropes(p,at(s,yo(s)+.05),.018)}
    /* pengikat andang ke tiang */
    const cr=(o.tack.x-o.x)/-d.x, crs=turn(V(o.x,o.tack.y+d.y*cr,0));
    for(const dy of[-.14,0,.14]){const r=new THREE.TorusGeometry(.36,.045,5,16);r.rotateX(Math.PI/2+.15);r.translate(o.x,crs.y+dy,.17);add('rope',r)}
    /* tali pengangkat andang */
    ropes(crs.clone().setZ(.1),V(o.x-.1,o.top-.1,.12),.04);ropes(V(o.x-.12,o.top-.1,-.12),V(o.x-1.1,o.y0+.1,-.5),.035);
    const bl=new THREE.SphereGeometry(.15,8,6);bl.scale(.8,1.2,.7);bl.translate(o.x-1.05,o.y0+.5,-.48);add('dark',bl);
    rigs[o.id]={clew:at(o.cs,o.h,o.lee),tack:at(0,yo(0)),low:Y[0],peak:Y[10],yc,mid:cont(.33,.5),cross:crs};
  }
  rig({id:'main',x:1.7,y0:dH(.56),top:16,r:.3,ang:50*Math.PI/180,yaw:.14,tack:V(10.7,4.6),pre:.7,yard:26,yr:.2,foot:24.2,h:12.8,cs:10.5,bil:1.0,lee:1.5,seams:15});
  rig({id:'miz',x:-7.1,y0:qd(.2),top:13.2,r:.22,ang:52*Math.PI/180,yaw:.1,tack:V(-2.95,6.7),pre:.6,yard:20,yr:.15,foot:18.4,h:8.7,cs:5.3,bil:.7,lee:.5,seams:12});
  const R=rigs;
  /* tali kerja: tack, sheet, pengendali ujung andang */
  ropes(R.main.low,V(11.3,sheer(.97)+.05,-.35),.035);ropes(R.main.low,V(9.7,sheer(.9)+.02,-half(.9,1)+.05),.03);
  ropes(R.main.clew,V(-6.1,sheer(.24)+wall,half(.24,1)-.05),.04);
  /* galah buritan untuk sheet belakang */
  add('spar',spar([V(-10.6,sheer(0)+cH+.12,.75),V(-14.6,sheer(0)+wall+.25,.75)],u=>mix(.11,.06,u),8));
  ropes(R.miz.clew,V(-14.5,sheer(0)+wall+.27,.75),.035);ropes(R.miz.low,V(-5.4,fy1+.6,-1.0),.03);
  for(const s of[1,-1]){ropes(R.miz.yc.getPoint(.93),V(-11.7,sheer(0)+wall,s*1.45),.024,.5)}
  ropes(R.main.yc.getPoint(.9),V(-8.6,sheer(.13)+wall,-half(.13,1)+.1),.026,.6);
  /* tali penopang tiang, sisi atas angin (-Z); sisi bawah angin dikendurkan */
  const shroud=(bx,t0,n,step,yt,yf,zf)=>{const F=[];for(let i=0;i<n;i++){const f=V(bx+i*step,yf(bx+i*step),zf(bx+i*step)),h=yt;F.push([f,h]);ropes(f.clone().lerp(h,.055),h,.036);for(const k of[0,.055]){const q=f.clone().lerp(h,k);const b=new THREE.SphereGeometry(.12,8,6);b.scale(1,1,.55);b.translate(q.x,q.y,q.z);add('dark',b)}for(const e of[-.05,0,.05])ropes(f.clone().add(V(e,0,0)),f.clone().lerp(h,.055).add(V(e,0,0)),.013)}return F};
  const tt=x=>tOf(x,1);
  const F=shroud(-1.2,0,5,.8,V(1.7,14.6,-.2),x=>sheer(tt(x))+.12,x=>-half(tt(x),1)-.17);
  add('dark',box(4,.1,.34,.4,sheer(.5)-.02,-3.3));
  for(let k=1;k<11;k++){const y=k/13;ropes(F[0][0].clone().lerp(F[0][1],y),F[4][0].clone().lerp(F[4][1],y),.018)}
  shroud(-8.4,0,3,.75,V(-7.1,12.2,-.15),x=>top(tt(x))+.1,x=>cs(tt(x),top(tt(x)),-1).z-.05);

  /* palka, tong, peti, gulungan tali, jangkar */
  {const x=-2.1,y=dH(.42)+.1;for(const z of[-.85,.85])add('dark',box(2.1,.3,.14,x,y+.12,z));for(const q of[-1,1])add('dark',box(.14,.3,1.8,x+q,y+.12,0));for(let i=0;i<9;i++)add('dark',box(.07,.06,1.6,x-.86+i*.215,y+.22,0,0,0,[1.25,1.2,1.1]));for(let i=0;i<8;i++)add('dark',box(1.9,.06,.07,x,y+.25,-.7+i*.2,0,0,[1.25,1.2,1.1]));add('dark',box(1.9,.02,1.6,x,y+.06,0,0,0,[.12,.1,.1]))}
  const barrel=(x,y,z,lie)=>{const pts=[];for(let i=0;i<=8;i++){const u=i/8;pts.push(new THREE.Vector2(.28+.09*Math.sin(Math.PI*u),u*.9))}const g=new THREE.LatheGeometry(pts,14);const cap=new THREE.CircleGeometry(.28,14);cap.rotateX(-Math.PI/2);cap.translate(0,.87,0);const h=[];for(const[u,r]of[[.1,.32],[.3,.365],[.7,.365],[.9,.32]]){const t=new THREE.CylinderGeometry(r,r,.05,14,1,true);t.translate(0,u*.9,0);h.push(t)}for(const q of[g,cap,...h]){if(lie){q.rotateX(Math.PI/2);q.translate(0,.36,-.45)}q.translate(x,y,z)}add('deck',col(g,[.72,.62,.5]),col(cap,[.8,.7,.6]));add('iron',...h)};
  const dy=x=>dH(tOf(x,.8))+.04;
  barrel(3.6,dy(3.6),2.1);barrel(4.4,dy(4.4),1.95);barrel(4.0,dy(4)+.02,1.35);barrel(-4.4,dy(-4.4),1.9);
  add('dark',box(1,.5,.55,4.6,dy(4.6)+.27,-1.9,.12,0,[1.3,1.2,1.1]),box(1.06,.1,.6,4.6,dy(4.6)+.56,-1.9,.12));add('iron',box(.06,.6,.62,4.3,dy(4.6)+.3,-1.94,.12),box(.06,.6,.62,4.9,dy(4.6)+.3,-1.86,.12));
  const coil=(x,y,z,r)=>{for(let i=0;i<4;i++){const g=new THREE.TorusGeometry(r-i*.02,.05,5,18);g.rotateX(Math.PI/2);g.translate(x,y+.05+i*.085,z);add('rope',g)}};
  coil(7.4,dy(7.4)+.04,.5,.42);coil(-3.9,dy(-3.9)+.03,-2,.3);
  /* geladak kecil di haluan */
  add('dark',box(.24,.26,2.5,8.4,sheer(.86)+.02,0),spar([V(8.4,sheer(.86)-.95,0),V(8.4,sheer(.86)+.45,0)],.13,8));
  /* jangkar tergantung di haluan kiri dan kanan */
  for(const s of[1,-1]){const x=8.2,v=1,z=s*(half(tOf(x,v),v)+.22),yT=sheer(.86)+.05;add('dark',spar([V(x,yT+.15,s*.9),V(x,yT+.2,z+s*.35)],.1,6));const c=V(x,yT-2.05,z+s*.05);
    add('iron',spar([c,V(x,yT-.3,z+s*.22)],.055,7));const A=[];for(let i=0;i<=8;i++){const a=mix(-1.15,1.15,i/8);A.push(V(c.x+Math.sin(a)*.78,c.y+.78-Math.cos(a)*.78,c.z))}add('iron',spar(A,u=>mix(.03,.075,Math.sin(u*Math.PI)),6));
    for(const q of[-1,1]){const g=new THREE.ConeGeometry(.15,.32,4);g.rotateZ(q*.35);g.translate(c.x+q*.72,c.y+.55,c.z);add('iron',g)}
    add('dark',spar([V(x-.05,yT-.55,z+s*.2-.75),V(x-.05,yT-.55,z+s*.2+.75)].map((p,i)=>V(x+(i?.75:-.75),yT-.55,z+s*.2)),.085,6));const rg=new THREE.TorusGeometry(.12,.025,5,12);rg.translate(x,yT-.2,z+s*.22);add('iron',rg);ropes(V(x,yT-.1,z+s*.22),V(x,yT+.15,z+s*.3),.04)}

  M.seam=std({color:0xb09a72,roughness:1,side:2});
  const meshes={};for(const k in bag){const list=bag[k].map(g=>{for(const a of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(a))g.deleteAttribute(a);return g});const m=new THREE.Mesh(mergeGeometries(list),M[k]);m.castShadow=k!=='seam';m.receiveShadow=true;m.name=k;ship.add(m);meshes[k]=m}
  const spots={sail:R.main.mid,yard:R.main.yc.getPoint(.32),deck:V(3.0,dy(3)+.15,-.3),castle:cs(.16,sheer(.16)+.75,-1,.03),rudder:V(-12.2,2.0,-.15),keel:V(-1,KEEL-.2,-.2),plank:(()=>{const v=.62,t=.62;return V(X(t,v),mix(KEEL,sheer(t),v),-half(t,v)-.05)})(),bow:V(stemX(.93)+.25,mix(KEEL,sheer(1),.93),0)};
  return{ship,meshes,spots,tris:Object.values(meshes).reduce((a,m)=>a+m.geometry.attributes.position.count/3,0)}
}

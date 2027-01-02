/* Taller de mallas: cada plano, dos triángulos. Las piezas se agrupan por material y por certeza. */
import * as T from 'three';
import {MET,MUR,CALCO,material} from './materia.js';
export * from './materia.js';
/* tira de losas: acera 1,15 m · albardilla 0,5 m · bordillo 0,35 m */
export const LOSA={acera:[.425,1],albar:[.175,.425],bord:[0,.175]};
/* ---- lotes ---- */
let lotes=new Map();
const P3=(v,x,y,z)=>{v.push(x,z,-y)};
function lote(k,c){const id=k+'|'+c;let l=lotes.get(id);if(!l)lotes.set(id,l={k,c,p:[],n:[],u:[],c4:[],v:[],m:[],i:[],nv:0});return l}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],uni=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
export const V={sub,cruz,uni,mas:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]};
/* cuadrilátero a,b,c,d en sentido antihorario visto desde fuera. uv en unidades de textura */
export function quad(k,c,a,b,cc,d,uv,col=[1,1,1],nor,vi){const l=lote(k,c),n=nor&&!Array.isArray(nor[0])?nor:uni(cruz(sub(b,a),sub(d,a)));[a,b,cc,d].forEach((p,i)=>{P3(l.p,...p);P3(l.n,...(nor&&Array.isArray(nor[0])?nor[i]:n));l.u.push(uv[i][0],uv[i][1]);const q=Array.isArray(col[0])?col[i]:col;l.c4.push(...q);l.v.push(vi?vi[i]:0)});const v=l.nv;l.i.push(v,v+1,v+2,v,v+2,v+3);l.nv+=4}
export function tri(k,c,a,b,d,uv,col=[1,1,1]){const l=lote(k,c),n=uni(cruz(sub(b,a),sub(d,a)));[a,b,d].forEach((p,i)=>{P3(l.p,...p);P3(l.n,...n);l.u.push(...uv[i]);l.c4.push(...col);l.v.push(0)});const v=l.nv;l.i.push(v,v+1,v+2);l.nv+=3}
/* malla indexada libre: vértices [x,y,z], normales, uv y triángulos */
export function libre(k,c,P,N,UVs,I,col=[1,1,1]){const l=lote(k,c),v=l.nv;P.forEach((p,i)=>{P3(l.p,...p);P3(l.n,...N[i]);l.u.push(...UVs[i]);l.c4.push(...col);l.v.push(0)});I.forEach(i=>l.i.push(v+i));l.nv+=P.length}
/* cara plana con huecos: contorno en coordenadas (s,t) del plano O + s·S + t·Tt */
export function cara(k,c,O,S,Tt,cont,hue,uvf,colf,mf){const l=lote(k,c),sh=cont.map(p=>new T.Vector2(...p)),ho=hue.map(h=>h.map(p=>new T.Vector2(...p)));if(T.ShapeUtils.area(sh)<0)sh.reverse();ho.forEach(h=>{if(T.ShapeUtils.area(h)>0)h.reverse()});
  const f=T.ShapeUtils.triangulateShape(sh,ho),A=sh.concat(...ho),n=uni(cruz(S,Tt)),v=l.nv;
  A.forEach(p=>{P3(l.p,O[0]+S[0]*p.x+Tt[0]*p.y,O[1]+S[1]*p.x+Tt[1]*p.y,O[2]+S[2]*p.x+Tt[2]*p.y);P3(l.n,...n);l.u.push(...uvf(p.x,p.y));l.c4.push(...(colf?colf(p.x,p.y):[1,1,1]));l.v.push(0);if(MUR.has(k)){while(l.m.length<(v+A.indexOf(p))*3)l.m.push(0,99,99);l.m.push(...(mf?mf(p.x,p.y):[0,99,99]))}});
  f.forEach(t=>l.i.push(v+t[0],v+t[1],v+t[2]));l.nv+=A.length}
/* caja alineada con los ejes; en la madera, la veta sigue siempre el largo de la pieza */
export function caja(k,c,x0,y0,z0,x1,y1,z1,col=[1,1,1],sin=''){const[,mu,mv]=MET(k),w=x1-x0,d=y1-y0,h=z1-z0,ve=k.startsWith('wood')?Math.max(w,d,h):-1,q=(a,b,cc,d,w,h)=>quad(k,c,a,b,cc,d,w===ve?[[0,0],[0,w/mv],[h/mu,w/mv],[h/mu,0]]:[[0,0],[w/mu,0],[w/mu,h/mv],[0,h/mv]],col);
  if(!sin.includes('S'))q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],w,h);if(!sin.includes('E'))q([x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1],d,h);if(!sin.includes('N'))q([x1,y1,z0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],w,h);if(!sin.includes('O'))q([x0,y1,z0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],d,h);
  if(!sin.includes('T'))q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],w,d);if(!sin.includes('B'))q([x0,y1,z0],[x1,y1,z0],[x1,y0,z0],[x0,y0,z0],w,d)}
export function cerrar(grupo,nombre){let t=0;for(const l of lotes.values()){if(!l.nv)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(l.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(l.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(l.u,2));g.setAttribute('color',new T.Float32BufferAttribute(l.c4,3));if(l.k=='veg')g.setAttribute('aV',new T.Float32BufferAttribute(l.v,1));if(MUR.has(l.k)){while(l.m.length<l.nv*3)l.m.push(0,99,99);g.setAttribute('aM',new T.Float32BufferAttribute(l.m,3))}g.setIndex(l.i);g.computeBoundingSphere();
  const m=new T.Mesh(g,material(l.k,l.c));m.castShadow=!CALCO.has(l.k)&&!['lapB','lapM','setts','slabs'].includes(l.k);m.receiveShadow=true;m.name=nombre+':'+l.k+l.c;grupo.add(m);t+=l.i.length/3;
  if(l.k=='veg'||l.k=='atlas'){m.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:material(l.k,l.c).map,alphaTest:.45,side:T.DoubleSide})}}
  lotes=new Map();return t}
/* azar repetible */
export function azar(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* recorte del atlas: x,y,ancho,alto en píxeles de 2048×1536 */
export const AT={cerrada:[0,0,256,512],cristal:[256,0,256,512],persiana:[512,0,256,512],balcon:[768,0,256,512],portal:[1024,0,256,512],tablas:[1280,0,256,512],reja:[1536,0,256,512],media:[1792,0,256,512],v4:[0,512,256,256],v4m:[256,512,256,256],hueco:[512,512,256,256],v2:[768,512,256,256],cerca:[1024,512,512,256],ropa:[1536,512,512,256],hierro:[0,768,512,256],madera:[512,768,512,256],fleco:[1024,770,512,36],toldo:[1536,768,512,256],galM:[0,1024,512,512],galB:[512,1024,512,512],canizo:[1024,1024,512,512],cochera:[1536,1024,512,512]};
export function auv(n,a=0,b=1,c=0,d=1){const[x,y,w,h]=AT[n],X=t=>(x+1+(w-2)*t)/2048,Y=t=>1-(y+h-1-(h-2)*t)/1536;return[[X(a),Y(c)],[X(b),Y(c)],[X(b),Y(d)],[X(a),Y(d)]]}
/* vegetación, en píxeles de 2048×2048 */
export const VG={sauce0:[0,0,341,1024],sauce1:[341,0,341,1024],sauce2:[682,0,342,1024],enea0:[1024,0,256,1024],enea1:[1280,0,256,1024],hierba:[1536,0,512,512],seca:[1536,512,512,512],hoja:[0,1024,512,512],hoja2:[0,1536,512,512],chopo:[512,1024,512,512],chopo2:[512,1536,512,512],olmo:[1024,1024,512,512],parra:[1024,1536,512,512],mata:[1536,1024,512,512],mata2:[1536,1536,512,512]};
export function vuv(n){const[x,y,w,h]=VG[n],X=[(x+2)/2048,(x+w-2)/2048],Y=[1-(y+h-2)/2048,1-(y+2)/2048];return[[X[0],Y[0]],[X[1],Y[0]],[X[1],Y[1]],[X[0],Y[1]]]}

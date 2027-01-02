/* Monta la escena completa y la devuelve con sus piezas a mano */
import * as T from 'three';
import * as M from './medidas.js';
import {U,quad,cerrar,tex,textura,bajar} from './malla.js';
import {puente,calles,casalicis,suelta} from './puente.js';
import {pueblo} from './pueblo.js';
import {barcas} from './barca.js';
import {cielo,terreno,agua,vegetacion,contacto,rocas,CIELO,SOLFOTO,avenida} from './rio.js';
/* lo que se descarga: fotos de color y mapas de datos. El orden es el que cuenta la barra de carga */
const COLOR=['faceS0','faceS1','faceN','ashlar','ashlar2','parap','slabs','setts','plaster','rubble','brick','roof','wood','wood2','piedra','atlas','choco','sign2','lapB','lapM','mancha','dirt','grass','canto','roca','bark','veg','cielo','c1','c3','c5','c6','c8','c10'],DATO=['onda','c2','c4','c7','c9','c11'];
const QUE={faceS0:'piedra',ashlar:'piedra',slabs:'losas',setts:'adoquines',plaster:'fachadas',roof:'tejas',wood:'madera',dirt:'orillas',bark:'arboles',cielo:'cielo',piedra:'casalicis',casalicis:'casalicis',gi:'luz'};
export async function mundo(renderer,{calidad=1,avance,pesos}={}){const esc=new T.Scene(),R={T,esc};
  /* ---- descarga con progreso real, byte a byte ---- */
  const car=calidad?'tx/':'txm/',L=[...COLOR.map(k=>[k,car+k+'.webp',{aniso:calidad?8:4}]),...DATO.map(k=>[k,car+k+'.webp',{lin:1,aniso:4}])],F=['data/casalicis.json','data/juntas.json','data/rocas.json','data/gi.json',...[0,1,2,3,4,5,6,7].map(i=>'data/gi'+i+'.webp')];
  const P=pesos||{},tot=[...L.map(l=>l[1]),...F].reduce((a,u)=>a+(P[u]||2e5),0);let hecho=0,que='';const suma=n=>{hecho+=n;avance&&avance(Math.min(1,hecho/tot)*.86,que)},D={};
  const cola=[...L.map(l=>async()=>{que=QUE[l[0]]||que;tex[l[0]]=await textura(l[1],{...l[2],av:suma})}),...F.map(u=>async()=>{const k=u.slice(5);try{const b=await bajar(u,suma);D[k]=u.endsWith('.json')?JSON.parse(await b.text()):b}catch(e){if(!k.startsWith('gi'))throw e}})];
  const obrero=async()=>{while(cola.length)await cola.shift()()};await Promise.all(Array.from({length:6},obrero));
  const paso=async(f,q)=>{avance&&avance(f,q);await new Promise(r=>setTimeout(r))};
  tex.cielo.wrapT=T.ClampToEdgeWrapping;tex.cielo.generateMipmaps=false;tex.cielo.minFilter=T.LinearFilter;tex.cielo.needsUpdate=true;U.piedra.value=tex.piedra;U.ladrillo.value=tex.brick;U.mancha.value=tex.mancha;
  await paso(.87,'luz');await luz(D['gi.json'],[0,1,2,3,4,5,6,7].map(i=>D['gi'+i+'.webp']));
  R.cielo=cielo();esc.add(R.cielo);
  R.sol=new T.DirectionalLight('#ffe9c6',3.3);R.sol.castShadow=true;const s=R.sol.shadow,n=calidad?4096:2048;s.mapSize.set(n,n);s.camera.left=-62;s.camera.right=62;s.camera.top=52;s.camera.bottom=-58;s.camera.near=10;s.camera.far=260;s.bias=-.0004;s.normalBias=.045;esc.add(R.sol,R.sol.target);esc.fog=new T.FogExp2('#d9d3c2',.00085);
  await paso(.88,'puente');const p=puente({juntas:D['juntas.json']});R.puente=p;esc.add(p.grupo);const c=calles();R.calles=c.g;R.tablero=c.tablero;esc.add(c.g);
  R.cas=casalicis(D['casalicis.json']);esc.add(R.cas.grupo);
  {const g=new T.Group(),W=.415,H=.31,z=.98;for(const[k,s]of[['lapB',1],['lapM',-1]]){const y=s*3.17;const a=[[s*W,y,z-H],[-s*W,y,z-H],[-s*W,y,z+H],[s*W,y,z+H]];quad(k,1,a[1],a[0],a[3],a[2],[[0,0],[1,0],[1,1],[0,1]],[1,1,1])}R.nLap=cerrar(g,'lapida');R.lapidas=g;esc.add(g)}
  await paso(.90,'pueblo');R.pueblo=pueblo();esc.add(R.pueblo.grupo);await paso(.94,'orillas');
  const t=terreno();R.terreno=t.g;esc.add(t.g);R.rocas=rocas(...suelta(D['rocas.json']));esc.add(R.rocas.grupo);R.barcas=barcas(t.g);esc.add(R.barcas.grupo);
  await paso(.95,'arboles');R.veg=vegetacion();esc.add(R.veg.grupo);R.contacto=contacto();esc.add(R.contacto);
  await paso(.97,'agua');tex.fondo=fondo(renderer,t.g,calidad?1024:512);R.agua=agua(calidad);esc.add(R.agua);R.avenida=avenida();R.avenida.grupo.visible=false;esc.add(R.avenida.grupo);
  R.tri={puente:p.nT.fabrica+p.nT.tajamares+p.nT.pretiles,hierbas:p.nT.hierbas,calles:c.n,casalicis:R.cas.n,casas:R.pueblo.n1,barcas:R.barcas.n,fondo:R.pueblo.n2,terreno:t.nt,rocas:R.rocas.n,vegetacion:R.veg.n};
  /* lo menudo no se dibuja en el reflejo del agua */
  for(const g of[R.veg.matas,R.veg.tapiz,R.rocas.grupo,R.contacto,p.gH])g.traverse(o=>o.layers.set(1));
  R.nivel=z=>{R.barcas.flota.userData.nivel(z);R.agua.position.y=z;R.agua.material.uniforms.niv.value=z};
  /* hora del día: acimut desde el norte y altura del sol, aproximados para primavera en Alzira */
  const pm=new T.PMREMGenerator(renderer);let rt;
  R.hora=h=>{const d=(h-13)/6.5,az=Math.PI+d*1.75+.34,al=Math.max(.06,1.06*Math.cos(d*1.32)-.02);U.sol.value.set(Math.sin(az)*Math.cos(al),Math.sin(al),-Math.cos(az)*Math.cos(al)).normalize();
    const k=Math.min(1,Math.max(0,(al-.05)/.55)),w=new T.Color('#ffae5c').lerp(new T.Color('#fff0d6'),Math.sqrt(k)),I=1.0+3.1*Math.sqrt(k);R.sol.color.copy(w);R.sol.intensity=I;R.sol.position.copy(U.sol.value).multiplyScalar(130).add(new T.Vector3(-4,0,4));R.sol.target.position.set(-4,0,4);R.sol.target.updateMatrixWorld();
    U.cielo.value.set(.72,.85,1.02).multiplyScalar(.55+.45*k);U.reb.value.set(w.r,w.g,w.b).multiplyScalar(I);
    CIELO.giro.value=SOLFOTO-Math.atan2(U.sol.value.z,U.sol.value.x)/(2*Math.PI);CIELO.tarde.value=1-Math.min(1,k*1.5);CIELO.niebla.value.set('#e2b98c').lerp(new T.Color('#c3cfd4'),Math.min(1,k*1.4));CIELO.brillo.value=.60+.50*k;esc.fog.color.copy(CIELO.niebla.value);
    const u=R.agua.material.uniforms;u.sol.value.copy(U.sol.value);u.luz.value=.45+.55*k;u.bajo.value.copy(esc.fog.color);
    const e=new T.Scene();e.add(R.cielo);if(rt)rt.dispose();rt=pm.fromScene(e,.02,.1,100);esc.add(R.cielo);esc.environment=rt.texture;esc.environmentIntensity=.8;renderer.shadowMap.needsUpdate=true};
  await paso(.99,'fin');return R}
/* luz rebotada calculada de antemano: dos rejillas 3D */
async function luz(J,B){const una=(a,x,y,z)=>{const t=new T.Data3DTexture(a,x,y,z);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t};
  if(!J||B.some(b=>!b)){U.gA.value=una(new Uint8Array([128,128,255,128]),1,1,1);U.gB.value=una(new Uint8Array([20,128,128,128]),1,1,1);U.g1.value.set(0,0,0);return}
  const[nx,ny,nz]=J.n,V=[new Uint8Array(nx*ny*nz*4),new Uint8Array(nx*ny*nz*4)],c=document.createElement('canvas');c.width=nx*J.c;c.height=nz*J.f;const x=c.getContext('2d',{willReadFrequently:true});
  for(let k=0;k<8;k++){const im=await createImageBitmap(B[k],{colorSpaceConversion:'none',premultiplyAlpha:'none'});x.drawImage(im,0,0);im.close&&im.close();const d=x.getImageData(0,0,c.width,c.height).data,o=V[k>>2],q=k&3;
    for(let j=0;j<ny;j++){const X=j%J.c*nx,Y=(j/J.c|0)*nz;for(let z=0;z<nz;z++){let s=((Y+z)*c.width+X)*4+1,t=(z*ny*nx+j*nx)*4+q;for(let i=0;i<nx;i++){o[t]=d[s];s+=4;t+=4}}}}
  c.width=c.height=1;U.gA.value=una(V[0],nx,ny,nz);U.gB.value=una(V[1],nx,ny,nz);U.g0.value.set(...J.min);U.g1.value.set(1/(J.max[0]-J.min[0]),1/(J.max[1]-J.min[1]),1/(J.max[2]-J.min[2]))}
/* altura del lecho vista desde arriba: el agua sabe así cuánta hondura tiene en cada punto */
function fondo(r,g,n){const rt=new T.WebGLRenderTarget(n,n*2,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false}),c=new T.OrthographicCamera(-64,64,128,-128,1,80);c.position.set(0,40,12);c.up.set(0,0,-1);c.lookAt(0,0,12);
  const m=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying float h;void main(){vec4 w=modelMatrix*vec4(position,1.);h=w.y;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying float h;void main(){gl_FragColor=vec4(vec3(clamp((h+9.5)/3.,0.,1.)),1.);}'}),s=new T.Scene(),p=g.parent;s.add(g);s.overrideMaterial=m;const a=new T.Color(),b=r.getClearAlpha();r.getClearColor(a);r.setClearColor(0,1);r.setRenderTarget(rt);r.clear();r.render(s,c);r.setRenderTarget(null);r.setClearColor(a,b);p&&p.add(g);return rt.texture}

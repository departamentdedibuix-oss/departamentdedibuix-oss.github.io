/* Materiales: fotos reales, sin repeticiones a la vista, con luz rebotada, humedad y color de certeza */
import * as T from 'three';
const u3=(x,y,z)=>({value:new T.Vector3(x,y,z)});
export const U={cert:{value:0},t:{value:0},sol:u3(.5,.7,.5),gA:{value:null},gB:{value:null},g0:u3(0,0,0),g1:u3(1,1,1),cielo:u3(.72,.85,1.02),reb:u3(3,2.6,2),ladrillo:{value:null},mancha:{value:null},piedra:{value:null},ruido:{value:null}};
export const CERT=[null,new T.Color('#ff8a1f'),new T.Color('#3fa7d6'),new T.Color('#b9b9b9')]; // documentado, deducido, supuesto
/* ruido en una textura 3D de 32 celdas: una sola lectura por consulta */
{const n=32,a=new Uint8Array(n*n*n);let s=20240117;for(let i=0;i<a.length;i++){s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;a[i]=((t^t>>>14)>>>0)&255}
  const t=new T.Data3DTexture(a,n,n,n);t.format=T.RedFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;U.ruido.value=t}
const RUIDO=`uniform highp sampler3D tR;
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(tR,(i+f+.5)/32.).r;}
`;
/* luz ambiente calculada de antemano en una rejilla 3D: cuánto cielo ve cada punto y cuánta luz le rebota */
const LUZ=`uniform highp sampler3D gA,gB;uniform vec3 g0,g1,uCielo,uReb;
vec2 gi(vec3 p,vec3 n){vec3 q=(p+n*.34-g0)*g1,e=min(q,1.-q);float k=clamp(min(min(e.x,e.y),e.z)*22.,0.,1.);q=clamp(q,0.,1.);
 vec4 a=texture(gA,q),b=texture(gB,q);float s=a.x*.5+dot(a.yzw-.5,n),r=(b.x+dot(b.yzw-.5,n))*.5;
 return max(mix(vec2(.5+.5*n.y,.07-.05*n.y),vec2(s,r),k),vec2(.018,.006));}
`;
/* dos tomas giradas de la misma foto, elegidas por manchas: rompe la repetición */
const DOS=`vec3 dos(sampler2D t,vec2 u,float k){vec3 a=texture2D(t,u).rgb,b=texture2D(t,mat2(.79,-.61,.61,.79)*u*.93+.37).rgb;float d=dot(a-b,vec3(.6));return mix(a,b,smoothstep(.42,.58,k+d*.35));}
float gris(vec3 c){return dot(c,vec3(.3,.59,.11));}
`;
/* piedra tomada en los tres ejes: no se estira en ninguna moldura */
const EJES=`varying vec3 vNw;uniform sampler2D tM,tS;uniform vec2 uAl;uniform float uVm;
vec3 piedra(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;return texture2D(tS,p.zy).rgb*w.x+texture2D(tS,p.xz+.37).rgb*w.y+texture2D(tS,p.xy+.61).rgb*w.z;}
`;
const COLOR={
 /* orillas: tierra, hierba y grava mezcladas por manchas; mojado junto al agua */
 suelo:`vec2 a=vMapUv;float lj=length(cameraPosition-vW),am=1./(1.+lj*lj*.00012),n1=vn(vW*.37),n2=vn(vW*1.9),n3=vn(vW*.11+4.);
 vec3 td=dos(map,a,n1),tg=dos(tG,a*1.13,vn(vW*.29+8.)),tc=dos(tC,a*.94,vn(vW*.33+2.));tg=mix(vec3(gris(tg)),tg,.62)*vec3(1.06,.95,.90);
 float g=vP.x*1.2+((n1-.5)*1.1+(n2-.5)*.45+(n3-.5)*.7)*am;g=smoothstep(.38,.66,g+(gris(tg)-.14)*1.6);
 float p=vP.z*1.25+((vn(vW*.52+3.)-.5)*1.2+(n2-.5)*.4)*am;p=smoothstep(.42,.60,p+(gris(tc)-.28)*.9);
 vec3 c=mix(mix(td,tc,p),tg,g*(1.-p*.7));c*=mix(vec3(1.),vec3(.80,.78,.74),smoothstep(.45,.8,vn(vW*.21+17.))*.7);
 /* lejos del pueblo, la huerta a parcelas */
 float le=smoothstep(92.,150.,length(vW.xz))*(1.-vP.y)*(1.-smoothstep(.05,.3,vP.z));
 if(le>0.){vec2 r=mat2(.94,.34,-.34,.94)*vW.xz/vec2(38.,26.);float fi=floor(r.y);r.x+=fract(sin(fi*12.9)*437.5);vec2 k=vec2(floor(r.x),fi);float h=fract(sin(dot(k,vec2(12.9898,78.233)))*43758.5453),h2=fract(h*57.3);
  vec3 pc=h<.34?vec3(.135,.165,.060):h<.58?vec3(.285,.245,.145):h<.82?vec3(.180,.200,.080):vec3(.330,.270,.175);vec2 e=abs(fract(r)-.5);
  pc*=(1.+.22*am*sin((h2<.5?r.x*38.:r.y*26.)*3.6))*(.78+.5*n1)*mix(1.,1.35,smoothstep(.478,.490,max(e.x,e.y*1.005)));c=mix(c,pc,le*.82);}
 float w=clamp(vP.y+(vn(vW*.8)-.5)*.30*step(.01,vP.y),0.,1.);c=mix(c,c*vec3(.40,.36,.30),w);diffuseColor.rgb*=c;`,
 /* encalado con desconchones que dejan ver el ladrillo */
 cal:`vec3 c=dos(map,vMapUv,vn(vW*.31+2.));
 {float z=vn(vW*.16+5.),p=vn(vW*.8)*.55+vn(vW*2.3)*.28+vn(vW*6.7)*.17+(z-.5)*.55;float d=smoothstep(.745,.757,p),s=smoothstep(.700,.745,p)*(1.-d);
 vec3 br=texture2D(tB,vMapUv*2.31).rgb;float gr=vn(vec3(vW.x*2.6,vW.y*.10,vW.z*2.6))*.6+vn(vec3(vW.x*.9,vW.y*.3,vW.z*.9)+3.)*.5;
 c*=vColor.rgb;c*=1.-.24*smoothstep(.55,.86,gr)*(.5+z);c=mix(c*(1.-.30*s),br*(.72+.4*z)*mix(.75,1.,smoothstep(.757,.80,p)),d);}
 diffuseColor.rgb=c;`,
 mamp:`diffuseColor.rgb*=dos(map,vMapUv,vn(vW*.27+6.));`,
 /* puertas y ventanas: madera menos anaranjada y cristal que refleja */
 vidrio:`vec4 tx=texture2D(map,vMapUv);float vid=step(.70,tx.a)*step(tx.a,.90);diffuseColor.rgb*=mix(vec3(gris(tx.rgb))*vec3(1.05,1.,.93),tx.rgb,mix(.58,.35,vid))*1.06;diffuseColor.a=tx.a;`,
 /* sillares y molduras de los casalicis */
 pie:`{vec3 N=normalize(vNw),a=piedra(vW*.52,N),b=piedra(vW.zxy*.47+3.3,N.zxy);vec3 st=mix(a,b,smoothstep(.40,.60,vn(vW*1.7)));float l=gris(vColor.rgb)*uVm;diffuseColor.rgb*=st*mix(1.,clamp(l,.12,1.25),.80)*vec3(.91,.85,.745);}`,
 /* imágenes talladas: la sombra de la talla, con piedra de verdad encima */
 est:`{vec4 t=texture2D(map,vMapUv);vec3 st=piedra(vW*.83,normalize(vNw))/vec3(.55,.515,.445);diffuseColor.rgb*=mix(vec3(gris(t.rgb))*vec3(1.05,1.,.90),t.rgb,.30)*mix(vec3(1.),st,.7);}`,
 hoj:`{vec4 t=texture2D(map,vMapUv);vec3 st=piedra(vW*.83,normalize(vNw))/vec3(.55,.515,.445);diffuseColor.rgb=mix(vec3(.52,.49,.42),vec3(gris(diffuseColor.rgb))*vec3(1.05,1.,.9)*1.1,.35)*mix(vec3(gris(t.rgb)),t.rgb,.3)*mix(vec3(1.),st,.7);diffuseColor.a*=t.a;}`};
const DESPUES={
 teja:`{float l=gris(diffuseColor.rgb);diffuseColor.rgb=mix(diffuseColor.rgb,l*vec3(1.12,.98,.84),.22);}`,
 /* chorretones reales: bajo el alero y desde el suelo */
 man:k=>`{float z=vn(vW*.13+21.),z2=vn(vW*.45+3.);vec4 a=texture2D(tM,vec2(vM.x/14.3,1.-.5*clamp(vM.y/(2.1+2.2*z),.004,.992))),b=texture2D(tM,vec2(vM.x/11.7+.31,.5*clamp(vM.z/(1.1+1.3*z2),.01,.98)));
 float ka=a.a*smoothstep(.22,.62,z)*${k}*step(vM.y,60.),kb=b.a*.75*smoothstep(.15,.6,z2)*step(vM.z,60.);diffuseColor.rgb=mix(diffuseColor.rgb,a.rgb*1.6+diffuseColor.rgb*.18,ka);diffuseColor.rgb=mix(diffuseColor.rgb,b.rgb*1.5+diffuseColor.rgb*.22,kb);}`,
 /* dos siglos al aire: lluvia que escurre, líquenes en lo que mira al cielo y suciedad debajo */
 viejo:`{vec3 N=normalize(vNw);float ve=1.-abs(N.y),z=vn(vW*.9+5.),q=vn(vW*2.7);vec4 a=texture2D(tM,vec2(dot(vW.xz,vec2(.21,.17)),1.-.5*clamp((uAl.x-vW.y)/(uAl.y*(.7+.6*z)),.004,.992)));float k=a.a*ve*smoothstep(.25,.7,vn(vW*.55+11.))*.62;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.30+a.rgb*.4,k);
 float li=smoothstep(.25,.9,N.y)*smoothstep(.45,.75,z*.6+q*.5);diffuseColor.rgb*=mix(vec3(1.),vec3(.58,.58,.54),li*.75);diffuseColor.rgb*=mix(1.,.80,smoothstep(.1,-.8,N.y));}`,
 macro:k=>`{float n=vn(vW*.17)*.6+vn(vW*.61+9.)*.4,c=vn(vW*.11+31.);diffuseColor.rgb*=mix(${k.toFixed(2)},${(2-k).toFixed(2)},n)*mix(vec3(1.03,1.,.94),vec3(.97,1.,1.03),c);}`,
 agua:`{float h=vW.y+7.8+(vn(vW*1.1)-.5)*.9;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.34,.35,.22),clamp(exp(-max(h,0.)/.75),0.,1.)*.85);}`,
 cert:`diffuseColor.rgb=mix(diffuseColor.rgb,uCC*(.22+1.1*gris(diffuseColor.rgb)),uCert*.82);`};
/* o: suelo, cal, mamp, vidrio, pie, est, hoj · teja, man, agua, macro · viento, hoja · cert 1-3 */
export function efectos(m,o={}){const cc={value:CERT[o.cert||1]},tal=o.pie||o.est||o.hoj,mod=Object.keys(COLOR).find(k=>o[k]);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uCert:U.cert,uCC:cc,uT:U.t,gA:U.gA,gB:U.gB,g0:U.g0,g1:U.g1,uCielo:U.cielo,uReb:U.reb,uSol:U.sol,tR:U.ruido});
    if(o.suelo)Object.assign(s.uniforms,{tG:{value:tex.grass},tC:{value:tex.canto}});if(o.cal)s.uniforms.tB=U.ladrillo;if(o.man||tal)s.uniforms.tM=U.mancha;if(tal)Object.assign(s.uniforms,{tS:U.piedra,uAl:o.al,uVm:o.vm});
    const ins='\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\n';
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
varying vec3 vW;uniform float uT;${o.viento?'attribute float aV;':''}${o.suelo?'attribute vec3 aP;varying vec3 vP;':''}${o.man?'attribute vec3 aM;varying vec3 vM;':''}${tal?'varying vec3 vNw;':''}`).replace('#include <begin_vertex>',`#include <begin_vertex>
${o.viento?`{vec4 q=vec4(transformed,1.);${ins}float k=aV*(sin(uT*1.1+q.x*.35+q.z*.27)*.6+sin(uT*2.3+q.x*.9+q.z*.7)*.25+sin(uT*4.1+q.x*2.1-q.z*1.7)*.08);transformed.x+=k*.15;transformed.z+=k*.08;}`:''}${o.suelo?'vP=aP;':''}${o.man?'vM=aM;':''}${tal?'vNw=mat3(modelMatrix)*normal;':''}`).replace('#include <project_vertex>',`#include <project_vertex>
{vec4 q=vec4(transformed,1.);${ins}vW=(modelMatrix*q).xyz;}`);
    let f=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;uniform float uCert;uniform vec3 uCC,uSol;${o.suelo?'varying vec3 vP;uniform sampler2D tG,tC;':''}${o.cal?'uniform sampler2D tB;':''}${o.man?'varying vec3 vM;uniform sampler2D tM;':''}
${RUIDO}${LUZ}${DOS}${tal?EJES:''}`);
    if(mod)f=f.replace('#include <map_fragment>',COLOR[mod]);if(o.cal||o.pie||o.hoj)f=f.replace('#include <color_fragment>','');
    if(o.vidrio)f=f.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.10,vid);');
    f=f.replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
${o.teja?DESPUES.teja:''}${tal?DESPUES.viejo:''}${o.man?DESPUES.man(o.cal?'.62':'.5'):''}${o.macro===0?'':DESPUES.macro(o.macro||.84)}${o.agua?DESPUES.agua:''}${DESPUES.cert}`);
    if(o.hoja)f=f.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
    f=f.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
{vec3 nW=inverseTransformDirection(normal,viewMatrix);vec2 g=gi(vW,nW);reflectedLight.indirectDiffuse=(uCielo*g.x+uReb*g.y)*BRDF_Lambert(material.diffuseColor);reflectedLight.indirectSpecular*=min(1.,g.x*1.6);
${o.hoja?'float tr=clamp(dot(-nW,uSol)*.65+.35,0.,1.);reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.2,1.15,.45)*tr*uReb*.065*min(1.,g.x*1.5);':''}}`);
    s.fragmentShader=f};
  const cl=JSON.stringify({...o,cert:0,al:0,vm:0});m.customProgramCacheKey=()=>cl;return m}
/* ---- catálogo: textura y metros que cubre a lo ancho y a lo alto ---- */
const defs={faceS0:['faceS0',1,1],faceS1:['faceS1',1,1],faceN:['faceN',1,1],parap:['parap',16,1,1],ashlar:['ashlar',6.5,6.5],ashlar2:['ashlar2',6,6],rubble:['rubble',3.3,3.3],plaster:['plaster',6,6],brick:['brick',2.6,2.6],
  setts:['setts',8.4,4.2],slabs:['slabs',8,2],roof:['roof',5.98,8.5],wood:['wood',1.3,1.3],wood2:['wood2',1.3,1.3],bark:['bark',1.1,2.2],atlas:['atlas',1,1],veg:['veg',1,1],liso:[null,1,1],choco:['choco',1,1],sign2:['sign2',1,1],lapB:['lapB',1,1],lapM:['lapM',1,1],mancha:['mancha',1,1]};
export const MET=k=>defs[k];
export const tex={};
export const MUR=new Set(['plaster','rubble','brick','ashlar']);
export const CALCO=new Set(['choco','sign2','mancha']);
const mats={};
export function material(k,cert){const id=k+cert;if(mats[id])return mats[id];const m=new T.MeshStandardMaterial({map:defs[k][0]?tex[defs[k][0]]:null,vertexColors:true,roughness:k=='lapB'||k=='lapM'?.5:k=='liso'?.8:k=='roof'?.86:.94,metalness:0}),o={cert};
  if(['parap','ashlar','ashlar2','rubble','plaster','brick'].includes(k))o.agua=1;if(MUR.has(k))o.man=1;if(k=='plaster')o.cal=1;if(k=='rubble')o.mamp=1;if(k.startsWith('face'))o.macro=.93;if(k=='roof'){o.macro=.78;o.teja=1}
  if(k=='atlas'){m.alphaTest=.45;m.side=T.DoubleSide;o.macro=.92;o.vidrio=1;m.envMapIntensity=1.5}if(k=='veg'){m.alphaTest=.30;m.alphaToCoverage=true;m.side=T.DoubleSide;o.viento=1;o.hoja=1;o.macro=.80}
  if(CALCO.has(k)){m.transparent=true;if(k=='mancha')m.opacity=.62;m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-2;m.depthWrite=false;o.macro=0}if(k=='lapB'||k=='lapM')o.macro=0;
  efectos(m,o);/* la sombra la dan las dos caras: así arranca justo en la esquina, sin línea clara */if(k!='veg'&&k!='atlas')m.shadowSide=T.DoubleSide;m.userData={k,cert};return mats[id]=m}
/* ---- descarga contando bytes, para que la barra de carga diga la verdad ---- */
export async function bajar(url,av){const r=await fetch(url);if(!r.ok)throw new Error('No se ha podido cargar '+url);if(!r.body||!r.body.getReader){const b=await r.blob();av&&av(b.size);return b}const R=r.body.getReader(),p=[];for(;;){const{done,value}=await R.read();if(done)break;p.push(value);av&&av(value.length)}return new Blob(p,{type:url.endsWith('.webp')?'image/webp':''})}
export async function textura(url,{lin,aniso=4,av}={}){const b=await bajar(url,av),t=new T.Texture(await createImageBitmap(b,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'}));t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;if(!lin)t.colorSpace=T.SRGBColorSpace;t.anisotropy=aniso;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;return t}

/* Medidas del puente, en metros, sacadas de las fotos de época.
   Ejes del mundo: x = eje del puente (hacia el Arrabal), y = norte (aguas abajo de la foto), z = arriba. */
export const VERSION='1.4.2';
/* el lomo, medido de nuevo cada dos metros en tres fotos: dos rampas del 5 % y la cresta redondeada */
export const KX=[-31,-28,-25,-22,-19,-16,-13,-10,-7,-4,-1.7,1.7,8,17,21];
const PAR=[.60,.73,.87,1.01,1.13,1.18,1.125,.985,.83,.69,.60,.42,.27,.01,-.1],IMP=[-.58,-.45,-.31,-.17,-.05,0,-.055,-.195,-.35,-.49,-.60,-.76,-.83,-1.16,-1.3];
/* interpolación monótona: el lomo del puente sin quiebros */
function pchip(X,Y){const n=X.length,h=[],d=[],m=[];for(let i=0;i<n-1;i++){h[i]=X[i+1]-X[i];d[i]=(Y[i+1]-Y[i])/h[i]}
  m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i]);
  return x=>{if(x<=X[0])return Y[0]+m[0]*(x-X[0]);if(x>=X[n-1])return Y[n-1]+m[n-1]*(x-X[n-1]);let i=0;while(x>X[i+1])i++;const t=(x-X[i])/h[i],t2=t*t,t3=t2*t;
    return Y[i]*(2*t3-3*t2+1)+h[i]*m[i]*(t3-2*t2+t)+Y[i+1]*(3*t2-2*t3)+h[i]*m[i+1]*(t3-t2)}}
export const pretil=pchip(KX,PAR),imposta=pchip(KX,IMP);
/* rasante de la calzada: puente y calles de los dos lados */
export const rasante=pchip([-90,-62,-45,-31,-28,-25,-22,-19,-16,-13,-10,-7,-4,-1.7,1.7,8,17,24,30,40,60,110],[-.9,-.75,-.45,-.20,-.11,.02,.16,.28,.33,.275,.135,-.02,-.16,-.25,-.43,-.58,-.84,-1.08,-1.35,-1.7,-2.05,-2.2]);
/* cortes de la calzada: los mismos para losas, bordillos y sombras */
export const CORTES=[-62,-54,-46,-38,-33,-31,-30,-28.2,-27.5,-25,-22.5,-20,-17.5,-15,-12.5,-10,-7.5,-5,-2.5,-1.45,0,1.45,2.5,5,8,11,14,17,17.4,20,24,28,33,40,48,56,66,80,100];
export const ACERA=.13,ANCHO=3.4,AGUA=-7.8,FONDO=-9;
export const GRANDE={cx:-14.98,cz:-16.68,r:15.29};
export const CHICO={x:9.66,z:-2.78,i:{r:9.17,d:1.93},d:{r:13.75,d:-4.11}};
/* orillas: y, borde del pueblo (x,z), lengua de agua */
export const OESTE=[[-900,1500,-1.4,1518],[-240,40,-1.4,58],[-190,-4,-.8,14],[-150,-28,-.7,-16],[-125,-33,-.6,-23],[-100,-30.5,-.7,-21.5],[-80,-27,-.8,-18.8],[-62,-24,-1.0,-15.4],[-50,-22.2,-1.3,-13.2],[-40,-22.6,-1.9,-13],[-32,-24.2,-2.7,-13.1],[-24,-25.2,-3.1,-13.9],[-17,-26.1,-3.4,-14.9],[-11,-26.8,-4.4,-16.2],[-6,-27.3,-5.0,-18.6],[-2,-27.6,-5.4,-20.8],[3,-27.6,-5.2,-22],[7,-27.7,-4.6,-22.2],[13,-29,-3.8,-22.6],[20,-29.4,-3.4,-23.4],[30,-30.6,-3.2,-24.8],[44,-32.6,-3.1,-27.6],[60,-37,-3.0,-32],[70,-42,-2.9,-37],[80,-50,-2.8,-45],[90,-62,-2.7,-56.5],[100,-79,-2.6,-73],[115,-108,-2.4,-101],[135,-148,-2.2,-141],[170,-215,-2,-208],[240,-350,-2,-343],[900,-2300,-2,-2290]];
export const ESTE=[[-900,1600,-1.6,1592],[-240,134,-1.6,126],[-190,88,-1.6,80],[-150,62,-1.7,52],[-125,50,-1.9,40],[-100,42,-2.2,33],[-80,36,-2.6,28.6],[-62,30.6,-2.9,24],[-50,28.6,-3.0,19.8],[-40,26.9,-3.0,17.2],[-34,26.2,-3.1,16.4],[-28,23.6,-3.2,15.2],[-22,22,-3.5,13.6],[-17,21.2,-3.8,12.6],[-11,20.3,-4.3,13],[-6,18.6,-5,14.4],[-2,17.5,-5.6,15.9],[3,17.3,-5.9,16],[7,16.6,-6.1,13.4],[13,14.4,-6.2,11.4],[20,12.4,-6.1,10],[30,11.8,-5.9,9.2],[44,10.6,-5.6,7.6],[60,8.6,-4.6,5],[70,4.5,-4.2,0],[80,-2.5,-4,-8],[90,-14,-3.9,-20],[100,-30,-3.9,-37],[115,-58,-3.8,-66],[135,-98,-3.4,-107],[170,-165,-2.6,-174],[240,-300,-2,-309],[900,-2240,-2,-2250]];
const lin=(A,y,k)=>{let i=0;while(i<A.length-2&&y>A[i+1][0])i++;const t=Math.min(1,Math.max(0,(y-A[i][0])/(A[i+1][0]-A[i][0])));return A[i][k]+(A[i+1][k]-A[i][k])*t};
const rizo=(a,b)=>Math.sin(a*.83+b*1.7)*.5+Math.sin(a*.37-b*.9+2)*.5+Math.sin(a*1.9+b*.6)*.25;
/* perfil de orilla: fracción entre borde y agua -> altura */
const PER=[[0,0],[.16,.10],[.38,.34],[.62,.66],[.84,.9],[1,1]];
export function perfil(lado,y){const A=lado<0?OESTE:ESTE,xb=lin(A,y,1),zb=lin(A,y,2),xa=lin(A,y,3),o=[];
  o.push([lado*2600,lado<0?-1.2:-2.4]);o.push([xb+lado*26,lado<0?-.55:-2.0]);o.push([xb+lado*6,Math.max(zb,lado<0?-.75:-1.5)]);
  PER.forEach(([t,h],i)=>{const r=(i==0||i==5)?0:rizo(y,i)*.28,x=xb+(xa-xb)*t+(i&&i<5?rizo(y*.7,i+3)*.35:0);o.push([x,zb+(AGUA-zb)*h+r])});
  o.push([xa-lado*2.2,AGUA-.28]);o.push([xa-lado*6,AGUA-1.3]);return o}
export function suelo(x,y){ // altura del terreno en cualquier punto de las orillas
  for(const l of[-1,1]){const p=perfil(l,y);for(let i=2;i<p.length-1;i++){const a=p[i],b=p[i+1],lo=Math.min(a[0],b[0]),hi=Math.max(a[0],b[0]);if(x>=lo&&x<=hi){const t=(x-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*t}}
    if(l<0?x<p[2][0]:x>p[2][0])return p[2][1]}
  return Math.max(AGUA-1.3,isla(x,y))}
/* lengua de tierra que arranca de la pila hacia el sur (fotos 1 y 2) */
export const ISLA=[[-4.9,.3,.3],[-8,.8,1.8],[-14,1.4,3.8],[-20,1.5,5.4],[-32,1.8,6.6],[-41,4.2,6.9],[-52,7.8,6.2],[-62,11.8,4.6],[-71,15.2,2.6],[-76,16.8,.3]];
export function isla(x,y){if(y>ISLA[0][0]||y<ISLA[9][0])return -99;let i=0;while(y<ISLA[i+1][0])i++;const a=ISLA[i],b=ISLA[i+1],t=(y-a[0])/(b[0]-a[0]),c=a[1]+(b[1]-a[1])*t,w=a[2]+(b[2]-a[2])*t,u=(x-c)/w;return Math.abs(u)>1.35?-99:AGUA-.25+.85*Math.sqrt(Math.max(0,1-u*u/1.82))}

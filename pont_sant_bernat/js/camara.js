/* Por dónde se puede andar y cómo se mueve la cámara */
import * as T from 'three';
import {rasante,ACERA,AGUA,suelo,perfil,ISLA} from './medidas.js';
export const OJO=1.62;
const lin=(A,x)=>{let i=0;while(i<A.length-2&&x>A[i+1][0])i++;const t=Math.min(1,Math.max(0,(x-A[i][0])/(A[i+1][0]-A[i][0])));return A[i][1]+(A[i+1][1]-A[i][1])*t};
/* límites de la calle y del puente, con 30 cm de holgura hasta pretiles y fachadas */
const N=[[-61,4.35],[-30,4.35],[-27.5,2.72],[17,2.72],[20.5,4.1],[33,3.7],[41,3.4],[58,2.9]],S=[[-61,-4.1],[-31,-4.1],[-28,-2.72],[17,-2.72],[20,-4],[27,-4.4],[33,-5.2],[40,-6.1],[48,-7.2],[58,-8.6]];
const isl=y=>{let k=0;while(k<ISLA.length-2&&y<ISLA[k+1][0])k++;const A=ISLA[k],B=ISLA[k+1],t=(y-A[0])/(B[0]-A[0]);return[A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t]};
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
/* ajusta un punto al recinto: calle y puente, orilla de la Vila o lengua de tierra */
export function ajusta(z,x,y){
  if(z=='calle'){x=cl(x,-61,57);let n=lin(N,x),s=lin(S,x);if(Math.abs(x)<1.75){n=Math.min(n,2.6);s=Math.max(s,-2.6)}return[x,cl(y,s,n)]}
  if(z=='oeste'){y=cl(y,-58,44);const p=perfil(-1,y);let a=p[3][0]+.9,b=seca(p)-.25;if(y>-5&&y<5)a=Math.max(a,-24.2);return[cl(x,a,Math.max(a+.2,b)),y]}
  y=cl(y,-72,-7);const[c,w]=isl(y);return[cl(x,c-w*.86,c+w*.86),y]}
const BOR=x=>x<-30?3.45:x<-27.5?3.45-(x+30)*.6:x<17.4?1.95:x<20?1.95+(x-17.4)*.44:3.1;
/* hasta dónde se puede bajar sin mojarse los pies, según el nivel del río */
export const RIO={z:AGUA};
function seca(p){const z=RIO.z+.12;for(let i=3;i<8;i++)if(p[i+1][1]<z){const t=(z-p[i][1])/(p[i+1][1]-p[i][1]);return p[i][0]+(p[i+1][0]-p[i][0])*cl(t,0,1)}return p[8][0]}
export const piso=(z,x,y)=>z=='calle'?rasante(x)+(Math.abs(y)>BOR(x)?ACERA:.05*(1-Math.min(1,Math.abs(y)/2))):Math.max(suelo(x,y),AGUA-.1);
/* punto del suelo bajo el cursor: se avanza por el rayo hasta cruzarlo */
export function toca(z,o,d){let a=null;for(let t=.4;t<70;t+=t<12?.12:.4){const x=o.x+d.x*t,y=-(o.z+d.z*t),h=o.y+d.y*t,g=piso(z,x,y);if(h<=g){const q=ajusta(z,x,y);return Math.hypot(q[0]-x,q[1]-y)<1.6?q:a}}return a}
export const suave=t=>t<=0?0:t>=1?1:t*t*t*(t*(6*t-15)+10);
/* de «estoy aquí y miro allí» a giro de cámara */
const M=new T.Matrix4(),UP=new T.Vector3(0,1,0);
export const mira=(p,a,q=new T.Quaternion())=>q.setFromRotationMatrix(M.lookAt(p,a,UP));
export const mundo3=(x,y,z)=>new T.Vector3(x,z,-y);

/* La narradora: un audio por texto, subtítulos por frases y el ambiente que baja mientras habla */
import {SON} from './ui.js';
const IDI=['es','va'];
export const V={man:{},el:null,vol:.9,idi:0,k:'',n:0,fin:null,toca:false,err:0};
export async function traeVoz(){try{const r=await fetch('voz/voz.json');if(r.ok)V.man=await r.json()}catch(e){}return hayVoz()}
export const hayVoz=()=>IDI.some(i=>V.man[i]&&Object.keys(V.man[i]).length);
const ficha=k=>V.man[IDI[V.idi]]&&V.man[IDI[V.idi]][k];
/* ¿se va a oír este texto? solo si existe, el sonido está puesto y la voz no está a cero */
export const hay=k=>!!(ficha(k)&&SON.on&&V.vol>.01&&V.err<3);
export const dura=k=>ficha(k)?ficha(k).d:0;
const ruta=k=>`voz/${IDI[V.idi]}/${k}.mp3`;
function crea(){const a=V.el=new Audio();a.preload='auto';a.preservesPitch=a.webkitPreservesPitch=true;const fin=()=>{if(!V.k)return;const f=V.fin;V.k='';V.fin=null;V.toca=false;baja();f&&f()};a.addEventListener('ended',fin);a.addEventListener('error',()=>{if(V.k){V.err++;fin()}});enchufa();return a}
/* se conecta al mezclador cuando ya hay contexto de audio; si no se puede, manda el volumen del propio audio */
function enchufa(){if(V.g||!SON.ctx||!V.el)return;try{const s=SON.ctx.createMediaElementSource(V.el);V.g=SON.ctx.createGain();V.g.gain.value=V.vol;s.connect(V.g);V.g.connect(SON.sal)}catch(e){V.g=null}}
export function volumen(v){V.vol=v;if(V.g)V.g.gain.setTargetAtTime(v,SON.ctx.currentTime,.04);else if(V.el)V.el.volume=SON.on?v:0;if(v<=.01)calla()}
/* el ambiente se aparta mientras ella habla */
export function baja(){SON.aparta&&SON.aparta(V.toca);if(SON.am)SON.am.gain.setTargetAtTime(SON.va*(V.toca?.34:1),SON.ctx.currentTime,V.toca?.12:.5)}
/* el primer toque deja la voz desbloqueada en los móviles */
export function desbloquea(){if(V.des)return;V.des=1;const a=V.el||crea();enchufa();if(!hayVoz())return;a.src='voz/nada.mp3';const p=a.play();p&&p.catch(()=>{})}
export function habla(k,o={}){calla();if(!hay(k))return false;const a=V.el||crea(),n=++V.n;enchufa();V.k=k;V.fin=o.fin||null;V.toca=true;a.src=ruta(k);a.defaultPlaybackRate=a.playbackRate=o.vel||1;if(!V.g)a.volume=V.vol;const d=o.desde||0;if(d>.05){const p=()=>{if(n==V.n)try{a.currentTime=d}catch(e){}};a.readyState>0?p():a.addEventListener('loadedmetadata',p,{once:true})}
  const p=a.play();p&&p.catch(e=>{if(n==V.n&&e.name!='AbortError'){V.k='';V.toca=false;V.err++;baja()}});baja();return true}
export function calla(){V.n++;const a=V.el;V.k='';V.fin=null;if(V.toca||a&&!a.paused){V.toca=false;try{a.pause()}catch(e){}baja()}}
export function pausaVoz(si){const a=V.el;if(!a||!V.k)return;if(si){a.pause();V.toca=false}else{V.toca=true;const p=a.play();p&&p.catch(()=>{})}baja()}
export function ritmoVoz(v){if(V.el)V.el.playbackRate=v}
export const donde=()=>V.k&&V.el?V.el.currentTime:0;
/* la siguiente se va trayendo para que entre sin esperas */
const ya=new Set();export function trae(k){const u=ruta(k);if(!ficha(k)||ya.has(u))return;ya.add(u);fetch(u).then(r=>r.arrayBuffer()).catch(()=>ya.delete(u))}
/* subtítulos: las frases van separadas por «|»; con voz entran cuando ella las dice, sin voz se reparten por su longitud */
export const limpio=t=>t.replace(/\s*\|\s*/g,' ');
export const frases=t=>t.split('|').map(x=>x.trim());
export function cual(t,k,s,total){const f=frases(t),n=f.length;if(n<2)return 0;const c=k&&ficha(k)&&ficha(k).c;let i=0;if(c&&c.length==n){while(i<n-1&&s>=c[i+1]-.12)i++;return i}
  const L=f.reduce((a,b)=>a+b.length+12,0);let a=0;for(;i<n-1;i++){a+=(f[i].length+12)/L*total;if(s<a)break}return i}

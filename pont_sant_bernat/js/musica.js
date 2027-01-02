/* Música de fondo: cuatro piezas antiguas, una detrás de otra. Se aparta cuando habla la narradora y vuelve cuando calla */
import {SON} from './ui.js';
export const PISTAS=[
{k:'milan',t:'Pavana II',a:'Luis de Milán · València, 1536'},
{k:'arbeau',t:'Belle qui tiens ma vie',a:'Thoinot Arbeau · 1589'},
{k:'dowland',t:'Come again',a:'John Dowland · 1597'},
{k:'sanz',t:'Preludio',a:'Gaspar Sanz · 1674'}];
export const Q={el:null,vol:.6,n:0,on:false,habla:false,g:null,pinta:null};
const TOPE=.62,nivel=()=>Q.vol*TOPE*(Q.habla?.26:1);
function crea(){const a=Q.el=new Audio();a.preload='auto';a.addEventListener('ended',()=>{clearTimeout(Q.r);Q.r=setTimeout(()=>Q.on&&pista(Q.n+1),2600)});return a}
function enchufa(){if(Q.g||!SON.ctx||!Q.el)return;try{const s=SON.ctx.createMediaElementSource(Q.el);Q.g=SON.ctx.createGain();Q.g.gain.value=0;s.connect(Q.g);Q.g.connect(SON.sal)}catch(e){Q.g=null}}
function lleva(seg){if(Q.g)Q.g.gain.setTargetAtTime(nivel(),SON.ctx.currentTime,seg);else if(Q.el)Q.el.volume=SON.on?Math.min(1,nivel()):0}
/* baja enseguida al empezar la voz y sube despacio cuando termina */
SON.aparta=si=>{if(Q.habla==si)return;Q.habla=si;clearTimeout(Q.s);if(si)lleva(.35);else Q.s=setTimeout(()=>lleva(1.3),500)};
export function pista(n){Q.n=(n+PISTAS.length)%PISTAS.length;const a=Q.el||crea();enchufa();clearTimeout(Q.r);a.src=`mus/${PISTAS[Q.n].k}.mp3`;if(Q.g){Q.g.gain.cancelScheduledValues(SON.ctx.currentTime);Q.g.gain.setValueAtTime(0,SON.ctx.currentTime)}lleva(1.2);if(Q.on){const p=a.play();p&&p.catch(()=>{Q.espera=1})}Q.pinta&&Q.pinta()}
export function musica(on){Q.on=on;if(on){if(!Q.el||!Q.el.src)pista(Q.n);else{enchufa();lleva(.8);const p=Q.el.play();p&&p.catch(()=>{Q.espera=1})}}else if(Q.el)Q.el.pause();Q.pinta&&Q.pinta()}
export function musicaVol(v){Q.vol=v;lleva(.08)}
/* si el navegador pidió un toque, se intenta otra vez con el siguiente */
export function reintenta(){if(Q.on&&Q.el&&(Q.espera||Q.el.paused&&!Q.el.ended)){Q.espera=0;enchufa();lleva(.8);const p=Q.el.play();p&&p.catch(()=>{Q.espera=1})}}

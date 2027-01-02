/* Iconos, sonidos y pequeñas ayudas de la interfaz */
const P=(d,f)=>`<path d="${d}"${f?' class="l"':''}/>`,C=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}"${f?' class="l"':''}/>`,R=(x,y,w,h,r,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"${f?' class="l"':''}/>`;
const n2=v=>Math.round(v*100)/100;
/* rueda dentada de ocho dientes iguales, trazada con sus ángulos */
function rueda(n,re,ri,a,b){let d='';for(let i=0;i<n;i++){const t=i*2*Math.PI/n;[[ -a,ri],[-b,re],[b,re],[a,ri]].forEach(([o,r],k)=>{const x=n2(12+r*Math.sin(t+o)),y=n2(12-r*Math.cos(t+o));d+=(i||k?(k==2?`A${re} ${re} 0 0 1 `:k==0?`A${ri} ${ri} 0 0 1 `:'L'):'M')+x+' '+y})}return d+`A${ri} ${ri} 0 0 1 ${n2(12+ri*Math.sin(-a))} ${n2(12-ri*Math.cos(-a))}Z`}
const ICO={
/* paseante macizo */
paseo:`<g transform="translate(-.75 0)"><circle cx="13.3" cy="4.1" r="2.15" fill="currentColor" stroke="none"/><path d="M12.5 9 11.9 12.9" fill="none" stroke="currentColor" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 13.2 14.3 16.7 15.3 21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.7 13.2 10.9 17 7.9 20.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.1 8.5 15.3 11.3 17.9 12.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.8 8.3 8.9 10 8.1 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>`,
orbita:P('M12 3l7.79 4.5v9L12 21l-7.79-4.5v-9z')+P('M12 12v9M12 12L4.21 7.5M12 12l7.79-4.5'),
fotos:P('M4 7.5h3.5L9.2 5h5.6l1.7 2.5H20A1.5 1.5 0 0 1 21.5 9v9a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V9A1.5 1.5 0 0 1 4 7.5z')+C(12,13.3,3.7),
historia:C(12,12,9)+P('M12 6.8V12l3.6 2.1'),
vista:P('M12 3l7.79 4.5v9L12 21l-7.79-4.5v-9z')+P('M12 12v9M12 12L4.21 7.5M12 12l7.79-4.5'),
izq:P('M14.5 6l-6 6 6 6'),der:P('M9.5 6l6 6-6 6'),
certeza:P('M3 12.4l3.6 3.6 6.2-7.6M15.3 9.6a2.75 2.75 0 1 1 4 2.45c-.9.5-1.25 1-1.25 1.95')+C(18.05,16.9,.95,1),
malla:P('M12 3.6l9 15.6H3z')+P('M7.5 11.4h9L12 19.2z'),
antigua:R(4,3.5,16,17,1.2)+R(6.6,6.1,10.8,8.6,.4)+P('M6.6 12.9l3-2.6 2.6 2.2 2-1.6 3.2 2.7'),
rotulos:P('M3.5 11.6V5A1.5 1.5 0 0 1 5 3.5h6.6l8.9 8.9-8.1 8.1z')+C(8,8,1.5),
sonido:P('M3.5 9.5v5H7l4.8 4V5.5L7 9.5z')+P('M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.6a7.6 7.6 0 0 1 0 10.8'),
mudo:P('M3.5 9.5v5H7l4.8 4V5.5L7 9.5z')+P('M15.8 9.6l4.8 4.8M20.6 9.6l-4.8 4.8'),
idioma:P('M4 4h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 16h-8l-4.6 4.2V16H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 4z')+P('M7 8.3h10M7 11.7h6.4'),
config:P(rueda(8,9.6,7.1,.245,.15))+C(12,12,3.1),
pantalla:P('M4 9V5.2A1.2 1.2 0 0 1 5.2 4H9M15 4h3.8A1.2 1.2 0 0 1 20 5.2V9M20 15v3.8a1.2 1.2 0 0 1-1.2 1.2H15M9 20H5.2A1.2 1.2 0 0 1 4 18.8V15'),
reduce:P('M9 4v3.8A1.2 1.2 0 0 1 7.8 9H4M20 9h-3.8A1.2 1.2 0 0 1 15 7.8V4M15 20v-3.8a1.2 1.2 0 0 1 1.2-1.2H20M4 15h3.8A1.2 1.2 0 0 1 9 16.2V20'),
ayuda:R(2.5,6,19,12,1.6)+P('M6 9.6h.01M9 9.6h.01M12 9.6h.01M15 9.6h.01M18 9.6h.01M6 12.2h.01M18 12.2h.01M8.6 14.6h6.8'),
inicio:P('M4.6 12a7.4 7.4 0 1 0 2.2-5.25L4.6 9')+P('M4.6 4.2V9h4.8'),
mas:C(5.5,12,1.6,1)+C(12,12,1.6,1)+C(18.5,12,1.6,1),
cerrar:P('M6 6l12 12M18 6L6 18'),
play:P('M8 5.2v13.6a.6.6 0 0 0 .92.5l10.4-6.8a.6.6 0 0 0 0-1L8.92 4.7A.6.6 0 0 0 8 5.2z',1),
pausa:R(6.5,5,4,14,.9,1)+R(13.5,5,4,14,.9,1),
camara:P('M3 7.5h10.5v9H3zM13.5 10.4L20.5 7v10l-7-3.4'),
ant:P('M17.5 5.9v12.2a.6.6 0 0 1-.93.5l-9.1-6.1a.6.6 0 0 1 0-1l9.1-6.1a.6.6 0 0 1 .93.5z',1)+P('M5.5 5.5v13'),
sig:P('M6.5 5.9v12.2a.6.6 0 0 0 .93.5l9.1-6.1a.6.6 0 0 0 0-1l-9.1-6.1a.6.6 0 0 0-.93.5z',1)+P('M18.5 5.5v13'),
docu:R(2.5,5,19,14,1.6)+P('M10 9v6a.4.4 0 0 0 .62.33l4.5-3a.4.4 0 0 0 0-.66l-4.5-3A.4.4 0 0 0 10 9z',1)};
export const ico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;
export const $=i=>document.getElementById(i);
export const el=(t,a={},h)=>{const e=document.createElement(t);for(const k in a)k=='on'?Object.entries(a.on).forEach(([n,f])=>e.addEventListener(n,f)):a[k]!==undefined&&a[k]!==null&&e.setAttribute(k,a[k]);if(h!==undefined)e.innerHTML=h;return e};
/* leyenda emergente de cada botón */
export function avisos(){const A=$('aviso');let t,q;const quita=()=>{clearTimeout(t);A.classList.remove('v');q=null},pon=b=>{const s=b.dataset.t;if(!s||b.querySelector('.tx')&&getComputedStyle(b.querySelector('.tx')).display!='none'&&b.textContent.trim()==s)return;A.textContent=s;const r=b.getBoundingClientRect(),w=A.offsetWidth,h=A.offsetHeight,y=r.bottom+8+h<innerHeight?r.bottom+8:r.top-h-8;A.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';A.style.top=y+'px';A.classList.add('v')};
  addEventListener('pointerover',e=>{if(e.pointerType=='touch')return;const b=e.target.closest&&e.target.closest('[data-t]');if(b==q)return;quita();if(b){q=b;t=setTimeout(()=>pon(b),350)}});addEventListener('pointerdown',e=>{quita();if(e.pointerType!='touch')return;const b=e.target.closest&&e.target.closest('[data-t]');if(b){q=b;t=setTimeout(()=>pon(b),520)}},true);addEventListener('pointerup',e=>{if(e.pointerType=='touch')setTimeout(quita,900)},true);addEventListener('keydown',quita)}
/* ---- sonido: todo se fabrica aquí, no se descarga nada ---- */
/* mezclador: am = ambiente y efectos (con compresor), sal = salida común, que es la que se silencia; la voz entra directa a sal */
export const SON={on:true,ctx:null,va:.8};
export function despierta(){if(SON.ctx){SON.ctx.state=='suspended'&&SON.ctx.resume();return}const K=window.AudioContext||window.webkitAudioContext;if(!K)return;try{const c=SON.ctx=new K(),sal=SON.sal=c.createGain(),m=SON.am=c.createGain();sal.gain.value=SON.on?1:0;m.gain.value=SON.va;const comp=c.createDynamicsCompressor();m.connect(comp);comp.connect(sal);sal.connect(c.destination);
  /* río: ruido pardo por un filtro que se mueve despacio */
  const n=c.sampleRate*4,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);let u=0;for(let i=0;i<n;i++){u=(u+.02*(Math.random()*2-1))/1.02;d[i]=u*3.2}for(let i=0;i<4000;i++){const k=i/4000;d[i]=d[i]*k+d[n-4000+i]*(1-k)}
  SON.ruido=b;const s=c.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=(n-4000)/c.sampleRate;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=620;f.Q.value=.45;const g=SON.rio=c.createGain();g.gain.value=0;const l=c.createOscillator(),lg=c.createGain();l.frequency.value=.11;lg.gain.value=190;l.connect(lg);lg.connect(f.frequency);l.start();s.connect(f);f.connect(g);g.connect(m);s.start()}catch(e){SON.ctx=null}}
const tono=(f,f2,t,v,tipo='sine',en=0,sal=0)=>{const c=SON.ctx;if(!c||!SON.on)return;const o=c.createOscillator(),g=c.createGain(),a=c.currentTime+en;o.type=tipo;o.frequency.setValueAtTime(f,a);o.frequency.exponentialRampToValueAtTime(f2,a+t);g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(v,a+.006);g.gain.exponentialRampToValueAtTime(.0005,a+t);o.connect(g);g.connect(sal?SON.sal:SON.am);o.start(a);o.stop(a+t+.02)};
/* clic de botón: grave y redondo */
export const clic=()=>{despierta();tono(215,118,.13,.22,'sine',0,1);tono(430,235,.05,.05,'triangle',0,1)};
export const abre=()=>{tono(150,232,.16,.15,'sine',0,1);tono(300,464,.09,.04,'triangle',0,1)};
export function paso(piedra){const c=SON.ctx;if(!c||!SON.on||!SON.ruido)return;const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),a=c.currentTime;s.buffer=SON.ruido;f.type='bandpass';f.frequency.value=(piedra?430:230)*(.85+Math.random()*.3);f.Q.value=piedra?1.3:.7;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime((piedra?.5:.62)*(.8+Math.random()*.4),a+.008);g.gain.exponentialRampToValueAtTime(.001,a+(piedra?.10:.17));s.connect(f);f.connect(g);g.connect(SON.am);s.start(a,Math.random()*3,.25)}
/* gorriones sueltos de vez en cuando */
let prox=0;export function ambiente(t,cerca){if(!SON.ctx||!SON.on)return;SON.rio.gain.setTargetAtTime(.10+.42*cerca,SON.ctx.currentTime,.5);if(t>prox){if(prox){const b=1500+Math.random()*700,n=2+Math.random()*4|0,v=.012+Math.random()*.016;for(let i=0;i<n;i++)tono(b*(1+Math.random()*.2),b*(1.25+Math.random()*.25),.07,v,'sine',i*(.10+Math.random()*.05))}prox=t+3+Math.random()*7}}
export function mudo(si){SON.on=!si;if(SON.sal)SON.sal.gain.setTargetAtTime(si?0:1,SON.ctx.currentTime,.05)}
export function ambienteVol(v){SON.va=v;if(SON.am)SON.am.gain.setTargetAtTime(v,SON.ctx.currentTime,.05)}

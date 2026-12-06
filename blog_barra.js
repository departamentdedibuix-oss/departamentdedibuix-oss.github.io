/* Barra lateral del blog INFOGEOMETRIA: licencia, donar, programa 3D (cubo animado) y YouTube.
   El gadget del blog solo lleva <div id="ig-barra"></div> y este script: cualquier cambio se hace aqu\u00ed, en GitHub. */
(function(){
  var B='https://departamentdedibuix-oss.github.io/';
  var YT='https://www.youtube.com/@departamentdedibuix/videos';
  var css='#ig-barra{display:flex;flex-direction:column;gap:16px;max-width:100%}'+
  '#ig-barra a,#ig-barra form{display:block;margin:0;padding:0;text-decoration:none;border:0}'+
  '#ig-barra img,#ig-barra input[type=image]{width:100%;height:auto;display:block;border:0;padding:0;margin:0;background:none;box-shadow:none;border-radius:0;transition:transform .2s,filter .2s}'+
  '#ig-barra .igc:hover>img,#ig-barra form:hover input[type=image]{transform:translateY(-2px);filter:brightness(1.08)}'+
  '#ig-barra .iglic{font-size:13px;line-height:1.4;margin:8px 0 0;padding:0;text-align:justify;-webkit-hyphens:auto;hyphens:auto;opacity:.85}'+
  '#ig-barra .ig3d{position:relative}'+
  '#ig-barra .igcb{position:absolute;left:11.1%;top:18.2%;width:27.7%;perspective:700px}'+
  '#ig-barra .igcb img{filter:drop-shadow(0 0 10px rgba(51,204,255,.45));animation:igIn 1.1s cubic-bezier(.2,.8,.2,1) both,igFl 5s ease-in-out 1.2s infinite}'+
  '#ig-barra .ig3d:hover .igcb img{animation:igSw 1.8s ease-in-out infinite}'+
  '@keyframes igIn{from{opacity:0;transform:translateY(-25%) scale(.55) rotate(-15deg)}to{opacity:1;transform:none}}'+
  '@keyframes igFl{0%,100%{transform:translateY(0)}50%{transform:translateY(-3.5%)}}'+
  '@keyframes igSw{0%,100%{transform:rotateY(0) rotateX(0)}25%{transform:rotateY(20deg) rotateX(7deg)}75%{transform:rotateY(-20deg) rotateX(-7deg)}}';
  var html=
  '<div><a class="igc" href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es" target="_blank" rel="noopener license" title="Licencia Creative Commons BY-NC-SA 4.0"><img src="'+B+'blog_licencia.png" alt="Licencia CC BY-NC-SA 4.0"></a>'+
  '<p class="iglic" lang="es">Los materiales de infogeometria.blogspot.com tienen licencia Creative Commons Reconocimiento-NoComercial-CompartirIgual 4.0.</p></div>'+
  '<a class="igc ig3d" href="'+B+'infogeometria3d_beta.html" target="_blank" rel="noopener" title="Abrir infoGEOMETRIA\u00b3\u1d30, el programa 3D de la clase"><img src="'+B+'blog_programa3d.png" alt="infoGEOMETRIA\u00b3\u1d30 \u00b7 Programa 3D de la clase"><span class="igcb"><img src="'+B+'blog_cubo3d.png" alt=""></span></a>'+
  (YT?'<a class="igc" href="'+YT+'" target="_blank" rel="noopener" title="Canal de YouTube de INFOGEOMETRIA"><img src="'+B+'blog_youtube.png" alt="Canal de YouTube de INFOGEOMETRIA"></a>':'')+
  '<form action="https://www.paypal.com/cgi-bin/webscr" method="post" target="_top" title="Apoya INFOGEOMETRIA con un donativo (PayPal)">'+
  '<input type="hidden" name="cmd" value="_donations"><input type="hidden" name="business" value="MTZCUWFKS6KF6"><input type="hidden" name="currency_code" value="EUR">'+
  '<input type="image" src="'+B+'blog_donar.png" name="submit" alt="Donar a INFOGEOMETRIA con PayPal"></form>';
  function go(){var el=document.getElementById('ig-barra');if(!el) return;var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);el.innerHTML=html;}
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',go);else go();
})();

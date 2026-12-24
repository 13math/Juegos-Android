// Quien entra desde un navegador no debe quedarse con la página ampliada. Safari en iPhone no hace caso de user-scalable=no
(()=>{const vv=window.visualViewport,meta=document.querySelector('meta[name=viewport]'),base=meta.content,amplia=()=>vv&&vv.scale>1.02;
  // nada de ampliar con dos dedos; si ya está ampliada, sí se deja, para poder volver
  for(const e of['gesturestart','gesturechange'])document.addEventListener(e,x=>{if(!amplia())x.preventDefault()},{passive:false});
  document.addEventListener('touchmove',x=>{if(x.touches.length>1&&!amplia()&&x.cancelable)x.preventDefault()},{passive:false});
  document.addEventListener('dblclick',x=>x.preventDefault(),{passive:false});
  if(!vv)return;
  // si aun así se amplía, la página vuelve sola a su tamaño: reescribir la etiqueta hace que el navegador recalcule la escala
  let t=0;const mira=()=>{document.documentElement.classList.toggle('amplia',amplia());clearTimeout(t);if(amplia())t=setTimeout(()=>{if(!amplia())return;meta.content='width=device-width,initial-scale=1.001,minimum-scale=1.001,maximum-scale=1.001';setTimeout(()=>{meta.content=base;scrollTo(0,0)},80)},500)};
  vv.addEventListener('resize',mira);mira()})();

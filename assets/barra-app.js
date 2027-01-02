// Barra de la app en las fichas de ejercicios: sale al llegar a la técnica y se va al llegar al bloque final.
// No guarda nada ni avisa a nadie. En Android no sale: la app es solo para iPhone.
(() => {
  const barra = document.querySelector('.barra-app'), desde = document.querySelector('.ficha .tl'), hasta = document.querySelector('.app-cta');
  if (!barra || !desde || !hasta || /Android/i.test(navigator.userAgent)) return;
  let pedido = false, cerrada = false;
  const mirar = () => {
    pedido = false;
    barra.classList.toggle('on', !cerrada && desde.getBoundingClientRect().top < innerHeight * .5 && hasta.getBoundingClientRect().top > innerHeight);
  };
  const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(mirar); } };
  barra.querySelector('button').addEventListener('click', () => { cerrada = true; mirar(); });
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  mirar();
})();

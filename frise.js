/* Bandeau qui défile sans fin : il avance tout seul, et se fait glisser au doigt, à la souris ou au pavé tactile,
   dans les deux sens. La position est toujours ramenée dans la largeur d'un exemplaire du texte : il n'y a ni début
   ni fin, donc jamais de blanc, même après un long glissement.
   Sans ce script, le bandeau avance tout seul (animation CSS) et se fait glisser au doigt. */
(function () {
  var bande = document.querySelector('.defile');
  var piste = bande && bande.querySelector('.defile-piste');
  if (!piste || !window.PointerEvent) return;
  var DUREE = 44;            // secondes pour faire passer un exemplaire du texte, comme l'animation CSS
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)');
  var textes = piste.children;
  var largeur = 0, x = 0, elan = 0, prise = null, avant = 0, image = 0, visible = true;

  bande.classList.add('pilotee');
  bande.scrollLeft = 0;

  // Largeur exacte d'un exemplaire, et juste assez d'exemplaires pour couvrir l'écran.
  function mesurer() {
    var nouvelle = textes[0].getBoundingClientRect().width;
    if (!nouvelle) return;
    if (largeur) x = x / largeur * nouvelle;
    largeur = nouvelle;
    var utiles = Math.ceil(bande.clientWidth / largeur) + 1;
    while (textes.length < utiles) piste.appendChild(textes[textes.length - 1].cloneNode(true));
    for (var i = 0; i < textes.length; i++) textes[i].hidden = i >= utiles;
    placer();
  }

  function placer() {
    if (!largeur) return;
    x = ((x % largeur) + largeur) % largeur;
    piste.style.transform = 'translate3d(' + (-x) + 'px, 0, 0)';
  }

  function avancer(t) {
    var dt = Math.min((t - avant) / 1000, 0.05);
    avant = t;
    if (!prise) {
      if (Math.abs(elan) > 5) {
        x += elan * dt;
        elan *= Math.exp(-dt * 2.6);         // l'élan du geste s'éteint en douceur
      } else elan = 0;
      if (!calme.matches) x += largeur / DUREE * dt;
      placer();
    }
    image = visible ? requestAnimationFrame(avancer) : 0;
  }
  function lancer() {
    if (image || !visible) return;
    avant = performance.now();
    image = requestAnimationFrame(avancer);
  }

  bande.addEventListener('pointerdown', function (e) {
    if (prise || (e.pointerType === 'mouse' && e.button !== 0)) return;
    prise = { id: e.pointerId, x: e.clientX, t: e.timeStamp };
    elan = 0;
    bande.classList.add('glisse');
    bande.setPointerCapture(e.pointerId);
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  bande.addEventListener('pointermove', function (e) {
    if (!prise || e.pointerId !== prise.id) return;
    var ecart = prise.x - e.clientX, dt = (e.timeStamp - prise.t) / 1000;
    x += ecart;
    if (dt > 0) elan = 0.6 * elan + 0.4 * Math.max(-4000, Math.min(4000, ecart / dt));
    prise.x = e.clientX; prise.t = e.timeStamp;
    placer();
  });
  function lacher(e) {
    if (!prise || e.pointerId !== prise.id) return;
    if (e.type === 'pointercancel' || e.timeStamp - prise.t > 90 || calme.matches) elan = 0;   // doigt arrêté avant de lâcher
    prise = null;
    bande.classList.remove('glisse');
  }
  bande.addEventListener('pointerup', lacher);
  bande.addEventListener('pointercancel', lacher);

  bande.addEventListener('wheel', function (e) {          // glissement latéral au pavé tactile
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    x += e.deltaX; elan = 0;
    placer();
  }, { passive: false });

  mesurer();
  window.addEventListener('resize', mesurer);
  window.addEventListener('load', mesurer);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(mesurer);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (vus) {
      visible = vus[vus.length - 1].isIntersecting;
      lancer();
    }, { rootMargin: '200px' }).observe(bande);
  }
  lancer();
})();

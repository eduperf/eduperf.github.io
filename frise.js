/* Bandeau qui défile : on peut le faire glisser à la souris ou au doigt, vers la gauche comme vers la droite.
   Sans ce script, le bandeau avance tout seul et ne se fait glisser qu'au doigt, vers la gauche. */
(function () {
  var bande = document.querySelector('.defile');
  var piste = bande && bande.querySelector('.defile-piste');
  if (!piste) return;
  var DEPART = 3;            // on se place au quatrième exemplaire du texte : il y a de la marge des deux côtés
  var attente = 0, souris = null;

  function pas() { return piste.scrollWidth / piste.children.length; }   // largeur d'un exemplaire

  // Le texte se répète à l'identique : on ramène la position vers le milieu sans que rien ne bouge à l'œil.
  function recentrer() {
    var w = pas();
    if (!w) return;
    var x = bande.scrollLeft;
    var cible = DEPART * w + (((x - DEPART * w) % w) + w) % w;
    if (Math.abs(cible - x) > 1) bande.scrollLeft = cible;
  }

  recentrer();
  window.addEventListener('load', recentrer);

  bande.addEventListener('scroll', function () {
    clearTimeout(attente);
    if (!souris) attente = setTimeout(recentrer, 250);
  }, { passive: true });

  bande.addEventListener('pointerdown', function (e) {
    bande.classList.add('glisse');                       // le défilement automatique marque une pause
    if (e.pointerType !== 'mouse' || e.button !== 0) return;   // au doigt, le navigateur fait glisser lui-même
    souris = { x: e.clientX, gauche: bande.scrollLeft };
    bande.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  bande.addEventListener('pointermove', function (e) {
    if (souris) bande.scrollLeft = souris.gauche - (e.clientX - souris.x);
  });
  function fin() {
    bande.classList.remove('glisse');
    if (souris) { souris = null; recentrer(); }
  }
  bande.addEventListener('pointerup', fin);
  bande.addEventListener('pointercancel', fin);
})();

// Les visuels des articles : barres qui se déploient, détail au survol ou au toucher, simulateur.
(function () {
  var figures = document.querySelectorAll('.visuel');
  if ('IntersectionObserver' in window) {
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vu'); o.unobserve(e.target); } });
    }, { threshold: 0.3 });
    figures.forEach(function (f) { o.observe(f); });
  } else figures.forEach(function (f) { f.classList.add('vu'); });

  document.querySelectorAll('.v-parcours').forEach(function (g) {
    var lignes = g.querySelectorAll('.v-ligne'), note = g.querySelector('.v-note');
    lignes.forEach(function (l) {
      function choisir() {
        lignes.forEach(function (x) { x.classList.toggle('actif', x === l); });
        note.textContent = l.dataset.note;
      }
      ['click', 'focus', 'mouseenter'].forEach(function (ev) { l.addEventListener(ev, choisir); });
    });
  });

  // Mêmes hypothèses que dans l'article : 1 000 demandes, 50 % de rendez-vous fixés, 80 % tenus, 25 % d'inscriptions, 45 000 € de dépenses.
  var r = document.getElementById('simu-contact');
  if (r) r.addEventListener('input', function () {
    var ins = Math.round(1000 * r.value / 100 * 0.5 * 0.8 * 0.25), ecart = ins - 45;
    var cout = Math.round(45000 / ins).toString().replace(/(\d)(\d{3})$/, '$1\u00a0$2');
    document.getElementById('simu-taux').textContent = r.value + '\u00a0%';
    document.getElementById('simu-ins').textContent = ins;
    document.getElementById('simu-cout').textContent = cout + '\u00a0€';
    var n = Math.abs(ecart), mot = n > 1 ? ' inscriptions' : ' inscription';
    document.getElementById('simu-note').textContent = ecart === 0
      ? 'C’est l’exemple de départ : 45\u00a0% de contact, 45 inscriptions, 1\u00a0000\u00a0€ par inscription.'
      : 'Soit ' + n + mot + (ecart > 0 ? ' de plus' : ' de moins') + ' que dans l’exemple de départ (45\u00a0% de contact, 45 inscriptions, 1\u00a0000\u00a0€ par inscription).';
  });
})();

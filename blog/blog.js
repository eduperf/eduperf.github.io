// Les visuels des articles : barres qui se déploient, détail au survol ou au toucher, simulateur.
(function () {
  var figures = document.querySelectorAll('.visuel');
  if ('IntersectionObserver' in window) {
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vu'); o.unobserve(e.target); } });
    }, { threshold: 0.3 });
    figures.forEach(function (f) { o.observe(f); });
  } else figures.forEach(function (f) { f.classList.add('vu'); });

  document.querySelectorAll('.v-choix').forEach(function (g) {
    var lignes = g.querySelectorAll('button'), note = g.querySelector('.v-note');
    lignes.forEach(function (l) {
      function choisir() {
        lignes.forEach(function (x) { x.classList.toggle('actif', x === l); });
        note.textContent = l.dataset.note;
      }
      ['click', 'focus', 'mouseenter'].forEach(function (ev) { l.addEventListener(ev, choisir); });
    });
  });

  // Une inscription de plus, selon le nombre de rendez-vous (départ : 25 % de transformation).
  var n = document.getElementById('petits-rdv');
  if (n) n.addEventListener('input', function () {
    var rdv = +n.value, ins = rdv / 4, dec = function (x) { return x.toFixed(1).replace('.', ',').replace(',0', ''); };
    document.getElementById('petits-nb').textContent = rdv;
    document.getElementById('petits-avant-ins').textContent = 'avec ' + ins + ' inscriptions';
    document.getElementById('petits-apres').textContent = dec(100 * (ins + 1) / rdv) + '\u00a0%';
    document.getElementById('petits-apres-ins').textContent = 'avec ' + (ins + 1) + ' inscriptions';
    document.getElementById('petits-note').textContent = 'Une seule inscription de plus ajoute ' + dec(100 / rdv) + (100 / rdv >= 2 ? ' points.' : ' point.');
  });

  // Leads × taux d'inscription, comparé à l'objectif de 240 inscriptions.
  var leads = document.getElementById('obj-leads'), taux = document.getElementById('obj-taux');
  if (leads) [leads, taux].forEach(function (c) { c.addEventListener('input', function () {
    var ins = Math.round(leads.value * taux.value / 100), ecart = 240 - ins, n = Math.abs(ecart);
    document.getElementById('obj-leads-val').textContent = leads.value.replace(/(\d)(\d{3})$/, '$1\u00a0$2');
    document.getElementById('obj-taux-val').textContent = taux.value.replace('.', ',') + '\u00a0%';
    document.getElementById('obj-ins').textContent = ins;
    document.getElementById('obj-ecart').textContent = n;
    document.getElementById('obj-ecart-mot').textContent = ecart > 0 ? (n > 1 ? 'inscriptions manquantes' : 'inscription manquante')
      : ecart === 0 ? 'écart\u00a0: l’objectif est atteint' : (n > 1 ? 'inscriptions' : 'inscription') + ' de plus que l’objectif';
  }); });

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

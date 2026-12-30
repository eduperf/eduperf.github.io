/* Suivi des visites EduPerf. Il compte, avec GoatCounter (goatcounter.js) : les visites et leur provenance, les pages, les paliers de lecture et de temps sur les articles, fiche d'exercice vue, clics sur les boutons, inscriptions.

   Il n'envoie qu'un nom d'action et l'adresse de la page (« Lecture 50 /blog/… »), jamais un texte saisi, une adresse e-mail ou un identifiant.
   Il n'écrit rien sur l'appareil du visiteur, sauf son refus d'être compté, s'il le demande.
   Hors du domaine indiqué dans data-domaine, rien ne part : les actions s'affichent dans la console et dans window.suiviJournal.

   Fiche d'exercice : data-suivi="exercice-<article>" sur la section (exemple : exercice-appels).
   Lien « Partager par email » : data-partage="<article>" sur le lien (exemple : appels).
   Voir LISEZ-MOI.md. */
(function () {
  var balise = document.currentScript, domaine = balise && balise.dataset.domaine;
  var enLigne = !!domaine && location.hostname === domaine;
  var journal = window.suiviJournal = [], dejaVu = {};

  function refuse() {
    try { return localStorage.getItem('skipgc') === 't'; } catch (e) { return false; }
  }

  // L'adresse officielle de la page, sans paramètre ni marqueur de campagne.
  var canonique = document.querySelector('link[rel="canonical"]');
  var page = canonique ? new URL(canonique.href).pathname : location.pathname;

  var gc = window.goatcounter;
  if (gc && gc.get_data) {
    var donnees = gc.get_data;
    // Ni paramètres de l'adresse, ni largeur d'écran : GoatCounter les joindrait sinon à chaque envoi.
    gc.get_data = function (v) { var d = donnees(v); d.q = ''; d.s = ''; return d; };
  }
  function envoyer(v) {
    v.referrer = v.referrer || '';
    journal.push(v);
    if (!enLigne) console.info('[suivi, rien n’est envoyé]', v.path);
    else if (gc && gc.count) gc.count(v);
  }

  // Les paliers partent un par un, deux par seconde au plus ; le reste part quand la personne quitte la page.
  var file = [];
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') while (file.length) envoyer(file.shift());
  });

  // Chaque action compte une seule fois par page ouverte : trois clics sur « Appeler » font un appel.
  function noter(nom, passif) {
    if (dejaVu[nom] || refuse()) return;
    dejaVu[nom] = true;
    var v = { path: nom + ' ' + page, title: nom, event: true };
    if (passif) file.push(v); else envoyer(v);
  }

  // ---------- Page vue, et « Visite » si la personne arrive d'ailleurs (avec le seul nom du site d'où elle vient) ----------
  function arrivee() {
    if (refuse()) return;
    envoyer({ path: page, title: document.title });
    if (document.referrer.indexOf(location.origin + '/') === 0) return;
    var origine = '';
    try { var u = new URL(document.referrer); origine = u.protocol + '//' + u.host; } catch (e) {}
    envoyer({ path: 'Visite', title: 'Visite', referrer: origine, event: true });
  }
  if (document.visibilityState === 'visible') arrivee();
  else document.addEventListener('visibilitychange', function f() {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', f);
    arrivee();
  });

  // ---------- Clics ----------
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('a[href]');
    if (!el) return;
    var lien = el.getAttribute('href');
    // « Partager par email », avant le test mailto: : seul le mot « Partage » part, jamais l'objet ni le texte du message.
    if (el.hasAttribute('data-partage')) noter('Partage');
    else if (/^tel:/i.test(lien)) noter('Appel');
    else if (/^https:\/\/wa\.me\//i.test(lien)) noter('WhatsApp');
    else if (/^https:\/\/calendar\.google\.com\//i.test(lien)) noter('Rendez-vous');
    else if (/^mailto:/i.test(lien)) noter('Ecrire un email');
  });

  // ---------- Inscription : la page de confirmation s'ouvre (mais pas si on la recharge ou si on y revient) ----------
  if (/^\/(merci|thank-you)(\.html)?$/.test(location.pathname)) {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var depuisLeSite = document.referrer.indexOf(location.origin + '/') === 0;
    if (depuisLeSite && (!nav || nav.type === 'navigate')) noter('Inscription');
  }

  // ---------- Articles : temps actif, profondeur, fiche d'exercice ----------
  var article = document.querySelector('main.article article');
  var fiche = document.querySelector('[data-suivi]');
  if (fiche && !/^exercice-[a-z0-9-]+$/.test(fiche.getAttribute('data-suivi'))) {
    console.warn('[suivi] data-suivi inconnu :', fiche.getAttribute('data-suivi'));
    fiche = null;
  }
  if (article || fiche) {
    var TEMPS = [[30, 'Temps 30 s'], [60, 'Temps 1 min'], [120, 'Temps 2 min'], [180, 'Temps 3 min'], [240, 'Temps 4 min']];
    // « Vu » demande deux secondes : la fiche est en haut, un simple passage ne compte pas.
    var FICHE = [[2, 'Exercice vu'], [15, 'Exercice 15 s'], [30, 'Exercice 30 s'], [60, 'Exercice 1 min'], [120, 'Exercice 2 min']];
    var PALIERS = [25, 50, 75, 100];
    var ABSENCE = 120000;      // deux minutes sans aucun geste : la personne n'est plus devant l'écran
    var actif = 0, surFiche = 0, avant = performance.now(), geste = avant;

    // La fiche est à l'écran si l'on en voit au moins la moitié, ou si elle occupe au moins la moitié de l'écran (téléphone).
    var ficheVisible = function () {
      var r = fiche.getBoundingClientRect(), vu = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      return vu > 0 && (vu >= r.height / 2 || vu >= innerHeight / 2);
    };

    ['scroll', 'pointermove', 'pointerdown', 'keydown', 'touchstart'].forEach(function (t) {
      addEventListener(t, function () { geste = performance.now(); }, { passive: true });
    });

    setInterval(function () {
      if (file.length) envoyer(file.shift());
      var t = performance.now(), ecoule = Math.min(t - avant, 2000);   // plafond : une mise en veille n'ajoute pas des heures
      avant = t;
      if (document.visibilityState !== 'visible' || t - geste > ABSENCE) return;
      if (fiche && ficheVisible()) {
        surFiche += ecoule;
        window.suiviFiche = Math.round(surFiche / 1000);
        FICHE.forEach(function (p) { if (surFiche >= p[0] * 1000) noter(p[1], true); });
      }
      if (!article) return;
      actif += ecoule;
      window.suiviTemps = Math.round(actif / 1000);
      TEMPS.forEach(function (p) { if (actif >= p[0] * 1000) noter(p[1], true); });
      // Part de l'article passée à l'écran : ni le menu, ni la newsletter, ni le pied de page ne comptent.
      // Rien avant cinq secondes : ouvrir puis refermer n'est pas lire.
      if (actif >= 5000) {
        var r = article.getBoundingClientRect(), vu = 100 * (innerHeight - r.top) / r.height;
        PALIERS.forEach(function (p) { if (vu >= p - 0.5) noter('Lecture ' + p, true); });
      }
    }, 500);
    document.addEventListener('visibilitychange', function () { avant = geste = performance.now(); });
  }

  // ---------- Refus : bouton à placer dans les mentions légales (demande de la CNIL) ----------
  var bouton = document.querySelector('[data-suivi-refus]');
  if (bouton) {
    var en = document.documentElement.lang === 'en';
    var ecrire = function () {
      bouton.textContent = refuse() ? (en ? 'Count my visits again' : 'Compter de nouveau mes visites')
                                    : (en ? 'Stop counting my visits' : 'Ne plus compter mes visites');
    };
    bouton.hidden = false;
    ecrire();
    bouton.addEventListener('click', function () {
      try { if (refuse()) localStorage.removeItem('skipgc'); else localStorage.setItem('skipgc', 't'); } catch (e) {}
      ecrire();
    });
  }
})();

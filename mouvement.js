/* EduPerf — les trois animations de la page d'accueil.
   1) « Built to convert. » passe du teal au noir, de gauche à droite ; on peut le faire avancer au doigt.
   2) Le cercle de la méthode tourne d'un cran par étape ; sur téléphone, il suit le défilement des colonnes.
   3) La toile d'évaluation se trace quand on arrive dessus, puis passe d'un appel à l'autre : les notes évoluent.
      On revient d'un appel à l'autre en glissant sur la toile ou sur la note.
   Sans ce script, la page s'affiche comme avant : rien n'est caché tant que la classe « js » n'est pas posée. */
(function () {
  'use strict';

  var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;   // mouvement réduit demandé : états finaux, sans animation
  document.documentElement.classList.add('js');

  function mod(n, m) { return ((n % m) + m) % m; }
  function borne(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function douce(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function liste(racine, selecteur) { return Array.prototype.slice.call(racine.querySelectorAll(selecteur)); }

  /* Fait varier une valeur de 0 à 1 pendant « duree » millisecondes. Renvoie de quoi l'arrêter. */
  function varier(duree, pas, fin) {
    var debut = null, id = 0;
    function image(t) {
      if (debut === null) debut = t;
      var p = calme ? 1 : borne((t - debut) / duree, 0, 1);
      pas(douce(p));
      if (p < 1) id = requestAnimationFrame(image); else if (fin) fin();
    }
    id = requestAnimationFrame(image);
    return function () { cancelAnimationFrame(id); };
  }

  /* Lance « jouer » la première fois que le bloc est assez visible. */
  function entree(bloc, seuil, jouer, marge) {
    if (!('IntersectionObserver' in window)) { jouer(); return; }
    var vu = new IntersectionObserver(function (entrees) {
      if (entrees[0].isIntersecting) { vu.disconnect(); jouer(); }
    }, { threshold: seuil, rootMargin: marge || '0px' });
    vu.observe(bloc);
  }

  /* Glissement au doigt ou à la souris, dans le sens horizontal. Le défilement vertical de la page reste au navigateur. */
  function glisser(zone, o) {
    var d = null;
    zone.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      d = { x: e.clientX, id: e.pointerId, pris: false, cible: e.target };
      if (o.debut) o.debut();
    });
    zone.addEventListener('pointermove', function (e) {
      if (!d || e.pointerId !== d.id) return;
      var dx = e.clientX - d.x;
      if (!d.pris && Math.abs(dx) > 6) {
        d.pris = true;
        try { zone.setPointerCapture(d.id); } catch (erreur) { /* pointeur déjà relâché */ }
        zone.classList.add('glisse');
      }
      if (d.pris) o.bouge(dx, e);
    });
    function fin(e) {
      if (!d || e.pointerId !== d.id) return;
      var dx = e.clientX - d.x, pris = d.pris, cible = d.cible;
      d = null;
      zone.classList.remove('glisse');
      o.fin(pris ? dx : 0, !pris && e.type === 'pointerup', cible);
    }
    zone.addEventListener('pointerup', fin);
    zone.addEventListener('pointercancel', fin);
    zone.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }

  /* ---------- 1) « Built to convert. » : du teal au noir ---------- */
  (function () {
    var phrase = document.querySelector('.cover .geant');
    if (!phrase) return;
    /* La phrase est doublée : dessous en teal, dessus en noir, découverte de gauche à droite. */
    var texte = phrase.innerHTML;
    phrase.innerHTML = '<span class="encre-fond">' + texte + '</span><span class="encre-plein" aria-hidden="true">' + texte + '</span>';
    phrase.classList.add('encre');
    var p = 100, arret = null;
    function poser(valeur) {
      p = borne(valeur, 0, 100);
      phrase.style.setProperty('--p', p.toFixed(2));
      phrase.classList.toggle('plein', p >= 100);
    }
    function finir(duree) {
      if (arret) arret();
      var depart = p;
      arret = varier(duree, function (t) { poser(depart + (100 - depart) * t); });
    }
    if (calme) { poser(100); return; }
    poser(0);
    /* On attend la police (une seconde et demie au plus) : la phrase ne change pas de dessin en cours de route. */
    var parti = false;
    function partir() { if (parti) return; parti = true; entree(phrase, 0.35, function () { finir(1700); }); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(partir);
    setTimeout(partir, 1500);
    function sous(e) { var r = phrase.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; }
    glisser(phrase, {
      debut: function () { parti = true; if (arret) arret(); },
      bouge: function (dx, e) { poser(sous(e)); },
      fin: function () { finir(700 + 6 * (100 - p)); }
    });
  })();

  /* ---------- 2) Le cercle de la méthode : un anneau qui tourne autour d'un centre fixe ---------- */
  (function () {
    var cercle = document.querySelector('.methode .cycle'), cols = document.querySelector('.methode .colonnes');
    var disque = cercle && cercle.querySelector('.cycle-disque'), anneau = cercle && cercle.querySelector('.cycle-anneau');
    if (!disque || !anneau || !cols) return;
    var noms = liste(cercle, '[data-k]'), volets = liste(cols, ':scope > div');
    var position = 0, depart = 0, retour = 0;

    /* « p » compte les étapes : 0 = le cadre en haut, 1 = l'appel, 2 = l'analyse, 3 = le cadre à nouveau */
    function poser(p, anime) {
      anneau.style.transition = anime && !calme ? '' : 'none';
      anneau.style.transform = 'rotate(' + (-120 * p).toFixed(2) + 'deg)';
      var k = mod(Math.round(p), 3);
      noms.forEach(function (n) { n.classList.toggle('actif', +n.getAttribute('data-k') === k); });
    }
    /* Légère inclinaison pendant le geste : de la profondeur, sans 3D véritable */
    function pencher(degres, anime) {
      disque.style.transition = anime && !calme ? '' : 'none';
      disque.style.transform = degres ? 'perspective(700px) rotateY(' + degres.toFixed(2) + 'deg)' : '';
    }
    function defile() { return cols.scrollWidth > cols.clientWidth + 4; }          // téléphone : une colonne à l'écran
    function largeur() { return volets[1].offsetLeft - volets[0].offsetLeft; }
    function marquer(k) { volets.forEach(function (v, i) { v.classList.toggle('actif', i === k); }); }

    function aller(n, anime) {
      if (defile()) {
        position = borne(n, 0, 2);
        cols.scrollTo({ left: position * largeur(), behavior: calme || anime === false ? 'auto' : 'smooth' });
      } else {
        position = n;
        poser(position, anime !== false);
      }
      marquer(mod(position, 3));
    }
    /* Vers l'étape k par le plus court chemin : le cycle recommence après l'analyse. */
    function vers(k) {
      if (defile()) return aller(k);
      var ecart = mod(k - position, 3);
      aller(position + (ecart === 2 ? -1 : ecart));
    }

    /* Sur téléphone, c'est le défilement des colonnes qui fait tourner le cercle, en continu. */
    cols.addEventListener('scroll', function () {
      if (!defile()) return;
      var p = cols.scrollLeft / largeur();
      poser(p, false);
      marquer(mod(Math.round(p), 3));
    }, { passive: true });

    glisser(cercle, {
      debut: function () { clearTimeout(retour); depart = defile() ? cols.scrollLeft : position; },
      bouge: function (dx) {
        pencher(borne(dx / 7, -16, 16), false);
        if (defile()) {
          cols.style.scrollSnapType = 'none';
          cols.style.scrollBehavior = 'auto';
          cols.scrollLeft = depart - dx * (largeur() / 170);
        } else {
          poser(depart - dx / 170, false);
        }
      },
      fin: function (dx, clic, cible) {
        pencher(0, true);
        if (clic) {
          var t = cible && cible.closest ? cible.closest('[data-k]') : null;
          if (t) vers(+t.getAttribute('data-k'));
          return;
        }
        var saut = Math.abs(dx) > 45 ? (dx < 0 ? 1 : -1) : 0;
        if (defile()) {
          cols.style.scrollBehavior = '';
          aller(Math.round(depart / largeur()) + saut);
          retour = setTimeout(function () { cols.style.scrollSnapType = ''; }, 700);
        } else {
          aller(Math.round(depart) + saut);
        }
      }
    });

    volets.forEach(function (v, i) {
      v.addEventListener('click', function (e) {
        var lien = e.target.closest('.pas a');
        if (lien) {                                         // flèches du téléphone : colonne d'avant ou d'après
          var cible = document.getElementById(lien.getAttribute('href').slice(1));
          if (volets.indexOf(cible) < 0) return;
          e.preventDefault();
          aller(volets.indexOf(cible));
        } else if (!defile()) {
          vers(i);
        }
      });
    });

    /* Au départ, l'étape en cours est toujours « 1) Le cadre » : colonnes ramenées à la première,
       même si le navigateur avait gardé une autre position (rechargement, retour en arrière). */
    function premiere() {
      position = 0;
      cols.style.scrollBehavior = 'auto';
      cols.scrollLeft = 0;
      cols.style.scrollBehavior = '';
      marquer(0);
    }
    premiere();
    window.addEventListener('pageshow', function (e) { if (e.persisted) { premiere(); poser(0, false); } });
    if (calme) { poser(0, false); return; }
    /* Le cercle arrive par un petit quart de tour, sans jamais passer par une autre étape : le cadre reste en haut et en gras. */
    anneau.style.opacity = '0';
    poser(-0.3, false);
    entree(cercle, 0.5, function () { anneau.style.opacity = ''; poser(defile() ? cols.scrollLeft / largeur() : position, true); });
  })();

  /* ---------- 3) La toile d'évaluation ---------- */
  (function () {
    var bloc = document.querySelector('.eval');
    var zone = bloc && bloc.querySelector('.eval-toile'), svg = zone && zone.querySelector('svg');
    var forme = svg && svg.querySelector('.toile-forme');
    var appels = bloc ? liste(bloc, '.eval-appels li').map(function (li) {
      return { note: +li.getAttribute('data-note'), verdict: li.textContent,
               v: li.getAttribute('data-v').split(',').map(Number) };
    }) : [];
    if (!forme || appels.length < 2) return;
    var points = liste(svg, '.toile-points circle');
    var grille = bloc.querySelector('.eval-grille'), note = bloc.querySelector('.eval-score strong'), verdict = bloc.querySelector('.eval-verdict');
    var fleches = liste(bloc, '.eval-fleches button');
    var v = [0, 0, 0, 0, 0, 0], n = 0, rang = -1, arret = null, attentes = [];

    function tracer() {
      var pts = v.map(function (x, k) {
        var a = (-90 + 60 * k) * Math.PI / 180;
        return [(150 + 100 * x * Math.cos(a)).toFixed(1), (150 + 100 * x * Math.sin(a)).toFixed(1)];
      });
      forme.setAttribute('points', pts.map(function (p) { return p.join(','); }).join(' '));
      points.forEach(function (c, k) { c.setAttribute('cx', pts[k][0]); c.setAttribute('cy', pts[k][1]); });
      note.textContent = Math.round(n);
    }
    function ecrire(a) { verdict.textContent = a.verdict; }
    function montrer(k, duree) {
      k = borne(k, 0, appels.length - 1);
      fleches.forEach(function (b) { var suivant = k + (+b.getAttribute('data-sens')); b.disabled = suivant < 0 || suivant > appels.length - 1; });
      if (k === rang) return;
      rang = k;
      var a = appels[k], v0 = v.slice(), n0 = n;
      if (arret) arret();
      if (calme) ecrire(a);
      else { bloc.classList.add('change'); attentes.push(setTimeout(function () { ecrire(a); bloc.classList.remove('change'); }, 220)); }
      arret = varier(duree || 800, function (t) {
        v = v0.map(function (x, j) { return x + (a.v[j] - x) * t; });
        n = n0 + (a.note - n0) * t;
        tracer();
      });
    }
    function oublier() { attentes.forEach(clearTimeout); attentes = []; bloc.classList.remove('change'); }
    function pas(sens) { var ici = rang < 0 ? 0 : rang; oublier(); bloc.classList.add('joue'); ecrire(appels[ici]); montrer(ici + sens); }

    /* Le geste part de la toile comme de la note : toute la grille se fait glisser. */
    glisser(grille, {
      bouge: function (dx) { svg.style.transform = 'perspective(900px) rotateY(' + borne(dx / 7, -20, 20).toFixed(2) + 'deg)'; },
      fin: function (dx) { svg.style.transform = ''; if (Math.abs(dx) > 40) pas(dx < 0 ? 1 : -1); }
    });
    fleches.forEach(function (b) { b.addEventListener('click', function () { pas(+b.getAttribute('data-sens')); }); });

    bloc.classList.add('eval-anime');
    if (calme) { bloc.classList.add('joue'); montrer(appels.length - 1); return; }
    ecrire(appels[0]); tracer();
    fleches.forEach(function (b) { b.disabled = true; });
    /* Départ quand la note est entièrement à l'écran, un peu au-dessus du bas : on voit l'animation depuis son début. */
    entree(note, 1, function () {
      bloc.classList.add('joue');
      /* La toile se trace, puis les appels se suivent : on finit sur le dernier, celui que la page montre sans script. */
      attentes.push(setTimeout(function () { montrer(0, 900); }, 800));
      attentes.push(setTimeout(function () { montrer(1); }, 2500));
      attentes.push(setTimeout(function () { montrer(2); }, 4100));
    }, '0px 0px -12% 0px');
  })();
})();

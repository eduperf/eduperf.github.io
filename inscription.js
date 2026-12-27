/* Inscription à l'article mensuel : l'adresse part vers le formulaire, puis la page de confirmation du site s'ouvre.
   Google ne laisse pas lire sa réponse depuis un autre site ; si l'envoi échoue (réseau coupé, adresse bloquée),
   le formulaire s'envoie de la façon ordinaire. Sans ce script, la confirmation de Google Forms s'ouvre dans un onglet. */
(function () {
  var formulaire = document.querySelector('.abonnement-form');
  if (!formulaire || !window.fetch || !window.FormData || !window.URLSearchParams) return;
  var bouton = formulaire.querySelector('button');
  var confirmation = document.documentElement.lang === 'en' ? '/thank-you.html' : '/merci.html';

  formulaire.addEventListener('submit', function (e) {
    e.preventDefault();
    if (bouton.disabled) return;              // un double clic n'inscrit pas deux fois
    bouton.disabled = true;
    fetch(formulaire.action, { method: 'POST', mode: 'no-cors', credentials: 'omit', body: new URLSearchParams(new FormData(formulaire)) })
      .then(function () { location.href = confirmation; }, function () {
        bouton.disabled = false;
        formulaire.target = '_self';
        formulaire.submit();
      });
  });
  // Retour en arrière depuis la confirmation : le formulaire est de nouveau vide et prêt.
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) { bouton.disabled = false; formulaire.reset(); }
  });
})();

// Le menu s'ouvre et se ferme sans script. Ce script le referme seulement quand on choisit une rubrique.
(function () {
  var menu = document.getElementById('menu');
  if (!menu || !menu.hidePopover) return;
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) menu.hidePopover();
  });
})();

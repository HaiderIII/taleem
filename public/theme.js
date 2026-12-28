/* Le thème choisi (jour ou nuit), posé avant le premier affichage pour éviter l'éclair blanc.
   Dans un fichier à part : la politique de sécurité du site refuse les scripts écrits dans la page. */
(function () {
  try {
    if (localStorage.getItem('taleem-theme') === 'nuit') {
      document.documentElement.dataset.theme = 'nuit'
      document.querySelector('meta[name="theme-color"]').setAttribute('content', '#10141F')
    }
  } catch (e) { /* stockage refusé : le site reste en jour */ }
})()

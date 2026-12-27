// A shared link: /play/<game>/?<id> goes straight on to the game. The page itself only carries the picture and the words
// that Discord, X and Reddit show (scripts/share_pages.py). Only an id of the right shape is passed on, never an address.
(function () {
  var d = document.documentElement.dataset, id = location.search.replace(/^\?/, '').split('&')[0].replace(/=$/, '');
  var to = d.to && d.id && new RegExp('^(?:' + d.id + ')$', 'i').test(id) ? d.to + id : d.bare;
  location.replace(new URL(to, location.href).href);
  addEventListener('DOMContentLoaded', function () { var a = document.querySelector('a'); if (a) a.href = to; });
})();

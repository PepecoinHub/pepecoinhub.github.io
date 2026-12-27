// pepecoinhub.com/pondOS (owner, 2026-12-27): the name people know, printed on the diary pictures. It opens PondOS at /meme/
// and keeps what follows the address (?beta=.., #lan). GitHub Pages tells big letters from small ones, so 404.html loads this
// too: /pondos and /PONDOS arrive as well.
(function () {
  if (/^\/pondos(\/(index\.html)?)?$/i.test(location.pathname)) location.replace('/meme/' + location.search + location.hash);
})();

// Short invite links: pepecoinhub.com/s?CODE  →  /scrypt/?r=CODE (the referral code is 7 hex characters).
(function () {
  var c = (location.search.replace(/^\?/, '') || location.hash.replace(/^#/, '')).split('&')[0];
  location.replace('../scrypt/' + (/^[0-9a-f]{7}$/.test(c) ? '?r=' + c : ''));
})();

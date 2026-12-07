// Price page, "Market details" block: PEP's 24h range, volume, rank, supply, all-time low, price and
// market cap changes from 1 hour to 1 year, and 24h volume by exchange. Everything comes from
// data/pep-market.json, which the hourly workflow writes (scripts/fetch_quotes.py), so visitors never ask
// CoinGecko themselves. scripts/prebake.mjs runs compute() below to put the same figures into the plain HTML.
// The coin next to the range is clickable: it flies out, spins four times, lands frog side up and winks.
(function () {
  'use strict';
  var T = {
    en: { loc: 'en-US', status: 'Figures from {t} UTC · CoinGecko, refreshed every hour.', exNone: 'Exchange volumes could not be loaded right now.', of: '{p}% of volume', unranked: 'not ranked' },
    pl: { loc: 'pl-PL', status: 'Dane z {t} UTC · CoinGecko, odświeżane co godzinę.', exNone: 'Nie udało się teraz wczytać wolumenu giełd.', of: '{p}% wolumenu', unranked: 'brak pozycji' },
    es: { loc: 'es-ES', status: 'Datos del {t} UTC · CoinGecko, se actualizan cada hora.', exNone: 'Ahora mismo no se pudo cargar el volumen por exchange.', of: '{p} % del volumen', unranked: 'sin puesto' },
    de: { loc: 'de-DE', status: 'Werte vom {t} UTC · CoinGecko, stündlich aktualisiert.', exNone: 'Die Börsenvolumen konnten gerade nicht geladen werden.', of: '{p} % des Volumens', unranked: 'ohne Rang' },
    fr: { loc: 'fr-FR', status: 'Chiffres du {t} UTC · CoinGecko, mis à jour toutes les heures.', exNone: 'Les volumes par plateforme n’ont pas pu être chargés.', of: '{p} % du volume', unranked: 'non classé' },
    it: { loc: 'it-IT', status: 'Dati del {t} UTC · CoinGecko, aggiornati ogni ora.', exNone: 'Al momento non è stato possibile caricare i volumi per exchange.', of: '{p}% del volume', unranked: 'senza posizione' },
    tr: { loc: 'tr-TR', status: 'Veriler {t} UTC · CoinGecko, her saat güncellenir.', exNone: 'Borsa hacimleri şu an yüklenemedi.', of: 'hacmin %{p} kadarı', unranked: 'sırasız' },
    zh: { loc: 'zh-CN', status: '数据时间 {t} UTC · CoinGecko，每小时更新。', exNone: '暂时无法加载各交易所的成交量。', of: '占成交量 {p}%', unranked: '未排名' }
  };
  // PEP adds 10,000 coins a block, one block a minute: the supply a period ago, in minutes
  var PERIODS = [['1h', 60], ['24h', 1440], ['7d', 10080], ['14d', 20160], ['30d', 43200], ['1y', 525600]];
  var PER_MINUTE = 10000;

  function usd(v, loc) {
    var o = { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' };
    if (v >= 1000) { o.notation = 'compact'; o.maximumSignificantDigits = 3; }
    else if (v >= 1) o.maximumFractionDigits = 2;
    else o.maximumSignificantDigits = 4;
    return new Intl.NumberFormat(loc, o).format(v);
  }
  function pct(v, loc) {
    return new Intl.NumberFormat(loc, { maximumFractionDigits: Math.abs(v) < 10 ? 2 : 1, signDisplay: 'exceptZero' }).format(v) + '%';
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function ok(v) { return typeof v === 'number' && isFinite(v); }
  function langKey(tag) { tag = String(tag || 'en').toLowerCase(); return tag.indexOf('zh') === 0 ? 'zh' : (T[tag.split('-')[0]] ? tag.split('-')[0] : 'en'); }

  // d: data/pep-market.json; supply: the newest on-chain supply if the caller has a fresher one.
  // Returns plain values, so the browser and the build fill the page the same way.
  function compute(d, lang, supply) {
    var t = T[langKey(lang)], loc = t.loc, text = {}, cls = {}, pos = null, ex = '';
    var S = supply > 0 ? supply : d.supply;
    var dash = '–';
    var day = function (iso) { return new Date(iso).toLocaleDateString(loc, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }); };
    text.price = ok(d.price) && d.price > 0 ? usd(d.price, loc) : dash;
    var c24 = (d.change || {})['24h'];
    text.p24 = ok(c24) ? pct(c24, loc) : ''; cls.p24 = ok(c24) ? (c24 > 0 ? 'up' : c24 < 0 ? 'down' : '') : '';
    text['range-low'] = ok(d.low_24h) ? usd(d.low_24h, loc) : dash;
    text['range-high'] = ok(d.high_24h) ? usd(d.high_24h, loc) : dash;
    if (ok(d.low_24h) && ok(d.high_24h) && ok(d.price) && d.high_24h > d.low_24h) {
      pos = Math.max(0, Math.min(100, (d.price - d.low_24h) / (d.high_24h - d.low_24h) * 100));
      pos = Math.round(pos * 10) / 10;
    }
    text.vol = ok(d.volume_24h) && d.volume_24h > 0 ? usd(d.volume_24h, loc) : dash;
    text.rank = ok(d.rank) ? '#' + d.rank.toLocaleString(loc) : t.unranked;
    text.supply = S > 0 ? new Intl.NumberFormat(loc, { notation: 'compact', maximumFractionDigits: 2 }).format(S) + ' PEP' : dash;
    text.atl = ok(d.atl) && d.atl > 0 ? usd(d.atl, loc) : dash;
    text['atl-date'] = d.atl_date ? day(d.atl_date) : '';
    var ch = d.change || {};
    PERIODS.forEach(function (p) {
      var v = ch[p[0]];
      if (!ok(v)) { text['p-' + p[0]] = text['m-' + p[0]] = dash; return; }
      text['p-' + p[0]] = pct(v, loc); cls['p-' + p[0]] = v > 0 ? 'up' : v < 0 ? 'down' : '';
      var then = S - PER_MINUTE * p[1];
      if (S > 0 && then > 0) {
        var m = ((1 + v / 100) * S / then - 1) * 100;
        text['m-' + p[0]] = pct(m, loc); cls['m-' + p[0]] = m > 0 ? 'up' : m < 0 ? 'down' : '';
      } else text['m-' + p[0]] = dash;
    });
    var rows = Array.isArray(d.exchanges) ? d.exchanges : [];
    if (rows.length) {
      var max = Math.max.apply(null, rows.map(function (r) { return r.share || 0; })) || 1;
      ex = rows.map(function (r) {
        return '<li><span class="pm-exn">' + esc(r.name) + '</span><span class="pm-exbar"><i style="width:' +
          Math.max(2, Math.round((r.share || 0) / max * 1000) / 10) + '%"></i></span><span class="pm-exv"><b>' +
          esc(usd(r.volume, loc)) + '</b> <small>' + esc(t.of.replace('{p}', (r.share || 0).toLocaleString(loc))) + '</small></span></li>';
      }).join('');
    } else ex = '<li class="pm-exnone">' + esc(t.exNone) + '</li>';
    text.status = d.updated_at ? t.status.replace('{t}', new Date(d.updated_at).toLocaleString(loc, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })) : '';
    return { text: text, cls: cls, pos: pos, ex: ex };
  }

  var api = { compute: compute };
  if (typeof window !== 'undefined') window.PepMarket = api;
  if (typeof document === 'undefined' || !document.getElementById || !document.getElementById('pm')) return;

  var base = new URL('.', document.currentScript.src).href;
  function fill(r) {
    Array.prototype.forEach.call(document.querySelectorAll('#pm [data-pm]'), function (el) {
      var k = el.getAttribute('data-pm');
      if (!(k in r.text)) return;
      el.textContent = r.text[k];
      el.className = 'pm-v' + (r.cls[k] ? ' ' + r.cls[k] : '');
    });
    var mark = document.getElementById('pm-mark');
    if (mark) { mark.hidden = r.pos == null; if (r.pos != null) mark.style.left = r.pos + '%'; }
    var list = document.getElementById('pm-ex');
    if (list) list.innerHTML = r.ex;
  }
  // mini charts in the changes table, from the chart file the price chart uses (data/price-live.json)
  var SPAN = { '1h': 36e5, '24h': 864e5, '7d': 6048e5, '14d': 12096e5, '30d': 2592e6, '1y': 31536e6 };
  var FROM = { '1h': '1', '24h': '1', '7d': '30', '14d': '30', '30d': '30', '1y': '365' };
  function spark(pts) {
    var w = 84, h = 26, lo = Infinity, hi = -Infinity, t0 = pts[0][0], t1 = pts[pts.length - 1][0];
    pts.forEach(function (p) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); });
    var d = pts.map(function (p, i) {
      return (i ? 'L' : 'M') + ((p[0] - t0) / (t1 - t0 || 1) * w).toFixed(1) + ' ' + (hi > lo ? (2 + (hi - p[1]) / (hi - lo) * (h - 4)) : h / 2).toFixed(1);
    }).join('');
    var up = pts[pts.length - 1][1] >= pts[0][1];
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" aria-hidden="true" class="' + (up ? 'up' : 'down') + '"><path d="' + d + '"/></svg>';
  }
  function sparks() {
    fetch(base + 'data/price-live.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (f) {
      var s = f && f.series && f.series['pepecoin-network'];
      if (!s) return;
      Array.prototype.forEach.call(document.querySelectorAll('#pm [data-sp]'), function (td) {
        var k = td.getAttribute('data-sp'), ser = s[FROM[k]] || [];
        var end = ser.length ? ser[ser.length - 1][0] : 0;
        var pts = ser.filter(function (p) { return p[0] >= end - SPAN[k]; });
        if (pts.length >= 3) td.innerHTML = spark(pts);
      });
    }).catch(function () { /* no mini charts, the numbers stay */ });
  }
  sparks();
  function load() {
    fetch(base + 'data/pep-market.json', { cache: 'no-cache' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(function (d) {
      if (d && d.schema === 1) fill(compute(d, document.documentElement.lang));
    }).catch(function () { /* the figures baked into the page stay */ });
  }
  load();
  setInterval(function () { if (!document.hidden) load(); }, 15 * 60000);

  /* ---------- the coin: select it to spin, then it winks ---------- */
  var btn = document.getElementById('pm-coin'), busy = false;
  if (!btn || !window.PEP_COIN) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SPARKLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" fill="#fff"/></svg>';
  btn.innerHTML = '<span class="pm-c" aria-hidden="true"><span class="pm-fly"><span class="pm-glow"></span>' +
    '<span class="pm-cn"><span class="pm-face pm-front">' + window.PEP_COIN.frog + '</span><span class="pm-face pm-back">' + window.PEP_COIN.p + '</span></span>' +
    '<span class="pm-spk pm-s1">' + SPARKLE + '</span><span class="pm-spk pm-s2">' + SPARKLE + '</span></span></span>';
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  function wink(root, sparkles) {
    var eye = root.querySelector('.pep-eye'), cover = root.querySelector('.pep-cover'), lid = root.querySelector('.pep-lid');
    if (!eye || !cover || !lid) return Promise.resolve();
    var o = { duration: 900, fill: 'none' };
    var anims = [
      eye.animate([{ transform: 'scaleY(1)', opacity: 1 }, { transform: 'scaleY(0.05)', opacity: 0, offset: 0.14 },
        { transform: 'scaleY(0.05)', opacity: 0, offset: 0.78 }, { transform: 'scaleY(1.06)', opacity: 1, offset: 0.92 },
        { transform: 'scaleY(1)', opacity: 1 }], o),
      cover.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], o),
      lid.animate([{ opacity: 1, strokeDashoffset: 1 }, { opacity: 1, strokeDashoffset: 0, offset: 0.2 },
        { opacity: 1, strokeDashoffset: 0, offset: 0.76 }, { opacity: 0, strokeDashoffset: 0 }], o)
    ];
    if (sparkles) Array.prototype.forEach.call(root.querySelectorAll('.pm-spk'), function (s, i) {
      anims.push(s.animate([{ opacity: 0, transform: 'scale(0) rotate(0deg)' }, { opacity: 1, transform: 'scale(1.15) rotate(40deg)', offset: 0.45 },
        { opacity: 0, transform: 'scale(0) rotate(90deg)' }], { duration: 650, delay: 140 + i * 110, fill: 'none' }));
    });
    return Promise.all(anims.map(function (a) { return a.finished.catch(function () {}); }));
  }
  btn.addEventListener('click', function () {
    var badge = btn.querySelector('.pm-c');
    if (!badge || busy || typeof badge.animate !== 'function') return;
    busy = true;
    var done = function () { busy = false; btn.classList.remove('flying'); };
    if (reduce) { wink(badge, false).then(done); return; }
    btn.classList.add('flying');
    var fly = badge.querySelector('.pm-fly'), rb = badge.getBoundingClientRect();
    var size = Math.min(210, innerWidth * 0.55), grow = size / rb.width;
    var cx = rb.left + rb.width / 2, cy = rb.top + rb.height / 2;
    var tx = clamp(cx, size / 2 + 10, innerWidth - size / 2 - 10), ty = clamp(cy, size / 2 + 10, innerHeight - size / 2 - 10);
    var rest = rb.width / fly.offsetWidth;
    var home = 'translate(0, 0) scale(' + rest + ')', there = 'translate(' + (tx - cx) + 'px, ' + (ty - cy) + 'px) scale(' + rest * grow + ')';
    var flight = fly.animate([
      { transform: home, easing: 'cubic-bezier(.2,.9,.3,1.25)' }, { transform: there, offset: 0.13 },
      { transform: there, offset: 0.84, easing: 'cubic-bezier(.5,0,.3,1)' }, { transform: home }
    ], { duration: 3500, fill: 'none' });
    var spin = badge.querySelector('.pm-cn').animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(1440deg)' }],
      { delay: 420, duration: 1500, easing: 'cubic-bezier(.12,.75,.2,1)', fill: 'none' });
    badge.querySelector('.pm-glow').animate(
      [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 0.9, transform: 'scale(1.05)', offset: 0.25 }, { opacity: 0, transform: 'scale(1.7)' }],
      { delay: 1900, duration: 700, fill: 'none' });
    spin.finished.then(function () { return new Promise(function (r) { setTimeout(r, 120); }); }).then(function () { return wink(badge, true); }).catch(function () {});
    flight.finished.catch(function () {}).then(done);
  });
})();

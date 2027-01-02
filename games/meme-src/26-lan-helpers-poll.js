  // ---------- LAN Party: the PEP Games lobby chat in a window ----------
  // Same chat as PEP Games (Supabase gry_lobby_chat / gry_lobby_say). Reading is open to everyone; writing
  // needs a PEP Games sign-in (Discord, or a guest nickname), which lives in this browser's storage.
  var EMO = ' gmfren heart shh wen facts hmm sleepy bigbrain balloons juicebox brb chonky comfy explorer backpack peek ready waiting pep cheer torch hug chair crayon smoke scream serious hurry news loading crowd ';
  function anySession() {
    try { var s = JSON.parse(localStorage.getItem(SB_STORE) || 'null'); if (s && s.access_token && s.expires_at * 1000 > Date.now() + 30000) return s; } catch (e) {}
    return null;
  }
  function visitorId() {
    var v = ''; try { v = localStorage.getItem('pepgry-visitor') || ''; if (!v && window.crypto && crypto.randomUUID) { v = crypto.randomUUID(); localStorage.setItem('pepgry-visitor', v); } } catch (e) {}
    return v;
  }
  // the Haze Wallet edge function (tip checks), used by LAN Party and PEP Spotted
  function hazeInvoke(body) {
    var s = anySession();
    if (!s) return Promise.reject(new Error('Sign in with Discord first.'));
    return fetch(SB_URL + '/functions/v1/haze-wallet', { method: 'POST',
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body) }).then(function (r) { return r.json().then(function (d) { if (!r.ok || d.error) throw new Error(d.error || 'The tip could not be checked.'); return d; }); });
  }
  // Frog Post (PepeGochi, games/supabase/update_pepegochi_post.sql): tip a chosen Discord fren from their Passport,
  // with no chat message needed. Same Haze review and the same on-chain confirmation as a chat tip; the fren's
  // PepeGochi then shows it as a parcel. Loaded on the first use only; no group tips, so no drop feed polling.
  var postTips = null;
  // gry_pepmas_stats is the same answer for everybody (cached on the server for 15 s): one call per minute per page,
  // shared by every window that shows it, instead of one per window (Supabase logs, 12 Dec 2026). A failed call is not kept.
  var pmStatsP = null, pmStatsAt = 0;
  // ---------- Pepmas Eve poll (owner, 2026-12-19): 100 votes in the poll pinned in LAN Party unlock the bonus pool of
  // Pepmas Eve. At 100 votes Santa "arrives": the PEP-TV ad santa_came.mpg joins the folder. The festive line in the drop
  // window was removed on Pepmas Eve (owner, 24 Dec 2026): the drop it announced is open. The count is the server's (gry_chat_poll_pinned).
  var PE_POLL = 'cp_pepmas_eve', PE_KEY = 'pondos-pe-santa', peP = null, peAt = 0, peSt = null, lanPinReq = false, lanPinHook = null;
  function peReached() { try { return localStorage.getItem(PE_KEY) === '1'; } catch (e) { return false; } }
  function peLoad() {
    if (!peP || Date.now() - peAt > 60000) {
      peAt = Date.now();
      peP = chatRpc('gry_chat_poll_pinned', {}).then(function (p) {
        if (p && p.id === PE_POLL && p.goal) {
          peSt = { votes: Math.min(p.voters || 0, p.goal), goal: p.goal, open: !!p.open, canVote: !!p.can_vote };
          if ((p.voters || 0) >= p.goal) { try { localStorage.setItem(PE_KEY, '1'); } catch (e) {} peSt.reached = true; }
        } else peSt = peReached() ? { reached: true } : null;
        if (peSt && peSt.reached) peAddAd();
        return peSt;
      }, function () { peP = null; return peReached() ? { reached: true } : null; });
    }
    return peP;
  }
  // LAN Party opens (or comes forward) with the pinned poll unfolded
  function pePollOpen() {
    lanPinReq = true; lanParty();
    setTimeout(function () { if (lanPinHook) lanPinHook(); }, 0);
  }
  function peAddAd() {
    if (!ADS || !PE_AD || adByFile(PE_AD.file) >= 0) return;
    ADS.unshift(PE_AD); adBadges();
  }
  function pepmasStats() {
    if (!pmStatsP || Date.now() - pmStatsAt > 60000) {
      pmStatsAt = Date.now();
      pmStatsP = chatRpc('gry_pepmas_stats').catch(function (e) { pmStatsP = null; throw e; });
    }
    return pmStatsP;
  }
  function chatRpc(name, args) {
    var s = anySession(), h = { apikey: SB_KEY, 'Content-Type': 'application/json' };
    if (s) h.Authorization = 'Bearer ' + s.access_token;
    return fetch(SB_URL + '/rest/v1/rpc/' + name, { method: 'POST', headers: h, body: JSON.stringify(args) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error((j && j.message) || 'The chat cannot be reached right now'); return j; });
    });
  }
  // The chat doorbell (Supabase Realtime, private channel "lobby-chat"): the database rings it when a message is
  // written or hidden, so an open LAN Party asks once instead of every 4 seconds. Listening only, as an anonymous
  // visitor; the Supabase script is loaded the first time the chat opens. If anything fails, the chat keeps polling.
  var bellSb = null;
  function lobbyBell(onRing, onState) {
    var ch = null, gone = false;
    var load = window.supabase ? Promise.resolve() : new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = BASE + 'games/vendor/supabase-2.117.3.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc);
    });
    load.then(function () {
      if (gone) return;
      if (!bellSb) bellSb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'pondos-bell' } });
      ch = bellSb.channel('lobby-chat', { config: { private: true } });
      ch.on('broadcast', { event: '*' }, function (m) { onRing(m.event, m.payload); });
      ch.subscribe(function (st) { onState(st === 'SUBSCRIBED'); });
    }).catch(function () { onState(false); });
    return function () { gone = true; onState(false); if (ch && bellSb) bellSb.removeChannel(ch); ch = null; };
  }
  // the Pepe emotes from Pepecoin.com's "Pepe Emojis for Reddit" set (scripts/build_chat_emotes.py), self-hosted as webp.
  // The old frog-crew codes above still draw (old messages, PEP Games); the picker offers the Pepes.
  var PEPE_EMO = null, pepeEmoP = null, EMO_DIR = BASE + 'meme/emotes/', EMO_V = '?v=20261109pe';
  // GIFs from KLIPY (owner, 2026-12-17): a message that is only [gif:<path>] is drawn as that GIF, from KLIPY's server
  // only. The server takes only GIFs that its gif-search function handed out (games/supabase/update_lobby_gifs.sql).
  var GIF_RE = /^\[gif:([0-9a-f]{32}\/[0-9a-z]{2}\/[0-9a-z]{2}\/[A-Za-z0-9_-]{4,48}\.webp)\]$/, GIF_CDN = 'https://static.klipy.com/ii/';
  var EMO_FAM = [['pepe', 'Pepe'], ['apu', 'Apu'], ['peepo', 'Peepo'], ['pepega', 'Pepega']];
  function loadPepeEmotes() {
    if (!pepeEmoP) pepeEmoP = fetch(EMO_DIR + 'emotes.json' + EMO_V).then(function (r) { if (!r.ok) throw new Error('emotes'); return r.json(); })
      .then(function (j) { var by = {}; (j.emotes || []).forEach(function (e) { by[e.c] = e; }); PEPE_EMO = { list: j.emotes || [], by: by }; return PEPE_EMO; })
      .catch(function () { pepeEmoP = null; return null; });
    return pepeEmoP;
  }
  function emoKnown(c) { return !!(PEPE_EMO && PEPE_EMO.by[c]) || EMO.indexOf(' ' + c + ' ') >= 0; }
  // A run of one character ("aaaa…" spam) shows as 12 of them and an ellipsis; the message itself is unchanged.
  function squash(t) { return String(t == null ? '' : t).replace(/(.)\1{11,}/gu, function (r, c) { return c + c + c + c + c + c + c + c + c + c + c + c + '…'; }); }
  // If the emote list has not loaded yet (slow phone network, a failed fetch), the codes would stay as text for good
  // (owner, 16 Dec 2026). Such messages are marked, the list is fetched again, and the marked ones are redrawn.
  var emoRetryAt = 0;
  function emoRetry() {
    if (PEPE_EMO || Date.now() - emoRetryAt < 5000) return;
    emoRetryAt = Date.now();
    loadPepeEmotes().then(function (e) {
      if (!e) { setTimeout(emoRetry, 6000); return; }
      document.querySelectorAll('.emo-wait').forEach(function (w) {
        w.outerHTML = chatBody(w.getAttribute('data-t') || '');
      });
    });
  }
  function chatBody(t) {
    if (!PEPE_EMO && /:[a-z0-9_]{2,32}:/.test(String(t))) {
      emoRetry();
      return '<span class="emo-wait" data-t="' + esc(String(t == null ? '' : t)) + '">' + chatBody0(t) + '</span>';
    }
    return chatBody0(t);
  }
  // the two notices the server writes get a button (owner, 1 Jan 2027): a new raid opens PEP Spotted, a new game opens it on PEPSTATION
  function chatNotice(t) {
    if (/^📰 spotted PEP (?:on|in) [\s\S]{1,24}! Read it in PEP Spotted/.test(t)) return ' <button type="button" class="lan-curl lan-go" data-go="spotted">⚔️ Open the raid</button>';
    var g = /^🕹️ has a new game on PEPSTATION: ([\s\S]{1,60}?)\. Go play it, frens!$/.exec(t);
    return g && CA_ON ? ' <button type="button" class="lan-curl lan-go" data-go="' + esc(g[1]) + '">🎮 Play it</button>' : '';
  }
  function chatGo(b) {
    var w = b.getAttribute('data-go'), open = function (id) { if (id) communityArcade(String(id)); else communityArcade(); };
    if (w === 'spotted') return pepSpotted();
    chatRpc('gry_ca_list', {}).then(function (d) { var g = ((d && d.items) || []).filter(function (x) { return x.title === w; })[0]; open(g && g.id); }, function () { open(); });
  }
  function chatBody0(t) {
    t = String(t == null ? '' : t); return chatText(t) + chatNotice(t);
  }
  function chatText(t) {
    var g = GIF_RE.exec(String(t == null ? '' : t).trim());
    if (g) return '<img class="lan-gif" src="' + GIF_CDN + g[1] + '" alt="GIF" title="GIF via KLIPY" loading="lazy" decoding="async">';
    return esc(squash(t)).replace(/:([a-z0-9_]{2,32}):/g, function (m, c) {
      if (PEPE_EMO && PEPE_EMO.by[c]) return '<img class="emo-img" src="' + EMO_DIR + c + '.webp' + EMO_V + '" alt=":' + c + ':" title=":' + c + ':" width="28" height="28">';
      return EMO.indexOf(' ' + c + ' ') >= 0 ? '<img class="emo-img" src="' + BASE + 'games/img/emotes/' + c + '.webp" alt=":' + c + ':" width="24" height="24">' : m;
    }).replace(/\[curl:([0-9a-f-]{36})\]/gi, function (m, id) {   // a Pond Curling challenge posted from the PEP Drop card (owner, 2026-12-05)
      return '<button type="button" class="lan-curl" data-curl="' + id.toLowerCase() + '">🥌 Take the challenge</button>';
    }).replace(/\[golf:([0-9a-f-]{36})\]/gi, function (m, id) {   // a Pond Golf challenge: the same holes, their ball as a ghost (owner, 2026-12-07)
      return '<button type="button" class="lan-curl lan-golf" data-golf="' + id.toLowerCase() + '">⛳ Play the same holes</button>';
    }).replace(/\[pep:(\d{1,5}):(\d{1,6})\]/g, function (m, id, score) {   // a PEP Boy challenge (owner, 2026-12-22)
      return pepCart(+id) && +score ? '<button type="button" class="lan-curl lan-pep" data-pep="' + (+id) + ':' + (+score) + '">🎮 Beat ' + (+score) + '</button>' : '';
    }).replace(/\[cart:(\d{1,5})\]/g, function (m, id) {   // a PEP Boy game with no score to beat: a pasted invite link (owner, 2026-12-26)
      return pepCart(+id) ? '<button type="button" class="lan-curl lan-pep" data-pep="' + (+id) + ':0">🎮 Play this stage</button>' : '';
    }).replace(/\[bros:([0-9a-f]{12})\]/g, function (m, id) {   // a Pepe Bros shadow race (owner, 2026-12-26)
      return '<button type="button" class="lan-curl lan-pep lan-bros" data-bros="' + id + '">👻 Race the shadow</button>';
    }).replace(/\[table:([A-Za-z0-9]{3,12})\]/g, function (m, code) {   // a duel from the fren card in LAN Party (owner, 2026-12-05)
      return '<button type="button" class="lan-curl lan-duel" data-table="' + code + '">⚔ Sit down</button>';
    });
  }
  // A pasted challenge link of ours becomes the challenge itself, with its button (idea: 999 from LAN Party; owner, 2026-12-26).
  // Pond Curling, Pond Golf, PEP Boy and Pepe Bros shadows; the player's own words stay. Anything else goes out unchanged and the server
  // still refuses every link, so this opens the chat to no address at all: only the id or the score is taken from the link.
  var OUR_LINK = /(^|\s)(?:https?:\/\/)?(?:www\.)?pepecoinhub\.com\/(?:(?:meme\/(?:index\.html)?(?:\?[^\s#]*)?#|play\/)(?:(curling|golf)(?:=|\/\?)([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})|(?:bros=|pepe-bros\/\?)([0-9a-f]{12}))|pepboy\/(?:index\.html)?\?(?:duel=PEP-(\d{1,5})-(\d{1,6})|cart=(\d{1,5})))(?=\s|$)/i;
  function chatLink(t) {
    var m = OUR_LINK.exec(t); if (!m) return t;
    var own = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim(), at = /^@\S+$/.test(own) ? own + ' ' : '';
    var game = (m[2] || '').toLowerCase(), id = (m[3] || '').toLowerCase(), bros = (m[4] || '').toLowerCase(), cart = +(m[5] || m[7] || 0), score = +(m[6] || 0), line, tag;
    if (game === 'curling') {
      if (/^I slid a frog at the lily pad and hid the shot\./.test(own)) own = '';   // the text of the Share button (games/js/curling.js)
      line = at ? '🥌 I challenge you to Pond Curling!' : '🥌 Pond Curling challenge: who takes it?'; tag = '[curl:' + id + ']';
    } else if (game === 'golf') {
      line = '⛳ Pond Golf challenge: ' + (at ? 'beat this round, fren!' : 'who beats this round?'); tag = '[golf:' + id + ']';
    } else if (bros) {
      line = '👻 Pepe Bros shadow race: ' + (at ? 'beat this one, fren!' : 'who is faster?'); tag = '[bros:' + bros + ']';
    } else {
      var name = pepCart(cart); if (!name) return t;
      if (/^PondOS Challenge \| /.test(own)) own = '';   // the text PEP Boy copies with its daily invite
      line = '🎮 ' + (score ? score + ' pts in ' + name + '. ' + (at ? 'Beat that, fren!' : 'Who beats that?') : name + '. Same stage for everyone, fren!');
      tag = score ? '[pep:' + cart + ':' + score + ']' : '[cart:' + cart + ']';
    }
    return (own && !at ? own : at + line) + ' ' + tag;
  }
  // a message of one to three emotes and nothing else is drawn big, like in the old messengers
  function emoOnly(t) {
    var codes = String(t).match(/:([a-z0-9_]{2,32}):/g);
    return !!codes && codes.length <= 3 && !String(t).replace(/:([a-z0-9_]{2,32}):/g, '').trim() && codes.every(function (x) { return emoKnown(x.slice(1, -1)); });
  }
  // @mentions (games/js/mentions.js, loaded when needed): verified (Discord) players only, the server decides
  var mentionsJs = null;
  function loadMentions() {
    if (window.PepMentions) return Promise.resolve(window.PepMentions);
    if (!mentionsJs) mentionsJs = new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = BASE + 'games/js/mentions.js?v=20261103m'; sc.onload = function () { res(window.PepMentions); }; sc.onerror = rej; document.head.appendChild(sc);
    });
    return mentionsJs;
  }
  function verifiedHere() { var me = whoAmI(); return !!(me && me.discord); }
  // the name in front of a message. Fren Passport beta: a verified (Discord) name opens a small fren card (the Fren
  // and the join date) with a button to the passport; guests and everyone outside the beta see plain text.
  function lanWho(m) {
    var b = '<b>' + esc(m.nick) + '</b>';
    return FREN && m.verified && FREN_ID.test(m.user_id || '') ? '<button type="button" class="lan-who" data-u="' + esc(m.user_id) + '" data-n="' + esc(m.nick) + '" title="' + esc(m.nick) + ': fren card">' + b + '</button>' : b;
  }
  // statuses next to names (Midnight in the Pond, owner 2026-12-07): user id -> [{ b: '🥌', l: 'Curling Champ of the day · 8 wins' }]
  var pondSt = {}, ST_ORDER = '🏆🥌👑🔎⛳';
  function stList(u) { return (pondSt[u] || []).slice().sort(function (a, b) { return ST_ORDER.indexOf(a.b) - ST_ORDER.indexOf(b.b); }); }
  function stHtml(u) {
    var a = stList(u); if (!a.length) return '';
    return a.map(function (x) { return '<span class="lan-st" role="img" tabindex="0" title="' + esc(x.l) + '" aria-label="' + esc(x.l) + '">' + esc(x.b) + '</span>'; }).join('');
  }
  function stSlot(u) { return FREN_ID.test(u || '') ? '<span class="lan-sts" data-u="' + esc(u) + '">' + stHtml(u) + '</span>' : ''; }
  var onlineN = null;
  function paintOnline(n) {
    onlineN = n; crowdFrom(n);
    document.querySelectorAll('.hq-lan-n').forEach(function (e) { e.textContent = n ? '🟢 ' + n + ' online' : ''; });   // POND HQ on a phone
    document.querySelectorAll('.lan-n').forEach(function (e) { e.textContent = n; });
    document.querySelectorAll('.lan-badge').forEach(function (e) { e.hidden = n == null; });
  }

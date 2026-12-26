// FROGAGEDDON online: the sign-in, the rooms and the connection between the two devices.
// The match itself is pondwars-beta-net.mjs (NetMatch). Here is only what talks to the PondOS server:
// - the Supabase session of PondOS Log On (Discord or guest), shared through this browser's storage,
// - rooms (games.fg_matches, supabase update_frogageddon_online.sql): create, join, list, leave, heartbeat,
// - a private Realtime channel "fg:CODE" that only the two players of the room can read and write.
import { getBackend, MODE } from './backend.js';

let be = null;
export async function backend() {
  if (be) return be;
  if (MODE !== 'supabase') return null;
  try { be = await getBackend(); } catch (e) { console.warn('FROGAGEDDON online: server', e); return null; }
  return be;
}
export function signedIn() { return !!be?.session(); }

// a display name the server takes: letters, digits, space, _ . - ; 2 to 20 characters (no emoji)
const BAD = /[^A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż _.\-]/g;
export function cleanNick(v) { const t = String(v || '').replace(BAD, '').replace(/\s+/g, ' ').trim().slice(0, 20).trim(); return t.length >= 2 ? t : ''; }
const NICK_KEY = 'pepgry-nick';
export function savedNick() { try { return cleanNick(localStorage.getItem(NICK_KEY)); } catch { return ''; } }
export function saveNick(n) { try { if (cleanNick(n)) localStorage.setItem(NICK_KEY, cleanNick(n)); } catch { /* private mode */ } }
// Discord players have a name on the server; guests keep the one they typed in PondOS
export async function myNick() {
  try { const m = await be.rpc('gry_me'); const n = cleanNick(m?.nick) || cleanNick(m?.discord_name); if (n) return n; } catch { /* the saved one */ }
  return savedNick();
}

export const create = (nick, isPrivate) => be.rpc('gry_fg_create', { p_nick: nick, p_private: !!isPrivate });
export const join = (code, nick) => be.rpc('gry_fg_join', { p_code: code, p_nick: nick || '' });
export const state = code => be.rpc('gry_fg_state', { p_code: code });
export const openRooms = () => be.rpc('gry_fg_open');
export const finish = (code, winner, reason) => be.rpc('gry_fg_finish', { p_code: code, p_winner: winner, p_reason: reason });
// "still here", once a minute; a match nobody touches for 5 minutes closes on the server
export const beat = code => be.rpc('gry_fg_beat', { p_code: code }).catch(() => null);

export const CODE_RE = /^[A-HJ-NP-Z2-9]{6,8}$/;
export const cleanCode = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

// The transport NetMatch needs: send(message) and onmessage. onJoin runs on every (re)connect to the channel.
export function transport(code, onJoin, onState) {
  const t = { onmessage: null, up: false, send: () => {}, close: () => {} };
  const ch = be.channel('fg:' + code, (event, payload) => { if (event === 'm') t.onmessage?.(payload); },
    () => { t.up = true; onJoin?.(); }, s => { if (s !== 'SUBSCRIBED') t.up = false; onState?.(s); });
  t.send = m => { ch.send('m', m); };
  t.close = () => { t.up = false; ch.close(); };
  return t;
}

// The address a fren opens: a page with the picture of the game that sends on to PondOS and the room (/play/go.js).
export function inviteUrl(code) {
  return location.origin + new URL('../play/frogageddon/', location.href).pathname + '?' + code;
}
export function logOn() {
  let framed = false; try { framed = window.self !== window.top; } catch { framed = true; }
  if (framed) { try { parent.postMessage({ type: 'pondos-open', open: 'logon', id: null }, location.origin); return; } catch { /* below */ } }
  location.href = './?login=1&back=' + encodeURIComponent(location.pathname + location.search.replace(/[?&]embed=1/, ''));
}

// Records (update_frogageddon_stats.sql): a finished game, my record, the best online frogs
export const result = (code, mid, winner, reason, stats) => be.rpc('gry_fg_result', { p_code: code, p_mid: mid, p_winner: winner, p_reason: reason, p_stats: stats });
export const me = () => be.rpc('gry_fg_me');
export const top = (n = 10) => be.rpc('gry_fg_top', { p_limit: n });

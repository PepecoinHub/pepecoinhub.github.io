// PepeGochi FROG POST and the MORNING NOTE (owner, 2026-11-28). Server: games/supabase/update_pepegochi_post.sql.
//  - Parcels: every confirmed tip or Haze drop the fren receives is delivered by their frog: a small parcel next to
//    the frog on the taskbar until it is opened. The money itself was already confirmed on chain by the Haze
//    tip checks; this is only the frog's way of handing it over.
//  - Morning note: once a UTC day the frog says the one or two things worth knowing right now (a move waiting,
//    a rematch, today's Pepe Guesser, a new Gazette, new PEP Spotted finds). At most two, never a list of everything.
// One read in 15 minutes at most (gry_pepegochi_post), one small write when a parcel is opened or the note is shown.

export const POST_EVERY = 15 * 60 * 1000;
export const BRIEF_MAX = 2;
const REACTION = { heart: '💚', applause: '👏', rocket: '🚀' };
const GAME = { chess: 'chess', checkers: 'checkers', connect4: 'Connect Four', battleship: 'Sea Battle' };

// "500000000000" (atomic, 8 decimals) -> "5,000"; "250000000" -> "2.5"
export function pep(atomic) {
  if (typeof atomic !== 'string' || !/^[0-9]{1,20}$/.test(atomic)) return '?';
  const n = BigInt(atomic), whole = n / 100000000n, frac = (n % 100000000n).toString().padStart(8, '0').replace(/0+$/, '').slice(0, 2);
  return whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (frac ? '.' + frac : '');
}
const clip = (text, max) => { const t = String(text || '').trim(); return t.length > max ? t.slice(0, max - 1) + '…' : t; };

// one parcel as one line in the frog's voice
export function parcelLine(p) {
  const from = clip(p?.from || 'A fren', 24), amount = pep(p?.amount_atomic);
  if (p?.kind === 'drop') return `🎉 ${amount} PEP from ${from}'s drop` + (p.note ? ` "${clip(p.note, 60)}"` : '') + '.';
  return `${REACTION[p?.reaction] || '💚'} ${from} sent you ${amount} PEP` + (p?.note ? `: "${clip(p.note, 120)}"` : '.') ;
}
export function parcelSummary(post) {
  const n = Math.max(0, post?.unopened | 0);
  if (!n) return '';
  return n === 1 ? 'A parcel came for you, fren! I carried it all the way here.' : `${n} parcels came for you, fren! I carried them all.`;
}

// the morning note: ordered by what needs the fren soonest; at most BRIEF_MAX items
export function briefItems(brief) {
  if (!brief || typeof brief !== 'object') return [];
  const items = [];
  const m = brief.move;
  if (m && typeof m.code === 'string') items.push({ id: 'move', text: `It is your move in ${GAME[m.game] || 'your game'} at table ${clip(m.code, 12)}. Your opponent is drumming their fingers.`, button: 'Play', command: 'table', args: ['table', m.code] });
  if (brief.lilies) items.push({ id: 'lilies', text: `${clip(brief.lilies.from || 'A fren', 24)} wants a Three Lilies rematch with you.`, button: 'Three Lilies', command: 'lilies' });
  if (brief.guesser && Number.isInteger(brief.guesser.num)) items.push({ id: 'guesser', text: `Pepe Guesser #${brief.guesser.num} is waiting. Keep that streak alive!`, button: 'Guess', command: 'guesser' });
  if (brief.gazette && Number.isInteger(brief.gazette.num)) items.push({ id: 'gazette', text: `Fresh Pond Gazette #${brief.gazette.num}: "${clip(brief.gazette.title, 70)}".`, button: 'Read', command: 'gazette' });
  const s = brief.spotted?.count | 0;
  if (s > 0) items.push({ id: 'spotted', text: s === 1 ? 'Somebody spotted PEP in the wild since yesterday.' : `${s} new PEP sightings since yesterday.`, button: 'PEP Spotted', command: 'spotted' });
  return items.slice(0, BRIEF_MAX);
}
export const BRIEF_OPENERS = ['Good morning, fren! While you were away:', 'Morning report from the pond:', 'Psst. Two things, fren:', 'News from the lily pads:'];
export const briefOpener = (day, count) => count === 1 ? 'Morning, fren. One thing:' : BRIEF_OPENERS[Math.abs(String(day || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % BRIEF_OPENERS.length];

// The server side of the post: one read in 15 minutes (or forced), dropped when the account changed meanwhile.
export function createPost({ rpc, session, now = () => Date.now() }) {
  let data = null, at = 0, who = null, busy = null;
  const me = () => { const s = session(); return s && s.discord && s.userId ? s.userId : null; };
  async function load(force = false) {
    const id = me();
    if (!id) { data = null; who = null; return null; }
    if (id !== who) { data = null; at = 0; }
    if (!force && data && now() - at < POST_EVERY) return data;
    if (busy) return busy;
    busy = (async () => {
      at = now(); who = id;
      let got = null;
      try { got = await rpc('gry_pepegochi_post', {}); } catch { got = null; }
      if (me() !== id) return null;
      data = got && typeof got === 'object' ? got : null;
      return data;
    })();
    try { return await busy; } finally { busy = null; }
  }
  async function seen({ parcels = false, brief = false } = {}) {
    const id = me();
    if (!id || (!parcels && !brief)) return false;
    if (data && who === id) {
      if (parcels) { data = { ...data, unopened: 0, parcels: [] }; }
      if (brief) data = { ...data, brief: null };
    }
    try { await rpc('gry_pepegochi_post_seen', { p_parcels: !!parcels, p_brief: !!brief }); return true; } catch { return false; }
  }
  return { load, seen, get data() { return who === me() ? data : null; }, reset() { data = null; at = 0; who = null; } };
}

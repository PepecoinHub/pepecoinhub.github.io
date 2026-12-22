// PEP Boy 98 · PEPmas switches (owner, 2026-12-20). PondOS and the PepeGochi room both read this file.
// It is loaded without ?v= on purpose: a change reaches open pages within about 10 minutes (GitHub Pages cache).

// From this moment every frog owner (an egg too) sees the tree and the present in the PepeGochi room.
// null = only browsers that opened the test link https://pepecoinhub.com/meme/?pepboy=test
export const GIFT_PUBLIC_AT = '2026-12-21T01:00:00+01:00';   // owner, 2026-12-21: Santa came early

// From this moment the PEP Boy icon is on every PondOS desktop, guests included: midnight in Warsaw at the start of
// Pepmas Eve, together with the 250,000 PEP drop, the Gazette leaflet and the premium PEP-TV ad (owner, 2026-12-22).
// Before it, the icon appears only after the present was opened by the Discord account signed in here.
export const ICON_ALL_AT = '2026-12-24T00:00:00+01:00';

const TEST_KEY = 'pondos-pepboy-test', OPENED_KEY = 'pondos-pepboy-gift';
const get = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const set = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* no storage */ } };

// '' (off), 'test' (present visible in this browser), 'all' (also the icon for everyone, as after ICON_ALL_AT)
export function testMode() { const m = get(TEST_KEY); return m === 'test' || m === 'all' ? m : ''; }
export function setTestMode(mode) {
  set(TEST_KEY, mode === 'test' || mode === 'all' ? mode : '');
  if (mode === 'off') set(OPENED_KEY, '');
}
export function giftOn(now = Date.now()) {
  return !!testMode() || (GIFT_PUBLIC_AT !== null && now >= Date.parse(GIFT_PUBLIC_AT));
}
export function iconForAll(now = Date.now()) { return testMode() === 'all' || now >= Date.parse(ICON_ALL_AT); }

// Discord account ids that opened a present in this browser (the server keeps the same fact per account)
export function openedBy(id) { return !!id && get(OPENED_KEY).split(',').includes(id); }
export function rememberOpened(id) {
  if (!id || openedBy(id)) return;
  set(OPENED_KEY, get(OPENED_KEY).split(',').filter(Boolean).concat(id).slice(-10).join(','));
}

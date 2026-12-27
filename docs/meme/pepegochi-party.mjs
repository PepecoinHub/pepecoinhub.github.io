// The night of 1 January (owner, 27 Dec 2026), an easter egg of the PepeGochi, by the visitor's own clock:
//   'out'    00:00-05:59  the frog is nowhere to be found: not in the room, not on the taskbar
//   'after'  06:00-23:59  it is back, very tired, in a room full of cans and cups, and wants quiet
//   ''       from 2 January (and on every other day) everything is as always
// Only how things look and what the frog says. Care works all the time and counts as always, the server knows nothing
// about it, and a frog that needs its owner (neglected, packing, recovering) or an egg does not go to any party.
// ?party=out|after|none on PondOS previews it in that tab (kept like ?season=, see boot.js).
export function partyPhase(t = Date.now()) {
  let test = '';
  try { test = sessionStorage.getItem('pondos-party') || ''; } catch { /* no storage */ }
  if (test) return test === 'none' ? '' : test;
  const d = new Date(t);
  if (d.getMonth() !== 0 || d.getDate() !== 1) return '';
  return d.getHours() < 6 ? 'out' : 'after';
}
export const goesOut = pet => !!pet && pet.status === 'healthy' && !!pet.stage && pet.stage !== 'egg';
export const partyOf = (pet, t = Date.now()) => goesOut(pet) ? partyPhase(t) : '';
// ms until the phase can change next (midnight, 06:00), so an open page follows without asking anybody
export function untilChange(t = Date.now()) {
  const d = new Date(t), at = (day, h) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + day, h).getTime();
  return Math.max(1000, (d.getHours() < 6 ? at(0, 6) : at(1, 0)) - t + 500);
}

const pick = (a, n) => a[Math.abs(Math.trunc(n || 0)) % a.length];
export const SAY = 'Shhhhh…';
export const TIRED = [
  'Shhhhh. Not so loud, fren.',
  "I'll clean up tomorrow.",
  'Could you click a little quieter?',
  'Who turned the sun on? And why?',
  'I came home at six. With one shoe. I do not own shoes.',
  'The mess? What mess? That is decoration.',
  'My new year resolution is to lie down.',
  'Never dance with a heron. That is all I will say.',
  'Happy new year. Whisper it back, please.',
];
export const tiredLine = n => pick(TIRED, n);
const ROOM_LINES = {
  rubber_duck: ['Not now, duck. Squeak in February.', 'The duck saw everything. The duck will be paid.'],
  crt_tv: ['Volume zero, fren. Zero.', 'If that is a marching band, I am moving out.'],
  lava_lamp: ['Even the lamp is too loud today.', 'Why does it have a hat? Do not answer that.'],
  mug: ['Bring that here. Slowly.', 'Coffee first. Year later.'],
  potted_plant: ['Water. Good idea. Me too.', 'The plant went to bed at ten. Respect.'],
  bed: ['Finally.', 'Wake me up in 2028.'],
  chrome_rocking_horse: ['Please. No rocking. My stomach is listening.', 'Whoa there. Really. Whoa.'],
};
export const roomLine = (id, n) => ROOM_LINES[id] ? pick(ROOM_LINES[id], n) : id === 'frog' ? tiredLine(n) : null;
export const OUT = {
  label: 'Your room. It is dark, the bed is empty and your Fren is nowhere to be found.',
  hello: 'Nobody home. The party hat is gone too.',
  bed: 'The bed is empty. And cold. The note says: "do not wait up".',
  rubber_duck: 'The duck knows where it went. The duck is not talking.',
  status: name => `${name} is out. It is New Year's night, what did you expect?`,
  care: 'It will be back in the morning. Anything you do now waits by the bed and counts as always.',
};

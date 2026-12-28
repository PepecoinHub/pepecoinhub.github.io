// Reference for the trusted backend. Use the existing passport identity and
// a persisted IANA zone. Never use client-provided "now" for an award.
function eligible(serverTime, zone) {
  if (!(serverTime instanceof Date) || !Number.isFinite(+serverTime) ||
      typeof zone !== 'string' || !zone.trim()) return false;
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: zone, year:'numeric', month:'2-digit', day:'2-digit',
      hour:'2-digit', hourCycle:'h23'
    }).formatToParts(serverTime);
    const p = Object.fromEntries(parts.map(({type,value}) => [type,value]));
    const key = Number(p.year+p.month+p.day+p.hour);
    return key >= 2026123122 && key < 2027010102;
  } catch { return false; }
}
module.exports = eligible;
if (require.main === module) {
  const assert = require('node:assert/strict');
  for (const [zone, start] of [
    ['Europe/Warsaw','2026-12-31T21:00:00Z'],
    ['America/New_York','2027-01-01T03:00:00Z'],
    ['Asia/Makassar','2026-12-31T14:00:00Z'],
    ['Asia/Kathmandu','2026-12-31T16:15:00Z'],
    ['Pacific/Kiritimati','2026-12-31T08:00:00Z']
  ]) {
    for (const ms of [-1,0,7199999,7200000,14399999,14400000,31536000000]) {
      assert.equal(eligible(new Date(Date.parse(start)+ms),zone),
        ms>=0 && ms<14400000,zone+' '+ms);
    }
  }
  assert.equal(eligible(new Date('2026-12-31T23:00:00Z'),'Invalid/Zone'),false);
  assert.equal(eligible(new Date('invalid'),'UTC'),false);
  console.log('37 checks passed');
}

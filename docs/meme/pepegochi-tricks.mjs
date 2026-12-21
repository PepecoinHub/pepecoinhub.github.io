// Local one-shots. The fallback pose also carries the emotion with reduced motion.
export const TRICKS = {
  highFive: { label: 'High five', pose: 'wave', replies: ['Up high! That one shook the taskbar.', 'Good aim, fren. Right on the webbing.'] },
  danceOff: { label: 'Dance with me', pose: 'laugh', replies: ['Left, right, left… your turn.', 'The modem is doing the drums.'] },
  peekaboo: { label: 'Peekaboo', pose: 'think', replies: ['Where did you… oh. There you are!', 'I can still see your cursor.'] },
  shadesOn: { label: 'Act cool', pose: 'think', replies: ['Too cool for 256 colours.', 'Nobody saw me walk into that icon.'] },
  tickle: { label: 'Tickle', pose: 'laugh', replies: ['Hey! The hoodie is a no-tickle zone!', 'Ha! Okay, you found the spot.'] },
  kiss: { label: 'Blow a kiss', pose: 'talk', replies: ['One for you, fren. Keep it.', 'Sent by Frog Post. No stamp needed.'] },
};
export const tricksReady = view => !!view?.playReady && view.adult && !view.warning &&
  view.sprite === 'taskbar/tb_adult_sit.png';

// Timed cels, whole-pixel foot offsets, optional accent at the point of contact.
const cel = (id, ms, x = 0, y = 0, accent = '') => ({
  file: 'taskbar/' + (id.startsWith('adult_') ? 'tb_' + id : 'anim/tb_' + id.slice(0,-1) + '_0' + id.slice(-1)) + '.png',
  ms, x, y, accent,
});
const beat = dir => [cel('dance1',140, -3*dir), cel('dance2',130,0,-3,'note'),
  cel('dance3',140,3*dir), cel('dance4',170,3*dir,-1,'note')];
const laugh = [cel('adult_laugh',120,0,-2), cel('peek4',90), cel('adult_laugh',170,0,-3), cel('peek4',120)];
export const ROUTINES = {
  highFive: [cel('curious3',220), cel('hop1',140), cel('greet1',100,2,-2),
    cel('greet2',110,5,-5), cel('greet3',220,7,-7,'hit'), cel('greet2',110,4,-3),
    cel('hop4',110,2), cel('adult_laugh',430)],
  danceOff: [cel('peek4',220), ...beat(1), ...beat(-1), ...beat(1), cel('hop3',170), cel('welcome4',380)],
  peekaboo: [cel('curious1',240), cel('curious2',230,-3), cel('peek4',520,-3,2),
    cel('curious1',130), cel('hop3',160,2), cel('caught1',370,3), cel('welcome2',340)],
  shadesOn: [cel('adult_think',420), cel('shades1',230), cel('shades2',270),
    cel('shades3',300,0,0,'glint'), cel('shades3',710), cel('shades2',210), cel('shades1',150)],
  tickle: [cel('caught1',210), cel('nuzzle3',140,-2), ...laugh, cel('nuzzle3',130,2), ...laugh, cel('nuzzle4',300)],
  kiss: [cel('nuzzle1',140), cel('nuzzle2',190), cel('nuzzle3',320), cel('nuzzle4',180,1,0,'heart'),
    cel('welcome3',460,1,0,'heart'), cel('welcome2',290)],
  joke: [cel('adult_talk',220), cel('adult_think',360), cel('adult_talk',190), ...laugh, cel('adult_laugh',390)],
  memories: [cel('adult_think',300), cel('read1',200), cel('read2',270), cel('read3',270), cel('read4',260), cel('nuzzle3',380,0,0,'heart')],
  how: [cel('peek1',170), cel('adult_talk',200), cel('welcome2',250), cel('adult_talk',170), cel('welcome4',370)],
};

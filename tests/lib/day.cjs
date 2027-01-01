// Tests that are about an ordinary day, whatever day it is: on 1 January the PepeGochi has a hangover and refuses to play, and Pepmas
// is over (1 January 2027: twelve tests failed on that morning although the site was right). The party has its own tests.
// ordinaryDay(contextOrPage): no party. inPepmas(contextOrPage): the clock of the page starts at 30 December 2026, 12:00, and runs.
exports.ordinaryDay = x => x.addInitScript(() => { try { sessionStorage.setItem('pondos-party', 'none'); } catch (e) {} });
exports.inPepmas = x => x.addInitScript(() => {
  const Real = Date, off = new Real(2026, 11, 30, 12).getTime() - Real.now();
  window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } };
});

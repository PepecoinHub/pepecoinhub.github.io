// Import only in the isolated PepecoinHub test client. This module never calls a payment API.
const HUB = 'https://pepecoinhub.com';
export const HAZE_TEST = 'https://test.hazewallet.com';
const PROJECT = 'https://jzkljrxhxxddkgchlhxs.supabase.co';
const PAIR = HAZE_TEST + '/_haze_test/pond-partner';
const WIDGET = PAIR + '/widget.html?haze-chat=1';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const uuid = value => typeof value === 'string' && UUID.test(value);
const simulated = value => typeof value === 'string' && /^sim-[0-9a-f]{64}$/.test(value);
const exact = (value, keys) => value && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const hex = bytes => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
const nonce = () => hex(window.crypto.getRandomValues(new Uint8Array(16)));
const paired = new WeakMap();
const used = new WeakSet();
let pairing = false;

function session(test) {
  const user = test?.userId;
  function current() {
    try {
      return window.isSecureContext && window.top === window && window.location.origin === HUB &&
        test?.projectOrigin === PROJECT && test.simulatedReceipts === true && uuid(user) &&
        test.userId === user && test.isCurrentTester(user) === true;
    } catch { return false; }
  }
  if (!current()) throw Error('Open the authorized PondOS test page.');
  return {user, current};
}

function postFrame(frame, permit) {
  const doc = window.document;
  const form = doc.createElement('form');
  form.hidden = true;
  form.method = 'post';
  form.enctype = 'application/x-www-form-urlencoded';
  form.action = WIDGET;
  form.target = frame.name;
  const input = doc.createElement('input');
  input.type = 'hidden';
  input.name = 'permit';
  input.value = permit;
  form.append(input);
  try {
    doc.body.append(form);
    if (window.frames[form.target] !== frame.contentWindow) throw Error('Frame changed.');
    form.submit();
  } finally {
    input.value = '';
    form.remove();
  }
}

// Call directly from the click handler. Use the returned iframe for all subsequent frameRequest calls.
export async function preparePondFrame(event, frame, test) {
  const {user, current} = session(test);
  const doc = window.document;
  if (pairing || !(event instanceof window.MouseEvent) || !event.isTrusted || event.type !== 'click' ||
      event.view !== window || !window.navigator.userActivation?.isActive || doc.hidden ||
      !(frame instanceof window.HTMLIFrameElement) || !frame.isConnected || frame.ownerDocument !== doc ||
      used.has(frame) || frame.hasAttribute('src') || frame.hasAttribute('srcdoc') ||
      frame.hasAttribute('sandbox') || frame.contentDocument?.URL !== 'about:blank' || !frame.contentWindow) {
    throw Error('Click Pair Haze Test with a fresh, empty iframe.');
  }
  used.add(frame);
  const child = frame.contentWindow;
  const id = nonce(), capsId = nonce(), name = 'haze_test_' + nonce();
  frame.name = name;
  child.name = name; // The iframe is already connected. Also name its initial about:blank browsing context.
  const popup = window.open(PAIR, '_blank', 'popup,width=510,height=720');
  if (!popup || popup.closed) throw Error('Allow the Haze Test popup and pair again with a new frame.');
  pairing = true;
  return new Promise((resolve, reject) => {
    let phase = 'ready', timeout;
    const active = () => current() && frame.isConnected && frame.ownerDocument === doc &&
      frame.contentWindow === child && frame.name === name && !frame.hasAttribute('src') &&
      !frame.hasAttribute('srcdoc') && !frame.hasAttribute('sandbox');
    function finish(ok) {
      if (phase === 'done') return;
      phase = 'done';
      pairing = false;
      window.clearTimeout(timeout);
      window.removeEventListener('message', receive);
      window.removeEventListener('pagehide', fail);
      frame.removeEventListener('load', loaded);
      frame.removeEventListener('error', fail);
      try { popup.close(); } catch {}
      if (!ok) return reject(Error('Haze Test pairing ended. Start again with a new frame.'));
      paired.set(frame, {user, child, active});
      frame.addEventListener('load', () => paired.delete(frame), {once:true});
      resolve(frame);
    }
    function fail() { finish(false); }
    function loaded(e) {
      if (!e.isTrusted || phase !== 'loading' || frame.contentDocument?.URL === 'about:blank') return;
      if (!active()) return fail();
      phase = 'capabilities';
      try {
        child.postMessage({type:'haze:request', version:1, id:capsId, method:'capabilities', params:{}}, HAZE_TEST);
      } catch { fail(); }
    }
    function receive(e) {
      if (e.source !== popup && e.source !== child) return;
      if (!(e instanceof window.MessageEvent) || !e.isTrusted || e.origin !== HAZE_TEST || !active()) return fail();
      const d = e.data;
      if (d?.version !== 1) return fail();
      try {
        if (phase === 'ready' && e.source === popup && d.type === 'haze:test-pair-ready' &&
            exact(d, ['type','version'])) {
          phase = 'approval';
          popup.postMessage({type:'haze:test-pair-start', version:1, id}, HAZE_TEST);
        } else if (phase === 'approval' && e.source === popup && d.type === 'haze:test-pair-permit' &&
            exact(d, ['type','version','id','permit']) && d.id === id &&
            typeof d.permit === 'string' && /^[0-9a-f]{64}$/.test(d.permit)) {
          phase = 'loading';
          window.clearTimeout(timeout);
          timeout = window.setTimeout(fail, 20000);
          postFrame(frame, d.permit);
        } else if (phase === 'capabilities' && e.source === child && d.type === 'haze:response' &&
            exact(d, ['type','version','id','result']) && d.id === capsId &&
            d.result?.authentication === 'haze-auth-v1' && d.result.chatTipInline === 1 &&
            d.result.chatTipProtocol === 1 && d.result.protectedApproval === true && d.result.chatTipQuick === 1) {
          finish(true);
        } else fail();
      } catch { fail(); }
    }
    window.addEventListener('message', receive);
    window.addEventListener('pagehide', fail);
    frame.addEventListener('load', loaded);
    frame.addEventListener('error', fail);
    timeout = window.setTimeout(fail, 120000);
  });
}

const limit = 20;
const validEntry = row => exact(row, ['intent','receiptId','state']) && uuid(row.intent) &&
  simulated(row.receiptId) && (row.state === 'pending' || row.state === 'synced');

// These identifiers are untrusted test UI hints. Only the test server can acknowledge a matching fixture.
export async function openSimulatedReceipts(test) {
  const {user, current} = session(test);
  const bytes = new TextEncoder().encode(JSON.stringify([PROJECT, user]));
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  const key = 'ph-haze-test-sim-v1:' + hex(new Uint8Array(digest));
  const expected = new Map();
  if (!current() || !window.navigator.locks) throw Error('Test receipts require an active tester and Web Locks.');
  function lock(action) {
    return window.navigator.locks.request(key, () => {
      if (!current()) throw Error('Test account changed.');
      const raw = window.localStorage.getItem(key) ?? '[]';
      let rows;
      try { if (raw.length <= 4096) rows = JSON.parse(raw); } catch {}
      if (!Array.isArray(rows) || rows.length > limit || !rows.every(validEntry) ||
          new Set(rows.map(row => row.intent)).size !== rows.length ||
          new Set(rows.map(row => row.receiptId)).size !== rows.length) throw Error('Invalid test receipt history.');
      return action(rows, () => window.localStorage.setItem(key, JSON.stringify(rows)));
    });
  }
  function matching(frame) {
    const link = paired.get(frame);
    return link && link.user === user && link.active() && current() ? link.child : null;
  }
  return {
    // Register each server-issued test intent BEFORE posting its review to the paired Haze frame.
    async expect(frame, intent) {
      if (!uuid(intent) || !matching(frame)) return false;
      return lock(rows => {
        if (!matching(frame) || expected.has(intent) || rows.some(row => row.intent === intent) ||
            expected.size + rows.filter(row => row.state === 'pending').length >= limit) return false;
        expected.set(intent, frame);
        return true;
      });
    },
    forget(intent) { expected.delete(intent); },
    async receive(event) {
      const d = event?.data;
      if (!(event instanceof window.MessageEvent) || !event.isTrusted || event.origin !== HAZE_TEST ||
          !exact(d, ['type','version','intent','receiptId']) || d.version !== 1 ||
          d.type !== 'haze:test-tip-submitted' || !uuid(d.intent) || !simulated(d.receiptId)) return null;
      const {intent, receiptId} = d;
      const frame = expected.get(intent);
      if (!frame || !event.source || event.source !== matching(frame)) return null;
      return lock((rows, save) => {
        if (expected.get(intent) !== frame || event.source !== matching(frame) ||
            rows.some(row => row.intent === intent || row.receiptId === receiptId)) return null;
        if (rows.length >= limit) {
          const done = rows.findIndex(row => row.state === 'synced');
          if (done === -1) throw Error('Test receipt queue is full.');
          rows.splice(done, 1);
        }
        const row = {intent, receiptId, state:'pending'};
        rows.push(row);
        save();
        expected.delete(intent);
        return row;
      });
    },
    pending() { return lock(rows => rows.filter(row => row.state === 'pending')); },
    markSynced(intent, receiptId) {
      return lock((rows, save) => {
        const row = rows.find(r => r.intent === intent && r.receiptId === receiptId && r.state === 'pending');
        if (!row) return false;
        row.state = 'synced';
        save();
        return true;
      });
    }
  };
}

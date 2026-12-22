// The whole PondOS program as one text: docs/meme/meme.js with the on-demand windows (docs/meme/part-*.js) put back where
// their openPart() line stands and "OS." taken off again. For tests that check what the code says, wherever it lives.
import { readdirSync, readFileSync } from 'node:fs';
const dir = new URL('../docs/meme/', import.meta.url);
export const partFiles = readdirSync(dir).filter(f => /^part-[a-z-]+\.js$/.test(f)).sort();
export function pondosSource() {
  let text = readFileSync(new URL('meme.js', dir), 'utf8');
  for (const f of partFiles) {
    const part = readFileSync(new URL(f, dir), 'utf8'), name = f.slice(5, -3);
    const code = part.slice(part.indexOf('= function (OS) {\n') + 18, part.lastIndexOf('\n    return { ') + 1).replace(/\bOS\./g, '');
    const stub = new RegExp("  function \\w+\\([^)]*\\) \\{ openPart\\('" + name + "', '\\w+', arguments\\); \\}\\n", 'g');
    let first = true;
    const joined = text.replace(stub, () => { const out = first ? code : ''; first = false; return out; });
    text = first ? text.replace('  // ---------- Recycle Bin', () => code + '  // ---------- Recycle Bin') : joined;
  }
  return text;
}

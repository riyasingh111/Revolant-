// Nobody tells the same joke twice in a row. A list is dealt like a deck of cards: every line is heard once
// before any line comes back, and the deck is remembered between visits.
const memory = new Map(), box = (() => { try { return typeof document === 'undefined' ? null : localStorage; } catch { return null; } })();

export function tell(name, list, random = Math.random) {
  let d = memory.get(name); if (!d && box) { try { d = JSON.parse(box.getItem('vh.told.' + name)); } catch { } }
  if (!d || d.n !== list.length || !Array.isArray(d.left)) d = { n: list.length, left: [], last: -1 };
  if (!d.left.length) {
    d.left = list.map((_, i) => i); for (let i = d.left.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [d.left[i], d.left[j]] = [d.left[j], d.left[i]]; }
    if (d.left.length > 1 && d.left.at(-1) === d.last) d.left.unshift(d.left.pop()); // the new deck must not open with the line just heard
  }
  d.last = d.left.pop(); memory.set(name, d); try { box?.setItem('vh.told.' + name, JSON.stringify(d)); } catch { }
  return list[d.last] ?? list[0];
}

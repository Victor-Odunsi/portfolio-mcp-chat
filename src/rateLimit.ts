// A fixed window limit per visitor address, in memory. Cloudflare runs many isolates and each keeps its own counts, so
// this slows a burst and is no global quota.

const LIMIT = 60;
const WINDOW_MS = 60_000;
const MAX_ADDRESSES = 5_000;

// An IPv6 visitor usually holds a whole /64, so its first four groups are what is counted.
function networkOf(address: string): string {
  if (!address.includes(':')) {
    return address;
  }
  const [head, tail] = address.toLowerCase().split('::');
  const first = head ? head.split(':') : [];
  const last = tail ? tail.split(':') : [];
  const gap = tail === undefined ? 0 : Math.max(8 - first.length - last.length, 0);
  return [...first, ...Array<string>(gap).fill('0'), ...last].slice(0, 4).map((group) => parseInt(group, 16)).join(':');
}

export function createRateLimit() {
  const windows = new Map<string, { start: number; count: number }>();
  // Returns 0 when the request may pass, or the seconds to wait.
  return (address: string, now = Date.now()): number => {
    for (const [key, entry] of windows) {
      if (now - entry.start < WINDOW_MS) {
        break;
      }
      windows.delete(key);
    }
    const key = networkOf(address);
    const entry = windows.get(key);
    if (!entry) {
      if (windows.size >= MAX_ADDRESSES) {
        return WINDOW_MS / 1000;
      }
      windows.set(key, { start: now, count: 1 });
      return 0;
    }
    entry.count += 1;
    return entry.count <= LIMIT ? 0 : Math.ceil((entry.start + WINDOW_MS - now) / 1000);
  };
}

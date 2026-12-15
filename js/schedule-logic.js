export function buildSlots(dates, hours) {
  return dates.flatMap((d) => hours.map((h) => `${d}@${h}`));
}

export function tally(responses) {
  const map = new Map();
  for (const r of responses) {
    for (const s of r.slots || []) {
      if (!map.has(s)) map.set(s, []);
      map.get(s).push(r.name);
    }
  }
  return map;
}

export function allAvailable(responses, slotKeys) {
  if (responses.length === 0) return [];
  const t = tally(responses);
  return slotKeys.filter((k) => (t.get(k) || []).length === responses.length);
}

export function normalizeName(raw) {
  return String(raw ?? "").trim().replace(/\s+/g, " ").slice(0, 20).trim();
}

export function dateRange(start, end) {
  const out = [];
  const d = new Date(start + "T00:00:00Z");
  const last = new Date(end + "T00:00:00Z");
  while (d <= last) {
    out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

// 슬롯별 가능 인원이 needed명 이상인 슬롯만 반환. needed <= 0 이거나 응답이 부족하면 [].
export function availableFor(responses, slotKeys, needed) {
  if (!(needed > 0)) return [];
  const t = tally(responses);
  return slotKeys.filter((k) => (t.get(k) || []).length >= needed);
}

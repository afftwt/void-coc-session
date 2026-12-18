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

// 응답을 명단(roster)과 맞춘다. 닉네임에 명단 이름이 포함되어 있으면 그 사람으로 본다(예: "싹노(HO1)").
// 응답 하나는 한 명에게만 배정된다. 명단에 없는 응답은 extras.
export function matchRoster(responses, roster) {
  const used = new Set();
  const members = roster.map((m) => {
    const key = m.name.toLowerCase();
    const response = responses.find((r) => !used.has(r) && normalizeName(r.name).toLowerCase().includes(key)) || null;
    if (response) used.add(response);
    return { ...m, response };
  });
  return { members, extras: responses.filter((r) => !used.has(r)) };
}

// 슬롯마다 "빠지는 사람 수가 missingCount명"인 시간을 날짜별 연속 구간으로 묶는다.
// 같은 구간 안에서는 빠지는 사람이 같아야 한다. members: [{name, slots}]
export function findRanges(members, slotKeys, missingCount = 0) {
  if (!members.length) return [];
  const sets = members.map((m) => ({ name: m.name, set: new Set(m.slots || []) }));
  const rows = [];
  for (const key of slotKeys) {
    const missing = sets.filter((m) => !m.set.has(key)).map((m) => m.name);
    if (missing.length !== missingCount) continue;
    const [date, h] = key.split("@");
    rows.push({ date, hour: Number(h), missing });
  }
  rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.hour - b.hour));
  const out = [];
  for (const r of rows) {
    const last = out[out.length - 1];
    if (last && last.date === r.date && last.end === r.hour && last.missing.join() === r.missing.join()) {
      last.end = r.hour + 1;
      last.hours += 1;
    } else {
      out.push({ date: r.date, start: r.hour, end: r.hour + 1, hours: 1, missing: r.missing });
    }
  }
  return out.sort((a, b) => b.hours - a.hours || (a.date < b.date ? -1 : a.date > b.date ? 1 : a.start - b.start));
}

import type { Log } from "./game";
export type Profile = "speech" | "analysis" | "hybrid";
export type Entry = {
  id: string;
  title: string;
  group: string;
  level: number;
  minutes: number;
  profile: Profile;
  principle: string;
};
export type Attempt = Log & {
  group?: string;
  level?: number;
  profile?: Profile;
  confidence?: number;
  seconds?: number;
  error?: string;
  control?: boolean;
  fresh?: boolean;
  latencies?: number[];
  marks?: string[];
  days?: number;
  seed?: number;
  feedback?: string;
};
export const tracks = [
  "Смешанная тренировка",
  "Аналитическое мышление",
  "Только речь",
  "Коммуникация",
  "Математическое мышление",
  "Системное мышление",
  "Индивидуальная программа",
];
export const defaults = {
  minutes: 20,
  track: 0,
  custom: [] as string[],
  timers: true,
  limit: 100,
  prep: 5,
  length: 60,
  questions: 10,
};
export type Settings = typeof defaults;
export const day = 86400000;
export function interval(
  last: Attempt | undefined,
  ok: boolean,
  hints: number,
  confidence?: number,
) {
  if (!ok) return 1;
  if (hints || (confidence !== undefined && confidence < 50)) return 2;
  return Math.min(
    90,
    Math.round(
      (last?.days || 1) *
        (confidence !== undefined && confidence >= 80 ? 3 : 2),
    ),
  );
}
export function due(l: Attempt, now = Date.now()) {
  return now >= l.time + (l.days ?? (l.ok ? 3 : 1)) * day;
}
export function skill(group: string, logs: Attempt[]) {
  return logs
    .filter((l) => l.group === group)
    .reduce(
      (v, l) => Math.min(10, Math.max(1, v + (l.ok ? (l.hints ? 0 : 1) : -1))),
      2,
    );
}
export function inTrack(e: Entry, s: Settings) {
  return [
    true,
    e.profile === "analysis",
    e.profile === "speech",
    ["Диалог", "Генератор вопросов", "Быстрый ответ", "Дебаты"].includes(
      e.group,
    ),
    [
      "Математика",
      "Задачи Ферми",
      "Вероятность",
      "Анализ данных",
      "Анализ выборок",
      "Чёрный ящик",
    ].includes(e.group),
    [
      "Системное мышление",
      "Причины и следствия",
      "Причинный граф",
      "Стратегия",
      "Симулятор",
    ].includes(e.group),
    s.custom.includes(e.group),
  ][s.track];
}
export function transferExample<T extends Entry>(
  source: T,
  pool: T[],
  seen: ReadonlyMap<string, Attempt>,
) {
  const base = (id: string) => id.replace(/^hy-/, "");
  const distance = (e: Entry) => Math.abs(e.level - source.level);
  let best: T | undefined;
  for (const e of pool) {
    const id = base(e.id);
    if (
      source.profile !== e.profile ||
      e.principle !== source.principle ||
      id === base(source.id) ||
      seen.has(id) ||
      seen.has("hy-" + id)
    )
      continue;
    if (!best || distance(e) < distance(best)) best = e;
  }
  return best;
}
export function plan<T extends Entry>(
  pool: T[],
  logs: Attempt[],
  minutes: number,
  control = false,
  now = Date.now(),
) {
  const last = new Map(logs.map((l) => [l.id, l]));
  const levels = new Map(
    [...new Set(pool.map((e) => e.group))].map((g) => [g, skill(g, logs)]),
  );
  const queue: T[] = [],
    seen = new Set<string>();
  const recent = logs.slice(-5);
  const used = new Set<string>();
  const profiles = new Set<string>();
  const baseId = (e: Entry) => e.id.replace(/^hy-/, "");
  const weak = new Set(
    recent
      .filter((l) => !l.ok && last.get(l.id) === l)
      .map((l) => pool.find((e) => e.id === l.id)?.principle),
  );
  function cost(e: Entry) {
    const prev = last.get(e.id),
      level = levels.get(e.group)!;
    return (
      (profiles.has(e.profile) ? 3 : 0) +
      (queue.at(-1)?.profile === e.profile ? 2 : 0) +
      (seen.has(e.group) ? 13 : 0) +
      Math.abs(level - e.level) * 2 +
      level * 0.4 +
      (prev ? (prev.ok ? -4 : -9) : weak.has(e.principle) ? -5 : 0) +
      (recent.some((l) => l.group === e.group) ? 2 : 0)
    );
  }
  // A hybrid starts by solving the base exercise again. Check both histories
  // even when the current library filter hides one of them.
  const candidates = pool.filter((e) => {
    const id = baseId(e);
    const base = last.get(id),
      oral = last.get("hy-" + id);
    if (control) return !base && !oral;
    if (base && !due(base, now)) return false;
    return e.id === id || !oral || due(oral, now);
  });
  while (minutes > 0) {
    const eligible = candidates.filter(
      (e) => e.minutes <= minutes && !used.has(baseId(e)),
    );
    if (!eligible.length) break;
    const next = eligible.reduce((a, b) => (cost(b) < cost(a) ? b : a));
    used.add(baseId(next));
    profiles.add(next.profile);
    queue.push(next);
    minutes -= next.minutes;
    seen.add(next.group);
  }
  return queue;
}
export function migrate(logs: Attempt[], catalog: Entry[]) {
  const ids = new Map(catalog.map((e) => [e.id, e])),
    seen = new Set<string>();
  return logs.map((l) => {
    let e = ids.get(l.id);
    const result = {
      profile: e?.profile ?? "analysis",
      group: e?.group ?? "Архив",
      level: e?.level,
      fresh: !seen.has(l.id),
      ...l,
    };
    seen.add(l.id);
    return result;
  });
}
export function calibration(logs: Attempt[]) {
  return Array.from({ length: 5 }, (_, i) => {
    const part = logs.filter(
      (l) =>
        l.confidence !== undefined &&
        Math.min(4, Math.floor(l.confidence / 20)) === i,
    );
    return {
      name: i * 20 + "–" + (i === 4 ? 100 : i * 20 + 19),
      n: part.length,
      actual: part.length
        ? Math.round((100 * part.filter((l) => l.ok).length) / part.length)
        : null,
      expected: part.length
        ? Math.round(part.reduce((s, l) => s + l.confidence!, 0) / part.length)
        : null,
    };
  });
}
export const errors = [
  "Неверная модель",
  "Не проверил альтернативу",
  "Ошибка расчёта",
  "Пропуск условия",
  "Смешение причин и связи",
  "Недостаточно данных",
  "Потерял структуру",
  "Неточный выбор слов",
  "Не ответил на вопрос",
  "Не привёл обоснование",
];
export function hintLimit(logs: Attempt[], e: Entry, control: boolean) {
  return control
    ? 0
    : skill(e.group, logs) >= 8
      ? 0
      : skill(e.group, logs) >= 5
        ? 1
        : 2;
}
export const stamp = (time: number) => new Date(time).toLocaleString("ru");
export function clock(n: number) {
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}

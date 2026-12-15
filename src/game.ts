type Base = {
  id: string;
  category: number;
  skills: string[];
  level: number;
  title: string;
  prompt: string;
  data: string;
  hints: string[];
  solution: string;
  mistake: string;
  alternative?: string;
  formula?: string;
  chart?: { name: string; values: { label: string; value: number }[] };
};
export type Task = Base &
  (
    | { kind: "number"; answer: number }
    | { kind: "choice"; options: string[]; answer: number }
    | { kind: "essay"; criteria: string[] }
    | {
        kind: "case";
        criteria: string[];
        sources: string[];
        budget: number;
        options: string[];
        answer: number;
        model: string;
      }
  );
export type Log = {
  id: string;
  time: number;
  ok: boolean;
  xp: number;
  note: string;
  response: string;
  hints: number;
  sources: number[];
  checks?: number[];
};
export function rating(tasks: Task[], logs: Log[]) {
  const ids = new Set(tasks.map((t) => t.id));
  return logs.reduce(
    (n, l) =>
      ids.has(l.id) ? Math.max(1, Math.min(10, n + (l.ok ? 1 : -1))) : n,
    2,
  );
}
export function pick(pool: Task[], logs: Log[], catalog = pool) {
  const last = new Map(logs.map((l, i) => [l.id, { ...l, index: i }]));
  const levels = new Map(
    [...new Set(pool.map((t) => t.category))].map((c) => [
      c,
      rating(
        catalog.filter((t) => t.category === c),
        logs,
      ),
    ]),
  );
  function score(t: Task) {
    const l = last.get(t.id);
    const delay = !l ? 0 : l.ok ? 100 : logs.length - l.index > 3 ? -10 : 15;
    return delay + Math.abs(t.level - levels.get(t.category)!);
  }
  return [...pool].sort(
    (a, b) =>
      score(a) - score(b) ||
      (last.get(a.id)?.time ?? 0) - (last.get(b.id)?.time ?? 0),
  )[0];
}
export function daily(tasks: Task[], logs: Log[], today: Log[]) {
  const ids = new Set(today.map((l) => l.id));
  const seen = new Set(
    tasks.filter((t) => ids.has(t.id)).map((t) => t.category),
  );
  const fresh = tasks.filter((t) => !seen.has(t.category));
  const unused = tasks.filter((t) => !ids.has(t.id));
  return pick(
    fresh.length ? fresh : unused.length ? unused : tasks,
    logs,
    tasks,
  );
}
export function points(level: number, hints: number, ok: boolean) {
  return ok ? 10 + 5 * level - 3 * hints : 0;
}
export function correct(t: Task, input: string) {
  return (
    "answer" in t &&
    input.trim() !== "" &&
    Number(input.replace(",", ".")) === t.answer
  );
}

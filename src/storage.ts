import { get, set, setMany, keys, del, getMany } from "idb-keyval";
import { defaults, type Settings, type Attempt } from "./learning";
import type { Clip } from "./sound";
export async function load() {
  const [logs, config, version] = await getMany(["logs", "config", "version"]);
  if (version > 2) throw Error("Более новая версия данных");
  if (!version)
    await setMany([
      ["backup-v1", logs ?? []],
      ["version", 2],
    ]);
  return {
    logs: (logs ?? []) as Attempt[],
    settings: { ...defaults, ...config } as Settings,
  };
}
export const saveClip = (c: Clip) => set("clip:" + c.time, c);
export const removeClip = (c: Clip) => del("clip:" + c.time);
export async function clips(): Promise<Clip[]> {
  const ids = (await keys()).filter((k) => String(k).startsWith("clip:"));
  return (await getMany<Clip>(ids))
    .filter((x): x is Clip => !!x)
    .sort((a, b) => b.time - a.time);
}
export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function asData(b: Blob) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(b);
  });
}
export async function backup(logs: Attempt[], settings: Settings) {
  const audio = [];
  for (const c of await clips())
    audio.push({ ...c, blob: await asData(c.blob) });
  download(
    new Blob(
      [
        JSON.stringify({
          version: 2,
          logs,
          settings,
          audio,
          theme: localStorage.theme,
        }),
      ],
      { type: "application/json" },
    ),
    "MindForge-" + Date.now() + ".json",
  );
}
export async function restore(file: File) {
  const a = JSON.parse(await file.text());
  if (
    a.version !== 2 ||
    !Array.isArray(a.logs) ||
    !Array.isArray(a.audio) ||
    !Array.isArray(a.settings?.custom) ||
    !Number.isFinite(a.settings?.limit) ||
    !Number.isInteger(a.settings.track) ||
    a.settings.track < 0 ||
    a.settings.track > 6
  )
    throw Error();
  const validTexts = (v: unknown) =>
    Array.isArray(v) && v.every((x) => typeof x === "string");
  const validNumbers = (v: unknown) =>
    Array.isArray(v) && v.every((x) => Number.isFinite(x));
  if (
    !validTexts(a.settings.custom) ||
    ![10, 20, 30, 45, 60].includes(a.settings.minutes) ||
    ![0, 5, 15, 30].includes(a.settings.prep) ||
    ![30, 60, 120, 180, 300].includes(a.settings.length) ||
    typeof a.settings.timers !== "boolean" ||
    !Number.isInteger(a.settings.questions) ||
    a.settings.questions < 10 ||
    a.settings.questions > 20 ||
    ![10, 25, 50, 100, 250, 500].includes(a.settings.limit)
  )
    throw Error();
  const entries: [string, unknown][] = [];
  for (const l of a.logs)
    if (
      typeof l.id !== "string" ||
      typeof l.ok !== "boolean" ||
      !Number.isFinite(l.time) ||
      !Number.isFinite(l.xp) ||
      !validNumbers(l.sources) ||
      !Number.isInteger(l.hints) ||
      ["group", "profile", "error", "feedback"].some(
        (k) => l[k] !== undefined && typeof l[k] !== "string",
      ) ||
      ["confidence", "days", "level", "seconds", "seed"].some(
        (k) => l[k] !== undefined && !Number.isFinite(l[k]),
      ) ||
      (l.latencies && !validNumbers(l.latencies)) ||
      typeof l.note !== "string" ||
      typeof l.response !== "string" ||
      (l.marks && !validTexts(l.marks)) ||
      (l.checks && !validNumbers(l.checks))
    )
      throw Error();
  let size = 0;
  for (const c of a.audio) {
    if (
      c.metrics &&
      (!validNumbers(c.metrics.pauses) ||
        !validNumbers(c.metrics.envelope) ||
        !Number.isFinite(c.metrics.total) ||
        !Number.isFinite(c.metrics.active) ||
        !(c.metrics.start === null || Number.isFinite(c.metrics.start)) ||
        (c.metrics.pitch && !validNumbers(c.metrics.pitch)))
    )
      throw Error();
    if (
      typeof c.group !== "string" ||
      !Number.isFinite(c.level) ||
      !Number.isFinite(c.time) ||
      typeof c.text !== "string" ||
      typeof c.title !== "string" ||
      !validNumbers(c.fillers) ||
      !/^data:audio\/[\w.+-]+(?:;[^,]*)?;base64,/i.test(c.blob)
    )
      throw Error();
    const blob = await (await fetch(c.blob)).blob();
    size += blob.size;
    entries.push(["clip:" + c.time, { ...c, blob }]);
  }
  const incoming = new Set(entries.map(([k]) => k));
  if (incoming.size !== entries.length) throw Error();
  const other = (await clips())
    .filter((c) => !incoming.has("clip:" + c.time))
    .reduce((sum, c) => sum + c.blob.size, 0);
  const newLimit = [10, 25, 50, 100, 250, 500].find(
    (n) => n >= a.settings.limit && size + other <= n * 1048576,
  );
  if (!newLimit) throw Error();
  a.settings.limit = newLimit;
  if (
    !confirm(
      "Восстановить " +
        a.logs.length +
        " попыток и " +
        entries.length +
        " записей? Журнал и настройки будут заменены, остальные аудиозаписи сохранятся. Лимит после импорта: " +
        newLimit +
        " МБ.",
    )
  )
    return;
  await setMany([
    ["before-import", (await get("logs")) ?? []],
    ["logs", a.logs],
    ["config", a.settings],
    ...entries,
  ]);
  localStorage.theme = a.theme === "dark" ? "dark" : "light";
  location.reload();
}

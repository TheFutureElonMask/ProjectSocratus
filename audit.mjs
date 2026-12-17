// Второй расчёт: исходные величины и перебор, без чтения поля solution или formula.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const all = readdirSync("src")
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync("src/" + f)));
const seq = (n) => Array.from({ length: n }, (_, i) => i + 1);
const choose = (n, k) =>
  k === 0 ? 1 : n < k ? 0 : choose(n - 1, k - 1) + choose(n - 1, k);
const steps = (n) => (n < 2 ? 1 : steps(n - 1) + steps(n - 2));
const min = Math.min,
  max = Math.max;
const answers = {
  1: [
    270 / (60 + 75),
    steps(5),
    seq(4)
      .flatMap((a) => seq(4).flatMap((b) => seq(4).map((c) => [a, b, c])))
      .filter((r) => r.filter((v) => v === 1 || v === 4).length === 2).length,
    960 / (1 - 0.2),
    seq(6).reduce((p, i) => p * i, 1) / 6,
    1 / (1 / 4 + 1 / 6),
    Number(7n ** 2026n % 10n),
    choose(7, 3) - choose(3, 1) * choose(4, 2),
    Math.abs(40 * 6 - (3 + 40 / 60) * 30),
    seq(35).find((n) => n % 5 === 3 && n % 7 === 4),
    choose(8, 2),
    max(...seq(30).map((w) => w * (60 - 2 * w))),
    seq(6).find((n) => 3 ** n >= 27),
    [5, 25, 125].reduce((s, n) => s + Math.floor(125 / n), 0),
    10 * (30 / 12 - 1),
    400 / (7 - 5),
    choose(10, 2) - 10,
    seq(360).filter((v) => 360 % v === 0).length,
    1 + 6 + choose(6, 2),
    max(...[0, 1, 2, 3].map((returned) => 3 - returned - (3 - returned))),
  ],
  3: [
    null,
    (0.8 + 0.9 - 0.8 * 0.9) * 100,
    (100 * choose(3, 2)) / choose(5, 2),
    (100 * 18) / (18 + 72),
    0.05 * 470 - 0.95 * 30,
    (100 * choose(4, 2) * 2) / 24,
    seq(250).reduce((s, n) => s + n * 0.25 * 0.75 ** (n - 1), 0),
    100 * choose(3, 1) * 0.2 * 0.8 ** 2,
    Math.round(100 * (0.5 / (0.5 + 0.25))) / 100,
    choose(365, 3) * 6,
    seq(6).reduce((s, x) => s + x / 6, 0),
    100 - 60 - (55 - 35),
    16 / 4 + 36 / 4,
    100 * 0.1353 * 2,
    20 * 0.7 + 5 * 0.3,
    100 * 0.4,
    7 + 6,
    seq(5).length / 5,
    Math.sqrt(64 * 12 ** 2) / 64,
    max(0, 70 + 60 - 100),
  ],
  9: [
    (100 * (40 + 80)) / (200 + 800),
    (3 + 6 + 1) / 2,
    (15 / 12 - 1) * 100,
    Math.round((120 / 110 - 1) * 10000) / 100,
    (52 / 80 - 60 / 120) * 100,
    360 / (720 / 90),
    250 - 190,
    10 * 2 + 6 * 5 + 20,
    90 * 0.4 + 40 * 0.6 - (85 * 0.4 + 30 * 0.6),
    76 * 5 - [68, 80, 74, 88].reduce((a, b) => a + b),
    (100 * 920) / 800,
    (1.25 * 0.8 - 1) * 100,
    2000 - 900 - 600,
    [
      [1, 40],
      [2, 85],
      [5, 97],
      [9, 100],
    ].find((r) => r[1] >= 90)[0],
    (100 * (320 + 80)) / 500,
    (18 + 6 + 21) / 3 - (12 + 18 + 6) / 3,
    120 * 55 - 120 * 50,
    80 - 0.25 * (80 - 40),
    30 ** 2 - 20 ** 2 - 10 ** 2,
    100 * (Math.cbrt(125 / 64) - 1),
  ],
};
const numbers = all.filter((t) => t.kind === "number");
for (const t of numbers) {
  const [cat, n] = t.id.split("-").map(Number);
  assert(Math.abs(answers[cat][n - 1] - t.answer) < 1e-8, t.id);
}
const selected = {
  0: [
    "Без печати письмо не срочное",
    "Б",
    "Приз во второй",
    "Было приглашение",
    "18",
    "Из А достижим В",
    "Ключ у Иры",
    "4",
    "А и 7",
    "Нет, возможны разные правила",
    "Дождь возможен, но не доказан",
    "Есть отчёт без ошибок",
    "А лжёт, Б правдив",
    "Зелёная слева",
    "2",
    "Нет сертификата",
    "А и Б",
    "Нет",
    "Маяк выше склада",
    "011",
  ],
  3: ["1/3"],
};
for (const t of all) {
  assert(!t.data.includes("\\n"), t.id);
  const [c, n] = t.id.split("-");
  if (t.kind === "choice" && selected[c])
    assert.equal(t.options[t.answer], selected[c][n - 1]);
  if (t.kind === "case")
    assert(t.sources.every((s) => s.includes(":")) && t.budget >= 2);
  if (t.data.includes("\n"))
    assert.equal(
      new Set(t.data.split("\n").map((r) => r.split(" / ").length)).size,
      1,
    );
}
console.log(
  "Независимый пересчёт: " +
    numbers.length +
    " числовых задач, контроль логических выводов и таблиц.",
);

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import Ajv from "ajv";
import { daily, rating, pick, correct, points } from "./src/game.ts";
import katex from "katex";
const all = readdirSync("src")
  .filter((x) => x.endsWith(".json"))
  .flatMap((x) => JSON.parse(readFileSync("src/" + x)));
const validate = new Ajv().compile(
  JSON.parse(readFileSync("tasks.schema.json")),
);
if (!validate(all)) throw Error(JSON.stringify(validate.errors.slice(-5)));
for (const k of ["id", "title", "data"])
  assert.equal(new Set(all.map((x) => x[k])).size, all.length, k);
for (const t of all) {
  assert(
    t.level >= 1 &&
      t.level <= 10 &&
      t.skills.length &&
      t.hints.length >= 2 &&
      t.solution &&
      t.prompt &&
      t.mistake,
    t.id,
  );
  if (t.options)
    assert(
      t.options[t.answer] && new Set(t.options).size === t.options.length,
      t.id,
    );
  if (t.kind === "case")
    assert(
      t.sources.length >= 6 &&
        t.sources.length <= 15 &&
        t.budget < t.sources.length &&
        t.model,
      t.id,
    );
  if (t.kind === "number")
    assert(Number.isFinite(t.answer) && correct(t, String(t.answer)), t.id);
  if (t.criteria) assert(t.criteria.length >= 3);
  if (t.formula) katex.renderToString(t.formula);
}
for (const [c, answers] of Object.entries({
  1: [
    2, 8, 24, 1200, 120, 2.4, 9, 17, 130, 18, 28, 450, 3, 31, 15, 200, 35, 24,
    22, 0,
  ],
  3: [
    null,
    98,
    30,
    20,
    -5,
    50,
    4,
    38.4,
    0.67,
    365 * 364 * 363,
    3.5,
    20,
    13,
    27.06,
    15.5,
    40,
    13,
    1,
    1.5,
    30,
  ],
  9: [
    12, 5, 25, 9.09, 15, 45, 60, 70, 8, 70, 115, 0, 500, 5, 80, 3, 600, 70, 400,
    25,
  ],
})) {
  answers.forEach((n, i) => {
    if (n !== null)
      assert.equal(
        all.find((t) => t.id === c + "-" + (i + 1)).answer,
        n,
        c + "-" + (i + 1),
      );
  });
}
const test = all.slice(0, 2),
  logs = [{ id: test[0].id, ok: true, time: 1 }];
assert.equal(rating(test, logs), 3);
assert.equal(pick(test, logs), test[1]);
assert.equal(points(2, 1, true), 17);
assert.equal(points(2, 1, false), 0);
assert.notEqual(daily(all, logs, logs).category, test[0].category);
assert.equal(rating(test, Array(20).fill(logs[0])), 10);
assert.equal(rating(test, Array(20).fill({ ...logs[0], ok: false })), 1);
for (let c = 0; c < 10; c++)
  assert(all.filter((t) => t.category === c).length >= 20);
const answer = (id) => all.find((t) => t.id === id).answer;
function paths(x, y) {
  if (x < 0 || y < 0 || (x === 2 && y === 1)) return 0;
  return x === 0 && y === 0 ? 1 : paths(x - 1, y) + paths(x, y - 1);
}
assert.equal(answer("1-8"), paths(4, 3));
assert.equal(
  answer("1-12"),
  Math.max(...Array.from({ length: 31 }, (_, x) => x * (60 - 2 * x))),
);
assert.equal(
  answer("1-14"),
  String(
    Array.from({ length: 125 }, (_, i) => BigInt(i + 1)).reduce(
      (x, y) => x * y,
    ),
  ).match(/0+$/)[0].length,
);
assert.equal(
  answer("1-18"),
  Array.from({ length: 360 }, (_, i) => i + 1).filter((n) => 360 % n === 0)
    .length,
);
assert.equal(
  answer("3-17"),
  Array.from({ length: 100 }, (_, i) =>
    Math.max((i % 10) + 1, Math.floor(i / 10) + 1),
  ).filter((v) => v === 7).length,
);
assert.equal(answer("9-4"), Math.round((120 / 110 - 1) * 10000) / 100);
assert.equal(answer("9-20"), Math.round((Math.cbrt(125 / 64) - 1) * 100));
assert.equal(new Set(all.map((t) => t.level)).size, 10);
const failed = { ...logs[0], ok: false };
assert.equal(
  pick(test, [failed, ...Array(3).fill({ id: "other", ok: true })]),
  test[0],
);
assert(
  correct(
    all.find((t) => t.id === "1-6"),
    "2,4",
  ),
);
assert(
  !correct(
    all.find((t) => t.id === "1-20"),
    "",
  ),
);
console.log(all.length, "заданий: проверки пройдены");

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { box, cities, initial, turn, labs, replay } from "./src/engines.ts";
import { graphFeedback, inspectDesign, designs } from "./src/experiments.ts";
import { graphs, dataSets, cases } from "./src/scenarios.ts";
import { speechPack, modes } from "./src/speech.ts";
import { principles, principleById } from "./src/principles.ts";
import {
  classicLessons,
  labLessons,
  speechLessons,
} from "./src/content/lessons.ts";
import {
  lessons,
  calculation,
  checkAnswer,
  forecastInput,
  prediction,
  rivalOf,
  suggest,
} from "./src/boxLesson.ts";
import {
  day,
  interval,
  calibration,
  plan,
  transferExample,
  migrate,
  due,
  hintLimit,
  skill,
} from "./src/learning.ts";
import { signal, lexical } from "./src/sound.ts";
const speeches = speechPack(JSON.parse(readFileSync("src/content/ru.json")));
assert.deepEqual(
  [
    classicLessons.length,
    labLessons.length,
    speechLessons.length,
    lessons.length,
  ],
  [10, 5, 12, 10],
);
for (const [method, goal, plan, question, choices, answer, explanation] of [
  ...classicLessons,
  ...labLessons,
  ...speechLessons,
]) {
  assert(method && goal && plan && question && explanation && choices[answer]);
  assert.equal(new Set(choices).size, 2);
}
for (let i = 0; i < 10; i++) {
  const m = box(i, 924517),
    rows = [];
  while (rows.length < m.budget && m.remaining(rows).length > 1) {
    const input =
      i === 1
        ? [
            [5, 0],
            [2, 0],
          ][rows.length]
        : suggest(m, rows).input;
    for (const id of m.remaining(rows)) {
      assert(!calculation(m, rows, input, id).includes("undefined"));
    }
    rows.push(input);
  }
  assert.deepEqual(m.remaining(rows), [m.target]);
}
for (const blitz of speeches.filter((s) => s.mode === 1)) {
  assert.equal(new Set(blitz.steps).size, 20);
  assert(blitz.steps.every((q) => !q.includes("undefined")));
}
const analyticalIds = readdirSync("src")
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) =>
    JSON.parse(readFileSync("src/" + file)).map((task) => task.id),
  );
for (let lab = 0; lab < 6; lab++)
  for (let i = 0; i < 10; i++) analyticalIds.push("lab-" + lab + "-" + i);
for (const [name, ids] of Object.entries(principles))
  assert(ids.split(" ").length >= 2, name);
assert.deepEqual(
  Object.values(principles)
    .flatMap((ids) => ids.split(" "))
    .sort(),
  analyticalIds.sort(),
);
assert.equal(principleById.get("5-4"), principleById.get("lab-2-5"));
assert.notEqual(principleById.get("5-1"), principleById.get("5-4"));
for (const [mode, name] of modes.entries()) {
  const rows = speeches.filter((s) => s.mode === mode);
  assert.equal(new Set(rows.map((s) => s.title)).size, 25, name);
  for (const s of rows)
    assert(
      s.guide && s.criteria.length >= 3 && s.steps.length && s.goal && s.trap,
    );
}
for (const data of [graphs, dataSets, cases, labs, cities])
  assert.equal(new Set(data.map((a) => a[0])).size, 10);
for (const [, nodes, , edges] of graphs)
  for (const edge of edges.split(" ")) {
    assert.match(edge, /^\d[+-]\d$/);
    assert(nodes.split(";")[edge[0]] && nodes.split(";")[edge[2]]);
  }
for (const [name, cols, rows, , options] of dataSets) {
  assert.equal(new Set(options.split(";")).size, 3, name);
  for (const r of rows.split("|"))
    assert.equal(r.split(";").length, cols.split(";").length);
}
for (const c of cases) {
  assert(c[2].split(";")[c[6]]);
  assert.equal(c[3].split(";").length, 6);
  assert.equal(c[4].split(";").length, 2);
}
for (const l of labs) {
  const results = new Set();
  for (let x = 0; x <= 4; x++)
    for (let y = 0; y <= 4; y++)
      for (let z = 0; z <= 1; z++) {
        const output = l[4](x, y, z);
        assert(Number.isFinite(output));
        assert.equal(l[4](x, y, z), output);
        results.add(output);
      }
  assert(results.size >= 3);
}
const designsToCheck = [
  [
    [0, 0, 0],
    [1, 0, 0],
    [0, 2, 0],
    [1, 2, 0],
  ],
  [
    [1, 0, 1],
    [4, 0, 1],
    [1, 3, 1],
    [4, 3, 1],
  ],
  [
    [1, 2, 0],
    [2, 2, 0],
    [3, 2, 0],
  ],
  [
    [0, 2, 1],
    [1, 2, 1],
    [2, 2, 1],
    [3, 2, 1],
    [4, 2, 1],
  ],
  [
    [0, 0, 0],
    [0, 0, 1],
    [2, 0, 0],
    [2, 0, 1],
  ],
  [
    [1, 2, 0],
    [1, 4, 0],
    [3, 2, 0],
    [3, 4, 0],
  ],
  [
    [1, 3, 0],
    [2, 3, 0],
    [1, 2, 0],
  ],
  [
    [1, 0, 0],
    [4, 0, 0],
    [1, 4, 0],
    [4, 4, 0],
  ],
  [
    [2, 0, 0],
    [4, 0, 0],
    [2, 3, 0],
    [4, 3, 0],
  ],
  [
    [1, 3, 0],
    [2, 3, 0],
    [1, 3, 1],
    [2, 3, 1],
  ],
];
assert.equal(designs.length, labs.length);
for (const [i, settings] of designsToCheck.entries()) {
  const measure = (point) => [...point, labs[i][4](...point)];
  const rows = settings.map(measure);
  assert(!inspectDesign(i, rows).repeated);
  assert.equal(inspectDesign(i, rows.slice(1)).proof.length, 0, designs[i]);
  const report = inspectDesign(i, [...rows.reverse(), measure(settings[0])]);
  assert(report.paired && report.repeated && report.proof.length, designs[i]);
  const unrelated = [
    [0, 0, 0],
    [0, 0, 1],
    [0, 0, 1],
    [0, 0, 0],
  ].map(measure);
  assert.equal(inspectDesign(i, unrelated).proof.length, 0);
}
assert.deepEqual(graphFeedback(["А", "Б"], ["0+1"], ["0+1"]), []);
assert.match(graphFeedback(["А", "Б"], ["0+1"], ["0-1"])[0], /знак/);
assert.match(graphFeedback(["А", "Б"], ["0+1"], ["1+0"])[0], /направление/);
const firstBox = box(0, 0);
assert(
  Math.abs(firstBox.information([], [0, 0]) - (2 - 0.75 * Math.log2(3))) <
    1e-12,
);
assert.equal(firstBox.information([], [3, 0]), 2);
assert.equal(firstBox.information([[3, 0]], [0, 0]), 0);
assert.match(firstBox.review([[0, 0]])[0], /дал бы в среднем/);
// Проверяем различимость ВСЕХ гипотез фиксированной серией, без знания ответа.
for (let m = 0; m < 10; m++)
  for (let n = 0; n < 200; n++) {
    const seed = n * 4517;
    const model = box(m, seed),
      other = box(m, seed);
    assert.equal(model.target, other.target);
    const k =
      1 +
      Math.floor(
        (((Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296) * 3,
      );
    const probes =
      m === 4
        ? [
            [0, 0],
            [0, 1],
            [1, 1],
          ]
        : [
            [0, 1, 4],
            [0, 1, k + 3],
            [0, 1, 7],
            [0, 1, 3],
            [],
            [k, k + 1, k + 2, 1, 4],
            [3, 1, 2],
            [7, 4, 1],
            [0, 1, 2, 3, 4],
            [0, 1, 2, 3, 4],
          ][m].map((x) => [x, 0]);
    assert(probes.length <= model.budget);
    assert.equal(
      new Set(model.rules.map((_, j) => model.sequence(probes, j).join())).size,
      model.rules.length,
      "Не различимы " + m + " seed " + seed,
    );
    assert.deepEqual(model.remaining(probes), [model.target]);
    const point = forecastInput(model, probes);
    const result = prediction(model, probes, point, model.target);
    const truth = model.sequence(probes, model.target);
    const rival = rivalOf(model, probes, model.target);
    const evidence = rival.values.findIndex((v, j) => v !== truth[j]);
    assert(evidence >= 0);
    assert(checkAnswer(model, probes, model.target, evidence, result).ok);
    assert(!checkAnswer(model, probes, model.target, probes.length, result).ok);
    assert(!checkAnswer(model, probes, model.target, evidence, result + 1).ok);
  }
for (const c of cities) {
  const cheap = replay(c, [2, 2, 2, 2, 2, 2], 73);
  const invest = replay(c, [0, 2, 2, 2, 2, 2], 73);
  assert.equal(cheap.length, 6);
  assert.deepEqual(
    cheap.map((t) => t.shock),
    invest.map((t) => t.shock),
  );
  assert.equal(invest[1].state.capacity, cheap[1].state.capacity + 2);
  function search(s, seed) {
    if (s.round === 6) return +(s.trust >= 6 && s.cash >= 2);
    return [4, 2, 0].reduce((a, cost, i) => {
      if (s.cash < cost) return a;
      const t = turn(c, s, i, seed);
      assert(t.state.cash >= 0 && t.state.capacity >= 0);
      return a + search(t.state, seed);
    }, 0);
  }
  assert.throws(() => turn(c, initial(c), 4, 0));
  for (let i = 0; i < 50; i++) assert(search(initial(c), i * 4517) > 1, c[0]);
}
assert(replay(cities[7], [0, 0, 0], 0).length < 3);
const entries = [
  { id: "a", group: "g", level: 3, minutes: 3, principle: "x" },
  { id: "b", group: "h", level: 2, minutes: 4, principle: "y" },
  { id: "c", group: "g", level: 4, minutes: 3, principle: "x" },
];
const old = [
  { id: "a", time: 10, ok: false, hints: 0 },
  { id: "a", time: 100, ok: true, hints: 0 },
];
const logs = migrate(old, entries);
const harder = { ...entries[2], id: "d", level: 9 };
assert.equal(
  transferExample(entries[0], [harder, ...entries], new Map()).id,
  "c",
);
assert.equal(
  transferExample(entries[0], entries, new Map([["hy-c", {}]])),
  undefined,
);
assert.equal(logs[0].group, "g");
assert(!logs[1].fresh);
assert(!old[0].group);
assert.equal(skill("g", logs), 2);
assert.equal(hintLimit(logs, entries[0], true), 0);
assert.equal(interval({ days: 5 }, true, 0, 90), 15);
assert.equal(interval({ days: 5 }, false, 0), 1);
assert(!due({ time: 100, days: 2 }, day + 100));
assert(due({ time: 100, days: 2 }, day * 2 + 100));
assert.equal(plan(entries, logs, 10, true).length, 2);
assert.equal(plan(entries, logs.slice(0, 1), 3, false, 500)[0].id, "c");
const base = entries[0],
  hybrid = { ...base, id: "hy-a", profile: "hybrid" };
assert.deepEqual(plan([base, hybrid], logs, 10, false, 500), []);
assert.deepEqual(plan([hybrid], logs, 10, true, day * 100), []);
assert.equal(plan([base, hybrid], logs, 10, false, day * 4).length, 1);
const recentSpeech = { id: hybrid.id, time: day * 4, days: 2, ok: true };
assert.deepEqual(
  plan([hybrid], [...logs, recentSpeech], 10, false, day * 5),
  [],
);
assert.deepEqual(plan([base], [recentSpeech], 10, true, day * 8), []);
assert.equal(
  plan([hybrid], [...logs, recentSpeech], 10, false, day * 6).length,
  1,
);
assert.equal(
  calibration([
    { confidence: 100, ok: true },
    { confidence: 90, ok: false },
  ])[4].actual,
  50,
);
const wave = Float32Array.from({ length: 64000 }, (_, i) =>
  i < 8000 || (i >= 20000 && i < 28000)
    ? 0
    : 0.3 * Math.sin((2 * Math.PI * 200 * i) / 16000),
);
const a = signal(wave, 16000);
assert.equal(a.start, 0.5);
assert.deepEqual(a.pauses, [0.5]);
assert.equal(a.active, 3);
assert(a.pitch[0] > 190 && a.pitch[1] < 210);
assert.equal(signal(new Float32Array(16000), 16000).start, null);
assert.equal(lexical("Ну вот, вот пример", 30).wpm, 8);
assert.equal(lexical("Пример ".repeat(50), 60).unique, 1);
console.log(
  "Проверены: 275 речевых, 60 лабораторных, подбор, миграция и акустика",
);

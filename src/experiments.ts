// Each row contains two settings, the series (0 or 1) and the measured output.
export const designs = [
  "Сравните одни и те же два уровня нагрева при двух разных уровнях примеси в одной серии.",
  "Сравните одну и ту же пару уровней света без питания и с питанием в одной серии.",
  "При неизменных давлении и серии найдите два соседних шага влажности с разными приростами.",
  "Снимите показания для всех пяти доз при одном освещении и в одной серии.",
  "Сравните серии на пустой пробе (оба регулятора на нуле) и при ненулевой концентрации без нагрева.",
  "Сравните одну и ту же пару уровней смазки при двух нагрузках в одной серии.",
  "При одной серии измените по отдельности толщину и число стыков относительно общей точки.",
  "Проверьте одну и ту же пару температур при двух кислотностях с противоположными знаками эффекта в одной серии.",
  "Найдите пару яркостей с одинаковым отсчётом и повторите её при меньшем усилении с разными отсчётами в той же серии.",
  "Сравните изменение отклика при одном и том же изменении состава в двух сериях с одинаковой выдержкой.",
];

export function inspectDesign(index: number, rows: number[][]) {
  const repeated =
    new Set(rows.map((r) => r.slice(0, 3).join())).size < rows.length;
  const pairs = rows.flatMap((a, i) =>
    rows.flatMap((b, j) => {
      const axis = a.findIndex((v, k) => k < 3 && v !== b[k]);
      if (
        axis < 0 ||
        a[axis] >= b[axis] ||
        a.some((v, k) => k < 3 && k !== axis && v !== b[k])
      )
        return [];
      const delta = b[3] - a[3];
      return [
        {
          a,
          b,
          axis,
          delta,
          label:
            "№" +
            (i + 1) +
            " → №" +
            (j + 1) +
            ": Δ отклика " +
            (delta > 0 ? "+" : "") +
            delta,
        },
      ];
    }),
  );
  type Pair = (typeof pairs)[number];
  function compare(check: (p: Pair, q: Pair) => boolean) {
    for (const p of pairs) {
      const q = pairs.find((q) => check(p, q));
      if (q) return [p.label, q.label];
    }
    return [];
  }
  function evidence() {
    if (index === 2)
      return compare(
        (p, q) =>
          p.axis === 0 &&
          q.axis === 0 &&
          p.b === q.a &&
          p.b[0] === p.a[0] + 1 &&
          q.b[0] === q.a[0] + 1 &&
          p.delta !== q.delta,
      );
    if (index === 3) {
      for (const row of rows) {
        const series = rows.filter((r) => r[1] === row[1] && r[2] === row[2]);
        const doses = new Map(series.map((r) => [r[0], r[3]]));
        if (doses.size === 5)
          return [
            "Дозы 0–4 → " + [0, 1, 2, 3, 4].map((x) => doses.get(x)).join(", "),
          ];
      }
      return [];
    }
    if (index === 4)
      return compare(
        (p, q) =>
          p.axis === 2 &&
          q.axis === 2 &&
          !p.a[0] &&
          !p.a[1] &&
          q.a[0] > 0 &&
          !q.a[1],
      );
    if (index === 6)
      return compare(
        (p, q) =>
          p.axis === 0 &&
          q.axis === 1 &&
          [p.a, p.b].some((r) => r === q.a || r === q.b),
      );

    // A matched contrast: vary the same factor over the same range twice,
    // changing only the moderator between the two comparisons.
    const axis = index === 5 ? 1 : 0;
    const moderator = index === 9 ? 2 : index === 5 ? 0 : 1;
    const fixed = 3 - axis - moderator;
    return compare(
      (p, q) =>
        p.axis === axis &&
        q.axis === axis &&
        p.a[axis] === q.a[axis] &&
        p.b[axis] === q.b[axis] &&
        p.a[fixed] === q.a[fixed] &&
        p.a[moderator] < q.a[moderator] &&
        (index !== 1 || p.a[1] === 0) &&
        (index !== 7 || p.delta * q.delta < 0) &&
        (index !== 8 || (p.delta !== 0 && q.delta === 0)),
    );
  }
  const proof = evidence();
  return { repeated, paired: pairs.length > 0, proof };
}

export function graphFeedback(
  nodes: string[],
  expected: string[],
  actual: string[],
) {
  const notes: string[] = [];
  const unmatched = new Set(actual.filter((e) => !expected.includes(e)));
  for (const edge of expected.filter((e) => !actual.includes(e))) {
    const [a, sign, b] = edge;
    const label = nodes[+a] + " " + sign + "→ " + nodes[+b];
    const reversed = [...unmatched].find((e) => e[0] === b && e[2] === a);
    if (unmatched.delete(a + (sign === "+" ? "-" : "+") + b))
      notes.push("Исправьте знак: " + label);
    else if (reversed) {
      unmatched.delete(reversed);
      notes.push("Проверьте направление: " + label);
    } else notes.push("Пропущена связь: " + label);
  }
  for (const e of unmatched)
    notes.push(
      "Нет прямого влияния в условии: " + nodes[+e[0]] + " → " + nodes[+e[2]],
    );
  return notes;
}

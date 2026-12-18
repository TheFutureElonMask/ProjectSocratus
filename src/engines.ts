export const engines = [
  "Чёрный ящик",
  "Научная лаборатория",
  "Причинный граф",
  "Анализ выборок",
  "Большое расследование",
  "Симулятор",
];
export function rng(seed: number) {
  let v = seed >>> 0;
  return () => {
    v = (Math.imul(1664525, v) + 1013904223) >>> 0;
    return v / 4294967296;
  };
}
export const families = [
  "Сдвиг и масштаб",
  "Остатки",
  "Зеркальная граница",
  "Квадратичная зависимость",
  "Два логических входа",
  "Условная ветка",
  "Память одного шага",
  "Накопитель",
  "Счётчик совпадений",
  "Автомат с переключателем",
];
export function box(index: number, seed: number) {
  const random = rng(seed),
    k = 1 + Math.floor(random() * 3),
    m = k + 4;
  const models: [
    string,
    (x: number, y: number, s: number) => number,
    ((x: number, y: number, s: number) => number)?,
  ][][] = [
    [
      [k + "x + 2", (x) => k * x + 2],
      [k + "x − 2", (x) => k * x - 2],
      ["2 − " + k + "x", (x) => 2 - k * x],
      [k + 1 + "x + 2", (x) => (k + 1) * x + 2],
    ],
    [
      ["x mod " + m, (x) => x % m],
      ["(x + 1) mod " + m, (x) => (x + 1) % m],
      ["2x mod " + m, (x) => (2 * x) % m],
      ["x mod " + (m - 1), (x) => x % (m - 1)],
    ],
    [
      ["|x − " + k + "|", (x) => Math.abs(x - k)],
      ["max(x," + k + ")", (x) => Math.max(x, k)],
      ["min(x," + k + ")", (x) => Math.min(x, k)],
      ["|2x − " + k + "|", (x) => Math.abs(2 * x - k)],
    ],
    [
      ["x² + " + k, (x) => x * x + k],
      ["(x + " + k + ")²", (x) => (x + k) ** 2],
      ["x(x + " + k + ")", (x) => x * (x + k)],
      ["x² − " + k, (x) => x * x - k],
    ],
    [
      ["И", (x, y) => x & y],
      ["ИЛИ", (x, y) => x | y],
      ["Исключающее ИЛИ", (x, y) => x ^ y],
      ["Равенство", (x, y) => +(x === y)],
      ["НЕ (И)", (x, y) => 1 - (x & y)],
    ],
    [
      ["x < " + k + " ? 0 : x", (x) => (x < k ? 0 : x)],
      ["x ≤ " + k + " ? 0 : x", (x) => (x <= k ? 0 : x)],
      ["x чётно ? 0 : x", (x) => (x % 2 ? x : 0)],
      ["x нечётно ? 0 : x", (x) => (x % 2 ? 0 : x)],
    ],
    [
      ["x + прошлый x", (x, y, s) => x + s, (x) => x],
      ["x − прошлый x", (x, y, s) => x - s, (x) => x],
      ["прошлый x", (x, y, s) => s, (x) => x],
      ["|x − прошлый x|", (x, y, s) => Math.abs(x - s), (x) => x],
    ],
    [
      ["сумма с начала", (x, y, s) => s + x, (x, y, s) => s + x],
      [
        "максимум с начала",
        (x, y, s) => Math.max(s, x),
        (x, y, s) => Math.max(s, x),
      ],
      ["сумма mod " + m, (x, y, s) => (s + x) % m, (x, y, s) => s + x],
      ["сумма до текущего ввода", (x, y, s) => s, (x, y, s) => s + x],
    ],
    [
      ...["равных " + k, "больше " + k, "меньше " + k, "чётных"].map(
        (
          name,
          i,
        ): [
          string,
          (x: number, y: number, s: number) => number,
          (x: number, y: number, s: number) => number,
        ] => {
          const f = (x: number, y: number, s: number) =>
            s + Number([x === k, x > k, x < k, x % 2 === 0][i]);
          return ["Число " + name, f, f];
        },
      ),
    ],
    [
      ...["нуле", "нечётном x", "каждом вводе", "x ≥ " + k].map(
        (
          name,
          i,
        ): [
          string,
          (x: number, y: number, s: number) => number,
          (x: number, y: number, s: number) => number,
        ] => {
          const f = (x: number, y: number, s: number) =>
            s ^ Number([!x, x % 2 === 1, true, x >= k][i]);
          return ["Смена бита при " + name, f, f];
        },
      ),
    ],
  ];
  const rules = models[index],
    target = Math.floor(random() * rules.length);
  function sequence(inputs: number[][], i: number) {
    let state = 0;
    const [, f, next] = rules[i];
    return inputs.map(([x, y]) => {
      const value = f(x, y, state);
      if (next) state = next(x, y, state);
      return value;
    });
  }
  function remaining(inputs: number[][]) {
    const truth = sequence(inputs, target);
    return rules
      .map((_, i) => i)
      .filter((i) => sequence(inputs, i).every((v, j) => v === truth[j]));
  }
  const domain =
    index === 4
      ? [
          [0, 0],
          [1, 1],
          [1, 0],
          [0, 1],
        ]
      : Array.from({ length: 10 }, (_, j) => [(j + 3) % 10, 0]);
  // Before seeing the next output, average over the still possible rules.
  function information(history: number[][], input: number[]) {
    const candidates = remaining(history);
    const counts = new Map<number, number>();
    for (const candidate of candidates) {
      const out = sequence([...history, input], candidate).at(-1)!;
      counts.set(out, (counts.get(out) ?? 0) + 1);
    }
    return [...counts.values()].reduce((bits, n) => {
      const p = n / candidates.length;
      return bits - p * Math.log2(p);
    }, 0);
  }
  function review(inputs: number[][]) {
    return inputs.map((input, j) => {
      const history = inputs.slice(0, j);
      const expected = information(history, input);
      const before = remaining(history).length,
        after = remaining([...history, input]).length;
      const best = domain
        .map((pair) => ({ pair, bits: information(history, pair) }))
        .reduce((a, b) => (b.bits > a.bits ? b : a));
      const label = (pair: number[]) =>
        index === 4 ? pair.join(", ") : pair[0];
      return (
        "№" +
        (j + 1) +
        ": " +
        label(input) +
        " → " +
        sequence([...history, input], target).at(-1) +
        ". Версий: " +
        before +
        " → " +
        after +
        ". Получено " +
        Math.log2(before / after).toFixed(2) +
        " бит. Ожидалось " +
        expected.toFixed(2) +
        " бит" +
        (best.bits > expected + 1e-9
          ? "; ввод " +
            label(best.pair) +
            " дал бы в среднем " +
            best.bits.toFixed(2) +
            " бит."
          : " — максимум на этом шаге.")
      );
    });
  }
  return {
    index,
    k,
    m,
    rules: rules.map((r) => r[0]),
    target,
    sequence,
    remaining,
    domain,
    information,
    review,
    budget: index < 4 ? 3 : index < 7 ? 5 : 7,
  };
}
export const labs = [
  [
    "Кристаллизация",
    "Нагрев",
    "Примесь",
    "Повышает ли нагрев выход независимо от примеси?",
    (x: number, y: number, z: number) => 20 + 5 * x - 2 * y,
    "При каждом шаге нагрева выход растёт на 5 при любой фиксированной примеси. Вклад примеси −2.",
  ],
  [
    "Питательная среда",
    "Свет",
    "Питание",
    "Влияет ли свет при отсутствии питания?",
    (x: number, y: number, z: number) => 5 + x * y * 3,
    "Эффект света равен 3 × питание: при нуле он исчезает. Сравните две пары с разным питанием.",
  ],
  [
    "Влажность бумаги",
    "Влажность",
    "Давление",
    "Одинаков ли прирост при каждом шаге влажности?",
    (x: number, y: number, z: number) => 10 + Math.min(x, 2) * 4 + y,
    "После второй ступени влажности наступает насыщение. Сравните соседние интервалы при одном давлении.",
  ],
  [
    "Биосенсор",
    "Доза",
    "Освещение",
    "Найдите режим максимального отклика при одном уровне освещения.",
    (x: number, y: number, z: number) => 30 - (x - 2) ** 2 * 3 + y,
    "Максимум при дозе 2. Большая доза снижает отклик; одну восходящую ветвь нельзя экстраполировать.",
  ],
  [
    "Калибровка фотометра",
    "Концентрация",
    "Нагрев",
    "Почему одна настройка даёт два результата в разных сериях?",
    (x: number, y: number, z: number) => 3 * x + 2 * y + 8 * z,
    "В серии Б скрыто смещение нуля +8. Сравните пустую пробу между сериями и повторите на ненулевой концентрации.",
  ],
  [
    "Трение",
    "Нагрузка",
    "Смазка",
    "Сохраняет ли смазка одинаковую абсолютную пользу?",
    (x: number, y: number, z: number) => 5 + (4 - y) * x,
    "Один шаг смазки снижает показание на величину нагрузки. При нулевой нагрузке эффекта нет.",
  ],
  [
    "Изоляция",
    "Толщина",
    "Число стыков",
    "Можно ли компенсировать каждый дополнительный стык толщиной?",
    (x: number, y: number, z: number) => 30 - 2 * x + 6 * y,
    "Стык добавляет 6, единица толщины убирает 2. Нужны три шага, в диапазоне 0–4 это не всегда возможно.",
  ],
  [
    "Фермент",
    "Температура",
    "Кислотность",
    "От чего зависит смена направления температурного эффекта?",
    (x: number, y: number, z: number) => 20 + x * (2 - y),
    "Наклон равен 2 минус кислотность. Выше двух он отрицательный, ровно при двух — нулевой.",
  ],
  [
    "Оптика",
    "Яркость",
    "Усиление",
    "Проверьте версию: рост яркости всегда меняет отсчёт.",
    (x: number, y: number, z: number) => Math.min(18, (x + 1) * (y + 1) * 2),
    "Прибор обрезает отсчёт на 18. На большом усилении разные входы неразличимы. Снизьте усиление.",
  ],
  [
    "Контроль партий",
    "Доля компонента",
    "Выдержка",
    "Различается ли чувствительность к составу между сериями?",
    (x: number, y: number, z: number) => 10 + (1 + z * 3) * x + y,
    "В партии Б изменился наклон: +4 вместо +1. Нулевые пробы совпадают, поэтому сравнения только нулей мало.",
  ],
] as const;
export type City = [
  string,
  string,
  string,
  string,
  number,
  number,
  number,
  string,
];
export const cities: City[] = [
  [
    "Вода для долины",
    "ремонт каналов",
    "поставка воды",
    "водохранилище",
    6,
    4,
    1,
    "Засуха",
  ],
  [
    "Городская клиника",
    "обучение команды",
    "дополнительная смена",
    "резерв специалистов",
    5,
    5,
    2,
    "Волна обращений",
  ],
  [
    "Студия разработки",
    "автотесты",
    "поддержка клиентов",
    "мощность поддержки",
    7,
    4,
    2,
    "Сбой релиза",
  ],
  [
    "Заповедник",
    "восстановление почв",
    "патрулирование",
    "устойчивость экосистемы",
    5,
    6,
    1,
    "Пожарный сезон",
  ],
  [
    "Научный центр",
    "новый стенд",
    "контрактные опыты",
    "оборудование",
    8,
    2,
    1,
    "Задержка поставки",
  ],
  [
    "Портовый терминал",
    "ремонт крана",
    "аренда техники",
    "пропускная способность",
    6,
    5,
    2,
    "Внеплановый рейс",
  ],
  [
    "Теплосеть",
    "изоляция труб",
    "резервный котёл",
    "тепловой резерв",
    7,
    4,
    2,
    "Похолодание",
  ],
  [
    "Издательство",
    "редакторская школа",
    "внештатная вычитка",
    "редакторские часы",
    4,
    6,
    2,
    "Срочный заказ",
  ],
  [
    "Региональная сеть",
    "модернизация путей",
    "резервный автобус",
    "парк маршрутов",
    6,
    3,
    1,
    "Ремонт дороги",
  ],
  [
    "Орбитальная станция",
    "модернизация батарей",
    "аварийное питание",
    "ёмкость батарей",
    8,
    4,
    2,
    "Затмение",
  ],
];
export const policies = [
  "Спрос сверх мощности можно покрыть запасом воды. Излишек переходит в запас до 3 единиц.",
  "Необслуженные пациенты возвращаются: до 2 единиц дефицита добавляется к спросу следующего хода.",
  "Две экономии подряд создают технический долг: мощность падает на 1 со следующего хода.",
  "При полном покрытии спроса два раунда подряд восстановление почвы даёт ещё +1 к следующей мощности.",
  "Каждый третий раунд при мощности не ниже 6 поступает грант +3. Нехватка сейчас не отменяет грант.",
  "Часть груза переносится: половина дефицита с округлением вверх прибавляется к следующей заявке. Обслуженный без задержки шок даёт +2 средств.",
  "При похолодании без резервного котла потери доверия от дефицита удваиваются.",
  "Два подряд заказа внешней вычитки снижают доверие на 2 из-за несогласованности правок.",
  "Каждый раунд с доверием не ниже 9 добавляет 1 к спросу следующего хода: приходят новые пассажиры.",
  "При затмении батареи теряют 1 мощности после хода, если не включено аварийное питание.",
];
export const initial = (c: City) => ({
  cash: c[4],
  capacity: c[5],
  trust: 8,
  pending: 0,
  round: 0,
  buffer: 0,
  previous: -1,
  short: 1,
});
// Change a decision, not the subsequent policy or the sequence of shocks.
// An unaffordable later move invalidates that comparison: no silent substitution.
export function replay(city: City, actions: number[], seed: number) {
  let state = initial(city);
  const rounds = [];
  for (const action of actions) {
    if ([4, 2, 0][action] > state.cash) break;
    const result = turn(city, state, action, seed);
    rounds.push(result);
    state = result.state;
  }
  return rounds;
}
export function turn(
  c: City,
  state: ReturnType<typeof initial>,
  action: number,
  seed: number,
) {
  const mode = cities.findIndex((v) => v[0] === c[0]);
  if (
    !Number.isInteger(action) ||
    action < 0 ||
    action > 2 ||
    [4, 2, 0][action] > state.cash ||
    state.round >= 6
  )
    throw Error("Недопустимый ход");
  const shock = rng(seed + state.round * 1337)() < 0.32 ? 2 : 0;
  const demand =
    4 +
    c[6] +
    shock +
    Math.floor(state.round / 3) +
    (mode === 0 ? 0 : state.buffer);
  const capacity = state.capacity + state.pending;
  const supply =
    capacity + (action === 1 ? 3 : 0) + (mode === 0 ? state.buffer : 0);
  const short = Math.max(0, demand - supply);
  const penalty = mode === 7 && action === 1 && state.previous === 1 ? 2 : 0;
  const loss = short * (mode === 6 && shock && action !== 1 ? 2 : 1);
  const trust = Math.min(
    12,
    state.trust + (short ? -loss : 1) - (action === 2 ? 1 : 0) - penalty,
  );
  const bonus =
    mode === 4 && state.round % 3 === 2 && capacity >= 6
      ? 3
      : mode === 5 && shock && !short
        ? 2
        : 0;
  const cash = state.cash - [4, 2, 0][action] + (trust >= 6 ? 2 : 1) + bonus;
  const buffer =
    mode === 0
      ? Math.min(3, Math.max(0, supply - demand))
      : mode === 1
        ? Math.min(short, 2)
        : mode === 5
          ? Math.ceil(short / 2)
          : mode === 8 && trust >= 9
            ? 1
            : 0;
  const extra =
    mode === 2 && action === 2 && state.previous === 2
      ? -1
      : mode === 3 && !short && !state.short
        ? 1
        : mode === 9 && shock && action !== 1
          ? -1
          : 0;
  return {
    state: {
      cash,
      trust,
      capacity,
      pending: Math.max(-capacity, (action === 0 ? 2 : 0) + extra),
      round: state.round + 1,
      previous: action,
      short,
      buffer,
    },
    demand,
    short,
    shock,
  };
}

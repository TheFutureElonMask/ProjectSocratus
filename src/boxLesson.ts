import type { box } from "./engines";
export type Machine = ReturnType<typeof box>;
export type Inputs = number[][];
export const lessons = [
  [
    "Масштаб и сдвиг",
    "Запись 3x означает «умножить x на 3». Сначала умножайте, затем прибавляйте или вычитайте.",
    "При x = 0 правила 3x + 1 и 2x + 1 дают 1. При x = 2 они дают 7 и 5. Если ящик вернул 5, подходит второе правило.",
    "Для проверки множителя возьмите ненулевое число.",
  ],
  [
    "Остаток от деления",
    "x — ваше число, 2x — удвоенное число. mod означает остаток от деления. 8 mod 6 = 2: из восьми вычли одну шестёрку, осталось два.",
    "При x = 2 правила x mod 3 и x mod 4 оба дают 2. А при x = 4 они дают 1 и 0. Если ящик вернул 1, подходит первое правило.",
    "Если делители разные, проверьте число, которое делится на один из них без остатка.",
  ],
  [
    "Расстояние до границы",
    "Вертикальные черты означают расстояние до нуля: |−3| = 3. min выбирает меньшее число, max — большее.",
    "При x = 4 и |x − 2|, и min(x, 2) дают 2. Но при x = 0 расстояние равно 2, а минимум равен 0. Ответ 0 исключает расстояние.",
    "Сравните поведение ниже и выше границы.",
  ],
  [
    "Квадраты и скобки",
    "x² — число, умноженное на себя. В (x + 1)² сначала сложите, а в x² + 1 сначала возведите в квадрат.",
    "При x = 0 оба правила дают 1. При x = 2 получаются 9 и 5. Если результат 5, единицу прибавляют уже после возведения в квадрат.",
    "Ноль может скрыть разницу. Попробуйте ненулевое число.",
  ],
  [
    "Два переключателя",
    "1 означает «включено», 0 — «выключено». И требует двух единиц, ИЛИ — хотя бы одной, исключающее ИЛИ — ровно одной. Равенство проверяет совпадение, НЕ (И) меняет ответ И на противоположный.",
    "Для пары (1, 0) обычное и исключающее ИЛИ возвращают 1. Для (1, 1) обычное ИЛИ даёт 1, исключающее — 0. Этот опыт различает их.",
    "Проверьте пары с разным числом единиц. Во всех этих правилах перестановка входов ничего не меняет.",
  ],
  [
    "Условие и исключение",
    "Запись «условие ? 0 : x» значит: если условие верно, вернуть 0, иначе само число. Знак ≤ включает равенство, < — нет.",
    "Если граница 4, то для 3 оба условия «меньше» и «не больше» верны. Для 4 только второе верно: ответ 0 укажет на него.",
    "Проверьте саму границу, а затем числа разной чётности.",
  ],
  [
    "Память на один ход",
    "В начале прошлое число равно 0. После каждого опыта запоминается отправленное число, а не ответ. |a − b| — расстояние между числами.",
    "После ввода 6 отправили 2. Разность равна 2 − 6 = −4, расстояние равно 4. Ответ −4 исключает расстояние.",
    "После большого числа отправьте меньшее. Не начинайте расчёт заново.",
  ],
  [
    "Накопление",
    "В начале сумма и максимум равны 0. Сумма растёт с каждым вводом, максимум хранит наибольшее число. mod оставляет остаток от деления.",
    "После 4 и 2 сумма равна 6, максимум — 4, сумма до второго ввода — тоже 4. Ещё одна 1 разделит последние два правила: 4 против 6.",
    "Уменьшите следующий ввод и проверьте, что произойдёт при переходе суммы через делитель.",
  ],
  [
    "Счётчик событий",
    "Счёт начинается с 0. Если введённое число подходит под условие, счётчик прибавляет 1, иначе сохраняет значение. Видно значение после проверки.",
    "Счётчик чётных после 2, 3, 4 покажет 1, 1, 2. Счётчик чисел больше 2 покажет 0, 1, 2. Последние ответы равны, но первый уже отличает правила.",
    "Следите за изменением на каждом шаге. Ноль тоже чётный.",
  ],
  [
    "Переключатель с памятью",
    "В начале состояние равно 0. Когда условие выполнено, 0 превращается в 1, а 1 — в 0. Иначе значение не меняется. Вы видите новое состояние.",
    "На входах 3, 3, 2 переключение по нечётным даёт 1, 0, 0. Переключение на каждом ходе даёт 1, 0, 1. Третий ответ различает версии.",
    "Смотрите, когда меняется состояние, а не только когда получается единица.",
  ],
] as const;

export function inputName(machine: Machine, input: number[]) {
  return machine.index === 4 ? "(" + input.join(", ") + ")" : String(input[0]);
}
export function forecastInput(machine: Machine, inputs: Inputs) {
  return machine.domain.find(
    (pair) => !inputs.some((row) => row[0] === pair[0] && row[1] === pair[1]),
  )!;
}
export function prediction(
  machine: Machine,
  history: Inputs,
  input: number[],
  rule: number,
) {
  return machine.sequence([...history, input], rule).at(-1)!;
}
// All displayed results come from the actual generator. Only the explanation is verbal.
export function calculation(
  machine: Machine,
  history: Inputs,
  [x, y]: number[],
  rule: number,
) {
  const { k, m, index } = machine;
  const previous = history.at(-1)?.[0] ?? 0;
  const sum = history.reduce((n, row) => n + row[0], 0);
  const state = machine.sequence(history, rule).at(-1) ?? 0;
  const mod = (a: number, b: number) =>
    a + " − " + Math.floor(a / b) + " × " + b + " (остаток)";
  switch (index) {
    case 0:
      return [
        k + " × " + x + " + 2",
        k + " × " + x + " − 2",
        "2 − " + k + " × " + x,
        k + 1 + " × " + x + " + 2",
      ][rule];
    case 1:
      return [
        mod(x, m),
        "Прибавить 1: " + mod(x + 1, m),
        "Удвоить: " + mod(2 * x, m),
        mod(x, m - 1),
      ][rule];
    case 2:
      return [
        "Расстояние от " + x + " до " + k,
        "Большее из " + x + " и " + k,
        "Меньшее из " + x + " и " + k,
        "Расстояние от " + 2 * x + " до " + k,
      ][rule];
    case 3:
      return [
        x + " × " + x + " + " + k,
        x + k + " × " + (x + k),
        x + " × " + (x + k),
        x + " × " + x + " − " + k,
      ][rule];
    case 4:
      return (
        [
          "Оба равны 1?",
          "Есть хотя бы одна 1?",
          "Ровно одна 1?",
          "Оба одинаковы?",
          "Есть хотя бы один 0?",
        ][rule] +
        " (" +
        x +
        ", " +
        y +
        ")"
      );
    case 5:
      return (
        ["Меньше " + k, "Не больше " + k, "Чётное", "Нечётное"][rule] +
        "? " +
        ([x < k, x <= k, x % 2 === 0, x % 2 === 1][rule]
          ? "Да, вернуть 0"
          : "Нет, вернуть " + x)
      );
    case 6:
      return [
        x + " + " + previous,
        x + " − " + previous,
        "Прошлый ввод: " + previous,
        "|" + x + " − " + previous + "|",
      ][rule];
    case 7:
      return [
        sum + " + " + x,
        "Большее из " + state + " и " + x,
        mod(sum + x, m),
        "Сумма до ввода: " + sum,
      ][rule];
    case 8:
      return (
        "Было " +
        state +
        ([x === k, x > k, x < k, x % 2 === 0][rule]
          ? " · прибавить 1"
          : " · не прибавлять")
      );
    default:
      return (
        "Было " +
        state +
        ([x === 0, x % 2 === 1, true, x >= k][rule]
          ? " · переключить"
          : " · оставить")
      );
  }
}
export function suggest(machine: Machine, history: Inputs) {
  const choices = machine.domain.map((input) => ({
    input,
    bits: machine.information(history, input),
  }));
  return choices.reduce((a, b) => (b.bits > a.bits ? b : a));
}
// Choose the most difficult rival of the learner's rule, never using the secret rule.
export function rivalOf(machine: Machine, inputs: Inputs, guess: number) {
  const expected = machine.sequence(inputs, guess);
  const alternatives = machine.rules.flatMap((_, rule) => {
    if (rule === guess) return [];
    const values = machine.sequence(inputs, rule);
    return [
      {
        rule,
        values,
        differences: values.filter((v, j) => v !== expected[j]).length,
      },
    ];
  });
  return alternatives.reduce((a, b) =>
    a.differences <= b.differences ? a : b,
  );
}
export function checkAnswer(
  machine: Machine,
  inputs: Inputs,
  guess: number,
  evidence: number,
  forecast: number,
) {
  const remaining = machine.remaining(inputs);
  const rival = rivalOf(machine, inputs, guess);
  const actual = machine.sequence(inputs, machine.target);
  const point = forecastInput(machine, inputs);
  const output = prediction(machine, inputs, point, machine.target);
  const wrongAt = machine
    .sequence(inputs, guess)
    .findIndex((v, j) => v !== actual[j]);
  const witness = rival.values.findIndex((v, j) => v !== actual[j]);
  const proof =
    evidence >= 0 &&
    evidence < inputs.length &&
    rival.values[evidence] !== actual[evidence];
  const ok =
    remaining.length === 1 &&
    guess === machine.target &&
    proof &&
    forecast === output;
  const next = remaining.length > 1 ? suggest(machine, inputs) : null;
  const lines = [
    "Правило ящика: " + machine.rules[machine.target] + ".",
    ...inputs.map((row, j) => {
      const before = machine.remaining(inputs.slice(0, j));
      const after = machine.remaining(inputs.slice(0, j + 1));
      const removed = before
        .filter((id) => !after.includes(id))
        .map((id) => machine.rules[id]);
      return (
        "Опыт " +
        (j + 1) +
        ": " +
        inputName(machine, row) +
        " → " +
        actual[j] +
        ". " +
        (removed.length
          ? "Исключены: " + removed.join("; ") + "."
          : machine.index >= 6
            ? "Правила пока не разделились, но у ящика есть память."
            : "Этот ввод не исключил ни одного правила.")
      );
    }),
    wrongAt >= 0
      ? "Ваш выбор противоречит опыту №" +
        (wrongAt + 1) +
        ": ожидалось " +
        machine.sequence(inputs, guess)[wrongAt] +
        ", получено " +
        actual[wrongAt] +
        "."
      : "",
    remaining.length > 1
      ? "Угадать недостаточно. Наблюдениям подходят: " +
        remaining.map((i) => machine.rules[i]).join("; ") +
        "."
      : "",
    next && next.bits > 0
      ? "Как различить версии: для " +
        inputName(machine, next.input) +
        " они дали бы " +
        remaining
          .map(
            (i) =>
              machine.rules[i] +
              " → " +
              prediction(machine, inputs, next.input, i),
          )
          .join("; ") +
        "."
      : "",
    witness < 0
      ? "Опыты не исключают «" + machine.rules[rival.rule] + "»."
      : (proof ? "Альтернатива исключена верно. " : "Проверьте обоснование. ") +
        "В опыте №" +
        ((proof ? evidence : witness) + 1) +
        " правило «" +
        machine.rules[rival.rule] +
        "» дало бы " +
        rival.values[proof ? evidence : witness] +
        ", а ящик вернул " +
        actual[proof ? evidence : witness] +
        ".",
    "Прогноз для " +
      inputName(machine, point) +
      ": " +
      forecast +
      ". " +
      calculation(machine, inputs, point, machine.target) +
      " → " +
      output +
      ". " +
      (forecast === output ? "Совпало." : "Проверьте порядок действий."),
    "На будущее: " + lessons[machine.index][3],
  ].filter(Boolean);
  return { ok, lines };
}

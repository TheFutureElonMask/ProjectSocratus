import { dossiers } from "./dossiers";
import { designs, graphFeedback, inspectDesign } from "./experiments";
import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  box,
  cities,
  initial,
  labs,
  turn,
  policies,
  replay,
  type City,
} from "./engines";
import { cases, graphs, dataSets } from "./scenarios";
function Input({
  name,
  value,
  change,
  max = 4,
}: {
  name: string;
  value: number;
  change: (v: number) => void;
  max?: number;
}) {
  return (
    <label>
      {name}{" "}
      <select value={value} onChange={(e) => change(+e.target.value)}>
        {Array.from({ length: max + 1 }, (_, i) => (
          <option key={i}>{i}</option>
        ))}
      </select>
    </label>
  );
}
const graphLabel = (edge: string, nodes: string[]) =>
  nodes[+edge[0]] + " " + edge[1] + "→ " + nodes[+edge[2]];
function Diagram({ nodes, edges }: { nodes: string[]; edges: string[] }) {
  const point = (i: number) => [
    225 + 140 * Math.sin((2 * Math.PI * i) / nodes.length),
    145 - 110 * Math.cos((2 * Math.PI * i) / nodes.length),
  ];
  return (
    <svg viewBox="0 0 450 290" className="diagram">
      {edges.map((e) => {
        const [a, b] = point(+e[0]),
          [x, y] = point(+e[2]),
          angle = Math.atan2(y - b, x - a),
          u = Math.cos(angle),
          v = Math.sin(angle),
          margin = Math.min(66 / Math.abs(u), 21 / Math.abs(v)),
          endX = x - u * margin,
          endY = y - v * margin;
        return (
          <g key={e} color={e[1] === "+" ? "#169875" : "#e06742"}>
            <path
              stroke="currentColor"
              strokeWidth={2}
              d={`M${a} ${b} L${endX} ${endY}`}
            />
            <path
              fill="currentColor"
              transform={`translate(${endX} ${endY}) rotate(${(angle * 180) / Math.PI})`}
              d="M0 0l-12 -6v12z"
            />
            <text
              fill="currentColor"
              x={(a + x) / 2 + 8 * v}
              y={(b + y) / 2 - 8 * u}
              fontWeight="bold"
              fontSize="20"
            >
              {e[1]}
            </text>
          </g>
        );
      })}
      {nodes.map((n, i) => {
        const [x, y] = point(i);
        return (
          <g key={n}>
            <rect
              x={x - 62}
              y={y - 17}
              rx="9"
              width={124}
              height={34}
              fill="var(--tint)"
            />
            <text
              x={x}
              y={y + 5}
              textAnchor="middle"
              fill="var(--ink)"
              fontSize="13"
            >
              {n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
function Replay({
  city,
  moves,
  seed,
}: {
  city: City;
  moves: number[];
  seed: number;
}) {
  const [round, setRound] = useState(0);
  const [action, setAction] = useState((moves[0] + 1) % 3);
  const labels = [city[1], city[2], "экономия"];
  const original = replay(city, moves, seed);
  const changed = replay(
    city,
    moves.map((v, j) => (j === round ? action : v)),
    seed,
  );
  const final = changed.at(-1)?.state;
  return (
    <details>
      <summary>Что изменит один другой ход?</summary>
      <p>
        События и все остальные решения останутся прежними. Сравните, когда
        проявится эффект замены.
      </p>
      <div className="actions">
        <select
          aria-label="Заменить ход"
          value={round}
          onChange={(e) => {
            const j = Number(e.target.value);
            setRound(j);
            setAction((moves[j] + 1) % 3);
          }}
        >
          {moves.map((v, j) => (
            <option key={j} value={j}>
              {j + 1}. {labels[v]}
            </option>
          ))}
        </select>
        <select
          aria-label="Другое решение"
          value={action}
          onChange={(e) => setAction(+e.target.value)}
        >
          {labels.map(
            (name, j) =>
              j !== moves[round] && (
                <option key={j} value={j}>
                  {name}
                </option>
              ),
          )}
        </select>
      </div>
      <small>Исходное значение → после замены</small>
      <section>
        <table>
          <thead>
            <tr>
              <th>Ход</th>
              <th>Дефицит</th>
              <th>Средства</th>
              <th>Доверие</th>
            </tr>
          </thead>
          <tbody>
            {changed.map(({ state, short }, j) => (
              <tr key={j}>
                <td>{j + 1}</td>
                <td>
                  {original[j].short} → {short}
                </td>
                <td>
                  {original[j].state.cash} → {state.cash}
                </td>
                <td>
                  {original[j].state.trust} → {state.trust}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p>
        {changed.length < moves.length
          ? "На ход " +
            (changed.length + 1) +
            " уже не хватает средств. Продолжить прежнюю стратегию нельзя."
          : final && final.cash >= 2 && final.trust >= 6
            ? "Обе цели достигнуты."
            : "Не все цели достигнуты."}
      </p>
    </details>
  );
}
export function Lab({
  mode,
  i,
  seed,
  setSeed,
  finish,
  reveal,
  control,
}: {
  mode: number;
  i: number;
  seed: number;
  setSeed: (n: number) => void;
  finish: (
    ok: boolean,
    response: string,
    marks: string[],
    feedback: string,
  ) => void;
  reveal: () => void;
  control: boolean;
}) {
  const dossier = dossiers[i];
  const [timeline, writeTimeline] = useState("");
  const [forecast, setForecast] = useState("");
  const [x, setX] = useState(0),
    [y, setY] = useState(0),
    [z, setZ] = useState(0),
    [inputs, setInputs] = useState<number[][]>([]),
    [guess, setGuess] = useState(-1),
    [note, setNote] = useState(""),
    [pred, setPred] = useState(""),
    [edges, setEdges] = useState<string[]>([]),
    [filter, setFilter] = useState(""),
    [sort, setSort] = useState(0),
    [metric, setMetric] = useState(-1),
    [denominator, setDenominator] = useState(-1),
    [asc, setAsc] = useState(true),
    [stage, setStage] = useState(0),
    [path, setPath] = useState(-1),
    [hyp, setHyp] = useState(""),
    [open, setOpen] = useState<number[]>([]),
    [review, setReview] = useState(false),
    [marks, setMarks] = useState<string[]>([]),
    [moves, setMoves] = useState<number[]>([]),
    [reasons, setReasons] = useState<string[]>([]);
  const black = box(i, seed),
    lab = labs[i],
    graph = graphs[i],
    data = dataSets[i],
    c = cases[i],
    city = cities[i];
  const nodes = graph[1].split(";"),
    key = graph[3].split(" "),
    docs = c[3].split(";"),
    rows = data[2].split("|").map((r) => r.split(";")),
    cols = data[1].split(";");
  const column = metric < 0 ? cols.length - 1 : metric;
  const numeric = cols
    .map((_, j) => j)
    .filter((j) => rows.every((row) => Number.isFinite(+row[j])));
  const chartLabel =
    cols[column] + (denominator < 0 ? "" : " / " + cols[denominator] + ", %");
  const table = rows
    .filter((r) => r.join(" ").toLowerCase().includes(filter.toLowerCase()))
    .sort(
      (a, b) =>
        (Number.isFinite(+a[sort])
          ? +a[sort] - +b[sort]
          : a[sort].localeCompare(b[sort], "ru", { numeric: true })) *
        (asc ? 1 : -1),
    );
  const before = initial(city),
    states = [before],
    events: string[] = [];
  moves.forEach((a, j) => {
    const t = turn(city, states[j], a, seed);
    states.push(t.state);
    events.push(
      j +
        1 +
        ". " +
        [city[1], city[2], "экономия"][a] +
        " · " +
        (t.shock ? city[7] + " +2" : "без шока") +
        " · спрос " +
        t.demand +
        " · дефицит " +
        t.short +
        " · средства " +
        t.state.cash +
        " · доверие " +
        t.state.trust +
        " — " +
        reasons[j],
    );
  });
  const state = states.at(-1)!,
    budget = path === 1 ? 4 : 3,
    remaining = black.remaining(inputs);
  const options = [
    black.rules,
    [],
    [],
    data[4].split(";"),
    c[2].split(";"),
    [],
  ][mode];
  const offset = (i * 7 + 2) % Math.max(1, options.length);
  const answer = [black.target, -1, -1, 0, c[6], -1][mode];
  // Контрольная точка не расходует бюджет. Для автомата сохраняем всю историю входов.
  const domain =
    mode === 0
      ? black.domain
      : Array.from({ length: 50 }, (_, j) => [
          (j + 3) % 5,
          (Math.floor(j / 5) + 2) % 5,
          Math.floor(j / 25),
        ]);
  const unseen = domain.filter(
    (pair) => !inputs.some((row) => pair.every((v, j) => row[j] === v)),
  );
  const challenge = unseen[0];
  const challengeLabel =
    mode === 0
      ? "Следующий ввод: " + (i === 4 ? challenge.join(", ") : challenge[0])
      : lab[1] +
        " = " +
        challenge[0] +
        ", " +
        lab[2] +
        " = " +
        challenge[1] +
        ", серия " +
        (challenge[2] ? "Б" : "А");
  const reserved =
    mode === 0 &&
    unseen.length === 1 &&
    x === challenge[0] &&
    y === challenge[1];
  const design = inspectDesign(i, mode === 1 ? inputs : []);
  const predicted =
    mode === 0
      ? black.sequence([...inputs, challenge], black.target).at(-1)
      : lab[4](challenge[0], challenge[1], challenge[2] ?? 0);
  const hit = forecast.trim() !== "" && Number(forecast) === predicted;
  const passed = [
    guess === answer && remaining.length === 1 && hit,
    hit && design.proof.length > 0,
    key.length === edges.length && key.every((k) => edges.includes(k)),
    guess === answer,
    guess === answer,
    state.trust >= 6 && state.cash >= 2,
  ][mode];
  const criteria = [
    [
      "Предсказан выход для нового входа",
      "Объяснено исключение ближайшей альтернативы",
    ],
    [
      "Есть контрольная пара с изменением одного фактора",
      "Проверено предсказание на новом режиме",
      "Повторён опыт и названа граница вывода",
    ],
    [
      "Прослежен косвенный путь или объяснено его отсутствие",
      "Различены наблюдаемая связь и заданное влияние",
    ],
    ["Показан расчёт на конкретных строках", "Названо ограничение обобщения"],
    [
      "Восстановлена последовательность событий",
      "Сопоставлены два источника и разобрано противоречие",
      "Названа проверка конкурирующей версии и цена решения",
    ],
    [
      "Объяснён эффект отложенного вложения",
      "Сравнены две стратегии при тех же событиях",
    ],
  ][mode];
  let alt = initial(city);
  for (let j = 0; j < 6; j++) {
    const a = alt.cash >= 4 && alt.capacity < 7 ? 0 : alt.cash >= 2 ? 1 : 2;
    alt = turn(city, alt, a, seed).state;
  }
  const explanation = [
    "Модель: " +
      black.rules[black.target] +
      ". Осталось совместимых моделей: " +
      remaining.length +
      ". Повторите выходы по порядку. Нулевое сокращение не исключает подготовку состояния для следующего хода.",
    lab[5],
    graph[4] + " Связи: " + key.map((e) => graphLabel(e, nodes)).join("; "),
    data[5],
    c[5] +
      " " +
      dossier.key +
      " Альтернативная проверка: " +
      c[4].split(";")[1 - path],
    "Итог: доверие " +
      state.trust +
      ", средства " +
      state.cash +
      ". При тех же событиях стратегия «вкладывать до мощности 7 при наличии 4, иначе оперативная мера при наличии 2» дала бы доверие " +
      alt.trust +
      ", средства " +
      alt.cash +
      ". Сравните цену раннего дефицита с долгосрочной выгодой мощности.",
  ][mode];
  const diagnostics = !review
    ? []
    : mode === 0
      ? black.review(inputs)
      : mode === 1
        ? design.proof.length
          ? ["Сравнения в вашей серии:", ...design.proof]
          : ["План не проверяет вопрос. Для зачёта: " + designs[i]]
        : mode === 2
          ? graphFeedback(nodes, key, edges)
          : [];
  const traps = [
    "Угадать правило, не отличив его от других",
    "Менять сразу два фактора и не повторять контроль",
    "Добавлять прямую стрелку для каждого косвенного эффекта",
    "Менять знаменатель после фильтрации",
    "Принять отсутствие записи за доказательство отсутствия события",
    "Считать отсроченный эффект мгновенным",
  ];
  const ready = [
    inputs.length > 0 && !!forecast.trim(),
    !!forecast.trim() && inputs.length >= 4 && design.repeated && design.paired,
    edges.length > 0,
    true,
    stage === 2 && !!timeline.trim() && open.length >= 2,
    moves.length === 6,
  ][mode];
  const evidence = [
    "",
    [
      "Гипотеза: " + pred,
      lab[1] + " / " + lab[2] + " / Серия → Отклик",
      ...inputs.map(
        ([a, b, series, out], j) =>
          "№" +
          (j + 1) +
          ": " +
          a +
          " / " +
          b +
          " / " +
          (series ? "Б" : "А") +
          " → " +
          out,
      ),
    ].join("\n"),
    edges.map((e) => graphLabel(e, nodes)).join("; "),
    "График: " + chartLabel + (filter ? " · фильтр: " + filter : ""),
    "Хронология и возражения: " +
      timeline +
      " · Сначала: " +
      hyp +
      " · " +
      open.map((j) => docs[j]).join("; ") +
      " · " +
      c[4].split(";")[path],
    events.join("\n"),
  ][mode];
  return (
    <>
      <fieldset disabled={review}>
        {(mode === 0 || mode === 5) && (
          <label>
            Код опыта (seed){" "}
            <input
              type="number"
              min={0}
              disabled={control || inputs.length > 0 || moves.length > 0}
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) >>> 0)}
            />
          </label>
        )}
        {mode === 0 && (
          <>
            <p>
              Определите единственное правило, затем обоснуйте выбор и
              предскажите следующий результат. Осталось опытов:{" "}
              {black.budget - inputs.length}.{" "}
              {i >= 6 &&
                "Начальное состояние 0. Новый ввод меняет память. Выход счётчика или бита — после изменения."}
            </p>
            <div className="actions">
              <Input name="x" value={x} change={setX} max={i === 4 ? 1 : 9} />
              {i === 4 && <Input name="y" value={y} change={setY} max={1} />}
              <button
                className="soft"
                disabled={reserved || inputs.length >= black.budget}
                onClick={() => {
                  setForecast("");
                  setInputs([...inputs, [x, y]]);
                }}
              >
                Испытать
              </button>
            </div>
            {reserved && (
              <small>Последний новый вход оставлен для прогноза.</small>
            )}
            {inputs.map((r, j) => {
              const a = black.remaining(inputs.slice(0, j)).length,
                b = black.remaining(inputs.slice(0, j + 1)).length;
              return (
                <p key={j}>
                  {i === 4 ? r.join(", ") : r[0]} →{" "}
                  {black.sequence(inputs, black.target)[j]} · моделей {a} → {b}{" "}
                  · выигрыш {Math.log2(a / b).toFixed(2)} бит
                </p>
              );
            })}
          </>
        )}
        {mode === 1 && (
          <>
            <p>
              {lab[3]} Показания условные. Сначала запишите проверяемую
              гипотезу. Проведите минимум четыре опыта, включая точный повтор и
              пару, отличающуюся только одним фактором.
            </p>
            <input
              disabled={!!inputs.length}
              value={pred}
              onChange={(e) => setPred(e.target.value)}
              placeholder="Если изменить… при фиксированном…"
            />
            <section>
              <b>План проверки</b>
              <p>{designs[i]}</p>
              <small>
                {design.repeated ? "✓" : "○"} Повтор ·{" "}
                {design.paired ? "✓" : "○"} Контрольная пара ·{" "}
                {design.proof.length ? "✓" : "○"} Проверка вопроса
              </small>
              <p>
                Для зачёта нужны все три пункта и верный прогноз. Всего 14
                измерений.
              </p>
            </section>
            <div className="actions">
              <Input name={lab[1]} value={x} change={setX} />
              <Input name={lab[2]} value={y} change={setY} />
              <select value={z} onChange={(e) => setZ(+e.target.value)}>
                <option value={0}>Серия А</option>
                <option value={1}>Серия Б</option>
              </select>
              <button
                className="soft"
                disabled={!pred.trim() || inputs.length >= 14}
                onClick={() => {
                  setForecast("");
                  setInputs([...inputs, [x, y, z, lab[4](x, y, z)]]);
                }}
              >
                Измерить · {14 - inputs.length}
              </button>
            </div>
            <table>
              <thead>
                <tr>
                  {[lab[1], lab[2], "Серия", "Отклик"].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {inputs.map((r, j) => (
                  <tr key={j}>
                    {r.map((v, k) => (
                      <td key={k}>{k === 2 ? (v ? "Б" : "А") : v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        {mode === 2 && (
          <>
            <p>{graph[2]}</p>
            <small>
              Соедините только прямые причины и следствия. + усиливает, −
              уменьшает. Нажмите на связь под схемой, чтобы удалить.
            </small>
            <Diagram nodes={nodes} edges={edges} />
            <div className="actions">
              <select
                aria-label="Причина"
                value={x}
                onChange={(e) => setX(+e.target.value)}
              >
                {nodes.map((n, j) => (
                  <option key={n} value={j}>
                    {n}
                  </option>
                ))}
              </select>
              <select value={z} onChange={(e) => setZ(+e.target.value)}>
                <option value={0}>+ →</option>
                <option value={1}>− →</option>
              </select>
              <select
                aria-label="Следствие"
                value={y}
                onChange={(e) => setY(+e.target.value)}
              >
                {nodes.map((n, j) => (
                  <option key={n} value={j}>
                    {n}
                  </option>
                ))}
              </select>
              <button
                disabled={x === y}
                className="soft"
                onClick={() =>
                  setEdges([
                    ...edges.filter((e) => e[0] + e[2] !== "" + x + y),
                    x + (z ? "-" : "+") + y,
                  ])
                }
              >
                Связать
              </button>
            </div>
            {edges.map((e) => (
              <button
                key={e}
                onClick={() => setEdges(edges.filter((k) => k !== e))}
              >
                {graphLabel(e, nodes)} ×
              </button>
            ))}
          </>
        )}
        {mode === 3 && (
          <>
            <p>{data[3]}</p>
            <input
              placeholder="Фильтр по всем столбцам"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            <small>
              Сортировка по заголовку · {table.length} из {rows.length}
            </small>
            <section>
              <table>
                <thead>
                  <tr>
                    {cols.map((col, j) => (
                      <th key={col}>
                        <button
                          onClick={() => {
                            setSort(j);
                            setAsc(j !== sort || !asc);
                          }}
                        >
                          {col} {j === sort ? (asc ? "↑" : "↓") : ""}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.map((r, j) => (
                    <tr key={j}>
                      {r.map((v, k) => (
                        <td key={k}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <div className="actions">
              <label>
                Показатель{" "}
                <select
                  value={column}
                  onChange={(e) => {
                    setMetric(+e.target.value);
                    if (+e.target.value === denominator) setDenominator(-1);
                  }}
                >
                  {numeric.map((j) => (
                    <option key={j} value={j}>
                      {cols[j]}
                    </option>
                  ))}
                </select>
              </label>
              {numeric.length > 1 && (
                <label>
                  Знаменатель{" "}
                  <select
                    value={denominator}
                    onChange={(e) => setDenominator(+e.target.value)}
                  >
                    <option value={-1}>Без деления</option>
                    {numeric.map(
                      (j) =>
                        j !== column && (
                          <option key={j} value={j}>
                            {cols[j]}
                          </option>
                        ),
                    )}
                  </select>
                </label>
              )}
            </div>
            <small>{chartLabel} · по видимым строкам</small>
            <ResponsiveContainer height={180} width="100%">
              <BarChart
                data={table.map((r) => ({
                  label: r
                    .filter((_, j) => j !== column && j !== denominator)
                    .join(" "),
                  value:
                    denominator < 0
                      ? +r[column]
                      : +r[denominator]
                        ? Number(
                            ((100 * +r[column]) / +r[denominator]).toFixed(2),
                          )
                        : null,
                }))}
              >
                <YAxis width={40} />
                <XAxis dataKey="label" />
                <Tooltip />
                <Bar name={chartLabel} dataKey="value" fill="#8063ed" />
              </BarChart>
            </ResponsiveContainer>
          </>
        )}
        {mode === 4 && (
          <>
            <small>Досье · 15–40 мин · этап {stage + 1}/3</small>
            <section>{c[1]}</section>
            <details open>
              <summary>Временная линия</summary>
              {dossier.timeline}
            </details>
            <details>
              <summary>Документ из дела</summary>
              {dossier.document}
            </details>
            <details>
              <summary>Противоречивые показания</summary>
              {dossier.conflict}
            </details>
            <p>Версии: {options.join(" · ")}</p>
            <p>
              Запросы: {open.length}/{stage === 0 ? 2 : budget}. Нужно не менее
              двух источников. Восстановите хронологию, оцените интересы
              свидетелей и противоречия.
            </p>
            {docs.map((d, j) => (
              <button
                className="option"
                key={d}
                disabled={
                  open.includes(j) || open.length >= (stage === 0 ? 2 : budget)
                }
                onClick={() => setOpen([...open, j])}
              >
                {open.includes(j) || review ? d : d.split(":")[0]}
              </button>
            ))}
            {stage === 0 ? (
              <>
                <textarea
                  value={hyp}
                  onChange={(e) => setHyp(e.target.value)}
                  placeholder="Предварительная версия, конкурирующее объяснение и проверка"
                />
                <button
                  className="soft"
                  disabled={!hyp.trim() || !open.length}
                  onClick={() => setStage(1)}
                >
                  Зафиксировать версию
                </button>
              </>
            ) : (
              <section>{hyp}</section>
            )}
            {stage === 1 && (
              <>
                <p>Выберите путь проверки. Вторая возможность закроется.</p>
                {[
                  "Экспертиза · останется 3 запроса суммарно",
                  "Оперативная проверка · 4 запроса, меньше определённости",
                ].map((v, j) => (
                  <button
                    className="option"
                    key={v}
                    onClick={() => {
                      setPath(j);
                      setStage(2);
                    }}
                  >
                    {v}
                  </button>
                ))}
              </>
            )}
            {stage === 2 && (
              <section>
                {c[4].split(";")[path]}
                <p>
                  Составьте итоговый доклад. Что изменилось после проверки?
                  Какое решение обратимо? Когда его пересмотреть?
                </p>
                <b>{dossier.question}</b>
                <textarea
                  value={timeline}
                  onChange={(e) => writeTimeline(e.target.value)}
                  placeholder="Хронология, проверка документов и ответ на дополнительный вопрос"
                />
              </section>
            )}
          </>
        )}
        {mode === 5 && (
          <>
            <p>
              Шесть раундов. Сохраните доверие ≥ 6 и средства ≥ 2. Это учебная
              модель, не прогноз.
            </p>
            <details open>
              <summary>Правила и обратные связи</summary>Базовый спрос ={" "}
              {4 + city[6]} (+1 с четвёртого раунда). С вероятностью 32%:{" "}
              {city[7]} (+2). Непокрытый спрос снижает доверие на величину
              нехватки, иначе +1 (до 12). Доход после хода +2 при доверии ≥ 6,
              иначе +1. Экономия отнимает 1 доверия.<p>{policies[i]}</p>
            </details>
            <section>
              Ход {state.round}/6 · средства {state.cash} · доверие{" "}
              {state.trust} · {city[3]} {state.capacity} (
              {state.pending >= 0 ? "+" : ""}
              {state.pending} к следующему ходу) ·{" "}
              {i === 0 ? "запас воды" : "перенос спроса"} {state.buffer}
            </section>
            {events.map((e) => (
              <p key={e}>{e}</p>
            ))}
            {moves.length < 6 && (
              <>
                <input
                  value={pred}
                  onChange={(e) => setPred(e.target.value)}
                  placeholder="От чего отказываетесь ради этого хода?"
                />
                {[
                  city[1] + " · −4, мощность +2 со следующего хода",
                  city[2] + " · −2, разовое покрытие +3",
                  "Экономия · бесплатно, доверие −1",
                ].map((v, j) => (
                  <button
                    className="option"
                    key={v}
                    disabled={state.cash < [4, 2, 0][j] || !pred.trim()}
                    onClick={() => {
                      setReasons([...reasons, pred]);
                      setPred("");
                      setMoves([...moves, j]);
                    }}
                  >
                    {v}
                  </button>
                ))}
              </>
            )}
          </>
        )}
        {(mode !== 4 || stage === 2) &&
          options.map((_, j) => {
            const v = (j + offset) % options.length;
            return (
              <button
                className={"option " + (guess === v ? "active" : "")}
                key={j}
                onClick={() => setGuess(v)}
              >
                {options[v]}
              </button>
            );
          })}
        {mode <= 1 && (
          <section>
            <b>Прогноз без дополнительного запроса</b>
            <p>{challengeLabel}</p>
            <input
              type="number"
              value={forecast}
              onChange={(e) => setForecast(e.target.value)}
              placeholder="Ожидаемый выход"
            />
            <small>После нового опыта контрольная точка пересчитывается.</small>
          </section>
        )}
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Вывод, обоснование, ограничения и альтернативы"
        />
        {!review && (
          <button
            className="primary"
            disabled={
              (!ready &&
                !(mode === 1 && inputs.length === 14 && !!forecast.trim())) ||
              !note.trim() ||
              (!!options.length && guess < 0)
            }
            onClick={() => {
              setReview(true);
              reveal();
            }}
          >
            Показать разбор
          </button>
        )}
      </fieldset>
      {review && (
        <section>
          <h3>
            {mode === 1
              ? "Сверьте гипотезу"
              : passed
                ? "Модель согласуется"
                : "Нужно пересмотреть"}
          </h3>
          {options.length > 0 && <b>{options[answer]}</b>}
          {mode <= 1 && (
            <p>
              Прогноз: {forecast}. Наблюдение: {predicted}.{" "}
              {hit ? "Совпало." : "Пересмотрите правило."}
            </p>
          )}
          {mode === 0 && remaining.length > 1 && (
            <p>
              Ещё не исключены:{" "}
              {remaining.map((j) => black.rules[j]).join("; ")}. Для зачёта
              нужно отделить модель от всех альтернатив.
            </p>
          )}
          <p>{explanation}</p>
          {mode === 0 && (
            <small>
              Ожидаемый выигрыш до наблюдения при равных весах моделей. Это
              оценка одного шага, а не всей стратегии.
            </small>
          )}
          {diagnostics.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {mode === 5 && <Replay city={city} moves={moves} seed={seed} />}
          <p>Ловушка: {traps[mode]}</p>
          {criteria.map((k) => (
            <label className="check" key={k}>
              <input
                type="checkbox"
                onChange={() =>
                  setMarks(
                    marks.includes(k)
                      ? marks.filter((v) => v !== k)
                      : [...marks, k],
                  )
                }
              />
              {k}
            </label>
          ))}
          <button
            className="primary"
            onClick={() =>
              finish(
                ready && passed && marks.length === criteria.length,
                [
                  evidence,
                  options[guess],
                  mode <= 1
                    ? challengeLabel +
                      ". Прогноз " +
                      forecast +
                      ", факт " +
                      predicted
                    : "",
                  note,
                ]
                  .filter(Boolean)
                  .join("\n"),
                marks,
                [
                  options[answer],
                  explanation,
                  ...diagnostics,
                  "Ловушка: " + traps[mode],
                ]
                  .filter(Boolean)
                  .join("\n"),
              )
            }
          >
            Сохранить результат
          </button>
        </section>
      )}
    </>
  );
}

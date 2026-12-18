import { hooks, contrasts, challenges } from "./content/coaching";
import { useRef, useState } from "react";
import type { Entry, Settings } from "./learning";
import { Recorder } from "./Audio";
import { qualities, twists, type Speech } from "./speech";

const prep = [
  ["Позиция", "Что вы думаете? Ответьте одной фразой.", "Я считаю, что…"],
  [
    "Причина",
    "Почему вы так думаете? Выберите одно основание.",
    "Главная причина в том, что…",
  ],
  [
    "Пример",
    "Вспомните конкретный случай, где это проявилось.",
    "Например, однажды…",
  ],
  ["Вывод", "Вернитесь к вопросу. Что следует из примера?", "Поэтому я бы…"],
];

function PrepGuide({ level }: { level: number }) {
  const [open, setOpen] = useState(level < 5);
  const [step, setStep] = useState(0);
  return (
    <div className="prep-guide">
      <div className="between">
        <b>План ответа · PREP</b>
        <button
          className="purple"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? "Убрать опоры" : "Показать опоры"}
        </button>
      </div>
      {open && (
        <>
          <div className="prep-stages">
            {prep.map(([name], i) => (
              <button
                key={name}
                aria-pressed={i === step}
                onClick={() => setStep(i)}
              >
                {i + 1}. {name}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            {prep[step][1]}
            <br />
            <b>«{prep[step][2]}»</b>
          </div>
        </>
      )}
    </div>
  );
}
export function SpeechLab({
  s,
  control,
  entry,
  settings,
  others,
  finish,
  reveal,
  confidence,
}: {
  s: Speech;
  control: boolean;
  entry: Entry;
  settings: Settings;
  others: Speech[];
  finish: (
    ok: boolean,
    marks: string[],
    detail: string,
    latencies: number[],
    feedback: string,
  ) => void;
  reveal: () => void;
  confidence: React.ReactNode;
}) {
  const [redraw, renew] = useState(0);
  const [draw, shuffle] = useState(false);
  const [step, setStep] = useState(0),
    [choice, setChoice] = useState(-1),
    [hidden, setHidden] = useState(false),
    [started, setStarted] = useState(false),
    [live, setLive] = useState(false),
    [review, setReview] = useState(false),
    [checks, setChecks] = useState<string[]>([]),
    [twist, setTwist] = useState(""),
    [timings, setTimings] = useState<number[]>([]),
    [ending, setEnding] = useState(-1);
  const [variant, setVariant] = useState(
      s.mode === 2
        ? s.index % 6
        : s.mode === 5
          ? 0
          : s.index % (s.variants?.length || 1),
    ),
    [count, setCount] = useState(settings.questions);
  const [random] = useState(() => Math.floor(Math.random() * 10000));
  const [questions] = useState(() => {
    const shuffled = [...s.steps];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  });
  const last = useRef(0),
    pausedAt = useRef(0),
    [paused, setPaused] = useState(false),
    [latency, setLatency] = useState(0);
  const rewrite = s.mode === 5 && (variant === 2 || variant === 3);
  const steps =
    s.mode === 1
      ? questions.slice(0, count)
      : s.mode === 5 && variant > 0
        ? [
            s.variants![variant],
            rewrite
              ? "Объясните, какой смысл нельзя потерять. Покажите на неудачной замене."
              : variant === 8
                ? "Дайте собственный контрпример: когда этот термин был бы неточен?"
                : s.steps[3],
          ]
        : s.steps;
  const guide =
    s.mode === 8
      ? [
          "Представь: " +
            s.criteria[1].split(" или ")[0] +
            ". Это пример того, как работает «" +
            s.title +
            "».",
          "Из повседневной жизни: " +
            s.criteria[1].split(" или ")[0] +
            ". Почему это происходит?",
          "Сначала определение, затем проверка на новом примере.",
          "Уточним область применимости: " + s.trap.split(": ").at(-1),
          "Какой пример опроверг бы наше объяснение? Проверим на наблюдаемом случае.",
        ][variant] +
        " " +
        s.guide
      : s.guide;
  const ready = !s.passage || hidden;
  const timeLimit = Math.max(2, 8 - Math.floor(entry.level / 2));
  const peers = others.filter((o) => o.mode === s.mode);
  const side = peers[(s.index + 1 + ((random + redraw) % 24)) % 25];
  const randomScene = s.mode === 9 && draw;
  const character = peers[(random + 3) % 25]?.steps[0].split(".")[0];
  const incident = peers[(random + 7) % 25]?.steps[0]
    .split(".")
    .slice(1)
    .join(".")
    .trim();
  const sceneTitle = randomScene ? character + " · " + incident : s.title;
  const task =
    randomScene && step === 0
      ? sceneTitle
      : s.mode === 3 && step === 2
        ? ending === 0
          ? "«Хорошо, какой первый шаг вы предлагаете?» Договоритесь о конкретном действии и праве отказаться."
          : "«Мне нужно это обдумать». Подведите итог, не настаивая на немедленном решении."
        : s.mode === 9 && step === 1 && redraw
          ? side.steps[1]
          : s.mode === 6 && step === 1 && redraw
            ? s.steps[1].split(" — ")[0] + " — " + side.steps[1].split(" — ")[1]
            : s.mode === 2
              ? s.variants![variant]
              : s.mode === 3 && step === 1
                ? s.branches![choice]
                : steps[step];
  const required = rewrite
    ? [
        variant === 2
          ? "Расплывчатая фраза заменена конкретной"
          : "Произнесены пять разных формулировок",
        "Сохранены условия и факты",
        "Объяснено, где замена меняет смысл",
      ]
    : s.criteria;
  const criteria = [...required, ...qualities];
  const feedback = [
    s.mode === 9 && redraw
      ? sceneTitle +
        " → " +
        side.steps[1] +
        " → последствия решения. Верните в последней сцене конкретную деталь начала."
      : rewrite
        ? "Вариант для сравнения: " +
          s.rewriteExample +
          " Проверьте, совпадают ли участники, действие и границы утверждения."
        : guide,
    s.mode === 3 &&
      (ending === 0
        ? "Спросите: «Какой из вариантов вам удобнее и когда вернёмся к этому?» Не назначайте срок за другого."
        : "Завершите мягко: «Давайте оставим вопрос открытым. Как вам удобнее связаться позже?» Пауза здесь полезнее нового довода."),
    [0, 7].includes(s.mode) && contrasts[s.index],
    s.mode === 3 && "Ещё один вопрос: «" + hooks[s.index] + "»",
    "Ловушка: " +
      (rewrite ? "Добавить неподтверждённую деталь ради точности." : s.trap),
  ]
    .filter(Boolean)
    .join("\n");
  const challenge =
    entry.level < 5
      ? ""
      : "Дополнительно: " + challenges[s.mode][entry.level >= 8 ? 1 : 0];
  function advance(branch = -1) {
    if (branch >= 0) {
      if (step === 0) setChoice(branch);
      else setEnding(branch);
    }
    if (step < steps.length - 1) {
      setStep(step + 1);
      setLatency(0);
      last.current = performance.now();
    } else {
      setReview(true);
      reveal();
    }
  }
  return (
    <>
      <h3>{sceneTitle}</h3>
      <p>
        {rewrite
          ? "Переформулируйте мысль вслух, не добавляя новых фактов."
          : s.goal}{" "}
        {challenge}
      </p>
      {s.mode === 0 && !control && !review && <PrepGuide level={entry.level} />}
      {s.mode === 9 && !started && !draw && (
        <button
          className="soft"
          onClick={() => {
            shuffle(true);
            renew(1);
          }}
        >
          Случайный сюжет
        </button>
      )}
      {!started && !live && s.variants && (
        <select
          aria-label="Вариант"
          value={variant}
          onChange={(e) => setVariant(+e.target.value)}
        >
          {s.variants.map((v, i) => (
            <option key={i} value={i}>
              {s.mode === 5
                ? [
                    "По определению",
                    "Синоним",
                    "Конкретизация",
                    "Пять способов",
                    "Без термина",
                    "Монолог",
                    "Сочетания",
                    "Из контекста",
                    "Перенос",
                  ][i]
                : v}
            </option>
          ))}
        </select>
      )}
      {s.mode === 1 && !started && (
        <label>
          Вопросов{" "}
          <select value={count} onChange={(e) => setCount(+e.target.value)}>
            {Array.from({ length: 11 }, (_, i) => (
              <option key={i}>{10 + i}</option>
            ))}
          </select>
        </label>
      )}
      {!ready ? (
        <section>
          {s.passage}
          <button className="primary mt-4" onClick={() => setHidden(true)}>
            Скрыть текст
          </button>
        </section>
      ) : (
        <>
          {!review && (s.mode !== 0 || twist) && (
            <section>
              <small>
                Этап {step + 1} из {steps.length}{" "}
                {s.mode === 8 || s.mode === 10
                  ? " · " + s.variants![variant]
                  : ""}
              </small>
              {(s.mode === 9 || s.mode === 6) && step === 1 && (
                <button onClick={() => renew(redraw + 1)}>
                  Случайный поворот
                </button>
              )}
              {s.mode !== 0 && s.mode !== 8 && (
                <h4>
                  {s.mode === 1 && !live && timings[step] === undefined
                    ? "Вопрос откроется при старте ответа"
                    : task}
                </h4>
              )}
              {s.mode === 2 && variant === 5 && (
                <p>Воспроизведите факты после паузы 30 секунд.</p>
              )}
              {s.mode === 0 && twist && <p className="purple">{twist}</p>}
              {s.mode === 1 && live && settings.timers && (
                <p>
                  Ориентир старта: {timeLimit} с{" "}
                  {latency > timeLimit && timings[step] === undefined
                    ? "· ориентир пройден, закончите мысль"
                    : ""}{" "}
                  ·{" "}
                  {timings[step] !== undefined
                    ? "начало через " + timings[step] + " с"
                    : latency.toFixed(1) + " с"}
                </p>
              )}
            </section>
          )}
          {!review &&
            started &&
            !live &&
            step === steps.length - 1 &&
            confidence}
          {!review && started && (
            <div className="actions my-3">
              {s.mode === 1 && paused ? (
                <small>Продолжите ответ, чтобы вернуться к блицу.</small>
              ) : s.mode === 1 && timings[step] === undefined && !live ? (
                <small>Начните новый ответ, чтобы продолжить серию.</small>
              ) : s.mode === 1 && timings[step] === undefined ? (
                <button
                  className="primary"
                  onClick={() =>
                    setTimings([
                      ...timings,
                      Math.round((performance.now() - last.current) / 100) / 10,
                    ])
                  }
                >
                  Начал мысль
                </button>
              ) : s.mode === 3 && step === 1 ? (
                <>
                  {[
                    "Предложить следующий шаг",
                    "Оставить время для решения",
                  ].map((x, i) => (
                    <button
                      className="option"
                      key={x}
                      onClick={() => advance(i)}
                    >
                      {x}
                    </button>
                  ))}
                </>
              ) : s.mode === 3 && step === 0 ? (
                <>
                  {["Уточнить ситуацию", "Поделиться взглядом"].map((x, i) => (
                    <button
                      className="option"
                      key={x}
                      onClick={() => advance(i)}
                    >
                      {x}
                    </button>
                  ))}
                </>
              ) : step < steps.length - 1 ? (
                <button className="primary" onClick={() => advance()}>
                  Следующий этап
                </button>
              ) : live ? (
                <small>Завершите ответ, чтобы открыть разбор.</small>
              ) : (
                <button className="primary" onClick={() => advance()}>
                  Перейти к самооценке
                </button>
              )}
              {s.mode === 0 && !settings.timers && !twist && (
                <button
                  onClick={() => setTwist(twists[random % twists.length])}
                >
                  Новый поворот
                </button>
              )}
            </div>
          )}
          {!review && (
            <Recorder
              entry={entry}
              settings={settings}
              forceDelay={s.mode === 2 && variant === 5 ? 30 : 0}
              onStart={() => {
                setStarted(true);
                setLive(true);
                setPaused(false);
                last.current = performance.now();
                setLatency(0);
              }}
              onPause={(value) => {
                setPaused(value);
                if (value) pausedAt.current = performance.now();
                else last.current += performance.now() - pausedAt.current;
              }}
              onEnd={() => {
                setLive(false);
                setPaused(false);
              }}
              onTick={(v, d) => {
                if (s.mode === 1)
                  setLatency((performance.now() - last.current) / 1000);
                if (
                  s.mode === 0 &&
                  settings.timers &&
                  v >= d * (0.3 + (random % 30) / 100)
                )
                  setTwist(twists[random % twists.length]);
              }}
            />
          )}
          {review && (
            <>
              <section>
                <b>Сравните со своим ответом</b>
                <p className="whitespace-pre-line">{feedback}</p>
                {timings.length > 0 && (
                  <p>
                    Самоотметки начала, с: {timings.join(" · ")}. Оценивайте
                    содержание, не скорость.
                  </p>
                )}
              </section>
              <h3>Критерии упражнения</h3>
              <p>
                Отметьте выполненные пункты. Для зачёта нужны первые три,
                остальные служат для наблюдения за собой.
              </p>
              {criteria.map((x, i) => (
                <div key={x}>
                  {i === 3 && <h4>Что удалось в речи</h4>}
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={checks.includes(x)}
                      onChange={() =>
                        setChecks(
                          checks.includes(x)
                            ? checks.filter((v) => v !== x)
                            : [...checks, x],
                        )
                      }
                    />
                    {x}
                  </label>
                </div>
              ))}
              <button
                className="primary"
                onClick={() =>
                  finish(
                    required.every((x) => checks.includes(x)),
                    checks,
                    [
                      s.variants?.[variant],
                      draw ? sceneTitle : "",
                      redraw ? side.steps[1] : "",
                      choice >= 0 ? s.branches?.[choice] : "",
                      twist,
                      s.mode === 1
                        ? steps
                            .map(
                              (question, j) =>
                                question + " — " + timings[j] + " с",
                            )
                            .join("\n")
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · "),
                    timings,
                    feedback,
                  )
                }
              >
                Сохранить самооценку
              </button>
            </>
          )}
        </>
      )}
    </>
  );
}

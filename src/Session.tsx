import { useState, useEffect, useRef } from "react";
import { Exercise } from "./Classic";
import { SpeechLab } from "./SpeechLab";
import { Lesson, lessonFor } from "./Lesson";
import { BlackBox, tutorialSeed, type BoxReview } from "./BlackBox";
import { box } from "./engines";
import { Lab } from "./Lab";
import { points, type Log } from "./game";
import { type Item, speeches } from "./catalog";
import {
  type Attempt,
  type Settings,
  interval,
  errors,
  hintLimit,
  clock,
} from "./learning";
const help = [
  [
    "Подберите вход, для которого правила дают разные выходы.",
    "Сравните прогнозы оставшихся правил на границе и после смены состояния.",
  ],
  [
    "Запишите, что опровергнет вашу версию.",
    "Сохраните одинаковыми все параметры кроме одного, затем повторите в другой серии.",
  ],
  [
    "Сначала найдите факторы без входящих стрелок.",
    "Для каждой стрелки спросите, есть ли в описании промежуточный фактор.",
  ],
  [
    "Сравните итог и отдельные строки.",
    "Проверьте, кого или что вы считаете в знаменателе.",
  ],
  [
    "Разделите первичные документы и воспоминания.",
    "Сопоставьте временные отметки и найдите факт, который различит версии.",
  ],
  [
    "Рассчитайте дефицит следующего раунда без шока.",
    "Падение доверия ниже шести замедляет восстановление бюджета.",
  ],
];
export function Session({
  item,
  logs,
  settings,
  control,
  onControl,
  save,
  transfer,
  next,
}: {
  item: Item;
  logs: Attempt[];
  settings: Settings;
  control: boolean;
  onControl?: () => void;
  save: (l: Attempt) => void;
  transfer?: () => void;
  next: () => void;
}) {
  const [phase, setPhase] = useState<"intro" | "guided" | "active">("intro");
  const [boxReview, setBoxReview] = useState<BoxReview>();
  const [spoken, setSpoken] = useState(false),
    [result, setResult] = useState<Attempt>(),
    [revealed, setRevealed] = useState(false),
    [confidence, setConfidence] = useState<number>(),
    [draft, setDraft] = useState(""),
    [hint, setHint] = useState(0),
    [seconds, setSeconds] = useState(0),
    [seed, setSeed] = useState(() => Math.floor(Math.random() * 1000000));
  const start = useRef(Date.now()),
    entry = spoken ? item : (item.base ?? item);
  const speech = spoken
    ? {
        mode: 11,
        index: 0,
        title: "Устная защита",
        steps: [item.bridge!],
        goal: "Отложите записи. Объясните решение своими словами.",
        guide:
          item.bridge +
          " Постройте ответ от вывода к основанию и ограничению. Сверьте, есть ли конкретный факт за каждым утверждением.",
        trap: "Просто повторить ответ вместо объяснения механизма.",
        criteria: [
          "Понятен основной вывод",
          "Есть связь между фактом и выводом",
          "Оговорено ограничение или альтернатива",
        ],
        language: "ru" as const,
      }
    : entry.speech;
  const black = !speech && entry.lab === 0;
  const method = lessonFor(entry, spoken);
  function begin(mode: "learn" | "practice" | "control") {
    if (mode === "control" && !control) {
      setSeed(Math.floor(Math.random() * 1000000));
      onControl?.();
    }
    if (mode === "learn") setPhase("guided");
    else {
      if (phase === "guided") {
        const example = box(entry.index!, tutorialSeed);
        let next = seed;
        let candidate = box(entry.index!, next);
        while (
          candidate.rules[candidate.target] === example.rules[example.target]
        ) {
          next = (next + 4517) >>> 0;
          candidate = box(entry.index!, next);
        }
        setSeed(next);
      }
      start.current = Date.now();
      setPhase("active");
    }
    scrollTo(0, 0);
  }
  const limit = hintLimit(logs, entry, control);
  const tips = speech
    ? [
        "Назовите одну мысль, которую слушатель должен унести с собой.",
        "Сформулируйте опорную цепочку: ситуация → причина → пример → вывод.",
      ]
    : help[entry.lab ?? 0];
  useEffect(() => {
    if (phase !== "active" || result || revealed) return;
    const id = setInterval(
      () => setSeconds(Math.round((Date.now() - start.current) / 1000)),
      1000,
    );
    return () => clearInterval(id);
  }, [phase, result, revealed, spoken]);
  function finish(
    ok: boolean,
    response: string,
    marks: string[],
    legacy?: Log,
    latencies?: number[],
    feedback?: string,
  ) {
    const prev = logs.filter((l) => l.id === entry.id).at(-1),
      hints = legacy?.hints ?? hint;
    const attempt: Attempt = {
      id: entry.id,
      time: Date.now(),
      note: [legacy?.note, draft].filter(Boolean).join("\n"),
      response,
      hints,
      ok,
      xp: points(entry.level, hints, ok),
      sources: legacy?.sources ?? [],
      checks: legacy?.checks,
      profile: entry.profile,
      level: entry.level,
      group: entry.group,
      control,
      confidence,
      seed,
      seconds: revealed
        ? seconds
        : Math.round((Date.now() - start.current) / 1000),
      marks,
      latencies,
      feedback,
      days: interval(prev, ok, hints, confidence),
      fresh: !prev,
      error: ok ? undefined : "Не классифицировано",
    };
    setResult(attempt);
    save(attempt);
  }
  function proceed() {
    if (item.bridge && !spoken) {
      setSpoken(true);
      setPhase("intro");
      setResult(undefined);
      setConfidence(undefined);
      setRevealed(false);
      setDraft("");
      setHint(0);
      setSeconds(0);
      start.current = Date.now();
      scrollTo(0, 0);
    } else next();
  }
  const confidenceField = (
    <label className="confidence">
      Насколько вы уверены в ответе?
      <select
        aria-label="Уверенность"
        value={confidence ?? ""}
        onChange={(e) =>
          setConfidence(e.target.value === "" ? undefined : +e.target.value)
        }
      >
        <option value="">Не указывать</option>
        {Array.from({ length: 11 }, (_, i) => (
          <option key={i} value={i * 10}>
            {i * 10}%
          </option>
        ))}
      </select>
    </label>
  );
  if (phase === "intro")
    return (
      <div className="session">
        <Lesson
          entry={entry}
          spoken={spoken}
          hybrid={!!item.bridge}
          locked={control}
          allowControl={
            !!onControl &&
            !spoken &&
            !logs.some((l) => l.id === entry.id || l.id === "hy-" + entry.id)
          }
          known={!black && logs.some((l) => l.group === entry.group)}
          seed={seed}
          setSeed={setSeed}
          begin={begin}
        />
      </div>
    );
  return (
    <div className="session">
      {phase === "active" && !result && !revealed && (
        <article className="meta lesson-tools">
          <div className="between">
            <small>
              {control ? "Контроль" : "Практика"} ·{" "}
              {item.bridge
                ? spoken
                  ? "2/2 · Речь"
                  : "1/2 · Анализ"
                : entry.group}{" "}
              · {entry.level}/10
            </small>
            {settings.timers && <time>{clock(seconds)}</time>}
          </div>
          <div className="tool-links">
            {!control && !black && (
              <details>
                <summary>Как выполнять</summary>
                <b>{method[0]}</b>
                <p>{method[2]}</p>
                <p>{method[3]}</p>
                {method[6]}
              </details>
            )}
            <details>
              <summary>Черновик</summary>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Заметки сохранятся вместе с попыткой"
              />
            </details>
            {(!entry.task || spoken) && hint < limit && (
              <button className="purple" onClick={() => setHint(hint + 1)}>
                Подсказка −3 XP
              </button>
            )}
          </div>
          {tips.slice(0, hint).map((x) => (
            <p key={x}>{x}</p>
          ))}
        </article>
      )}
      {black ? (
        !result && (
          <BlackBox
            key={phase}
            index={entry.index!}
            seed={seed}
            control={control}
            guided={phase === "guided"}
            confidence={confidenceField}
            practice={() => begin("practice")}
            finish={(ok, response, review) => {
              setBoxReview(review);
              finish(
                ok,
                response,
                [],
                undefined,
                undefined,
                [
                  ...review.lines,
                  "Информативность опытов:",
                  ...review.information,
                ].join("\n"),
              );
            }}
          />
        )
      ) : speech ? (
        !result && (
          <article>
            <SpeechLab
              key={entry.id}
              s={speech}
              control={control}
              entry={entry}
              settings={settings}
              confidence={confidenceField}
              others={speeches}
              finish={(ok, marks, detail, timings, feedback) =>
                finish(ok, detail, marks, undefined, timings, feedback)
              }
              reveal={() => setRevealed(true)}
            />
          </article>
        )
      ) : entry.task ? (
        <Exercise
          t={entry.task}
          confidence={confidenceField}
          save={(l) => finish(l.ok, l.response, [], l)}
          limit={limit}
          reveal={() => setRevealed(true)}
        />
      ) : (
        !result && (
          <article>
            <h2>{entry.title}</h2>
            <Lab
              mode={entry.lab!}
              i={entry.index!}
              seed={seed}
              confidence={confidenceField}
              finish={(ok, response, marks, feedback) =>
                finish(ok, response, marks, undefined, undefined, feedback)
              }
              reveal={() => setRevealed(true)}
            />
          </article>
        )
      )}
      {result && (
        <article className="mt-4">
          <h3>
            {result.ok ? "Зачтено · +" + result.xp + " XP" : "Стоит повторить"}
          </h3>
          <p>
            Следующая проверка через {result.days} дн. ·{" "}
            {result.hints ? "С подсказкой" : "Самостоятельно"}
          </p>
          {black && boxReview && (
            <div className="box-feedback">
              <h3>Разбор решения</h3>
              {boxReview.lines.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
              <details>
                <summary>Как выбрать более полезный опыт?</summary>
                <p>
                  Чем сильнее разделяются прогнозы возможных правил, тем
                  полезнее проверка. Один бит означает уменьшение числа версий
                  вдвое. Для ящика с памятью иногда нужен подготовительный ход.
                </p>
                {boxReview.information.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </details>
            </div>
          )}
          {!result.ok && (
            <label>
              Причина ошибки{" "}
              <select
                value={result.error}
                onChange={(e) => {
                  const edited = { ...result, error: e.target.value };
                  setResult(edited);
                  save(edited);
                }}
              >
                <option>Не классифицировано</option>
                {errors.map((e) => (
                  <option key={e}>{e}</option>
                ))}
              </select>
            </label>
          )}
          <button className="primary mt-4" onClick={proceed}>
            {item.bridge && !spoken ? "Перейти к устной защите" : "Дальше"}
          </button>
          {transfer && (
            <div className="actions">
              <button className="soft" onClick={transfer}>
                Проверить на новом примере
              </button>
              <small>{entry.principle}</small>
            </div>
          )}
        </article>
      )}
    </div>
  );
}

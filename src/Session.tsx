import { useState, useEffect, useRef } from "react";
import { Exercise } from "./Classic";
import { SpeechLab } from "./SpeechLab";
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
  save,
  transfer,
  next,
}: {
  item: Item;
  logs: Attempt[];
  settings: Settings;
  control: boolean;
  save: (l: Attempt) => void;
  transfer?: () => void;
  next: () => void;
}) {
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
  const limit = hintLimit(logs, entry, control);
  const tips = speech
    ? [
        "Назовите одну мысль, которую слушатель должен унести с собой.",
        "Сформулируйте опорную цепочку: ситуация → причина → пример → вывод.",
      ]
    : help[entry.lab ?? 0];
  useEffect(() => {
    if (result || revealed) return;
    const id = setInterval(
      () => setSeconds(Math.round((Date.now() - start.current) / 1000)),
      1000,
    );
    return () => clearInterval(id);
  }, [result, revealed, spoken]);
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
      seconds,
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
  return (
    <div className="session">
      <article className="meta">
        <div className="between">
          <small>
            {control ? "Контроль · " : ""}
            {item.bridge
              ? spoken
                ? "2/2 · Речь"
                : "1/2 · Анализ"
              : entry.group}{" "}
            · {entry.level}/10
          </small>
          {settings.timers && <small>{clock(seconds)}</small>}
        </div>
        {!revealed && !result && (
          <>
            <div className="actions my-2">
              <label>
                Уверенность до разбора{" "}
                <select
                  aria-label="Уверенность"
                  value={confidence ?? ""}
                  onChange={(e) =>
                    setConfidence(
                      e.target.value === "" ? undefined : +e.target.value,
                    )
                  }
                >
                  <option value="">Не указана</option>
                  {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((n) => (
                    <option key={n} value={n}>
                      {n}%
                    </option>
                  ))}
                </select>
              </label>
              {(!entry.task || spoken) && hint < limit && (
                <button className="purple" onClick={() => setHint(hint + 1)}>
                  Подсказка −3 XP
                </button>
              )}
            </div>
            {tips.slice(0, hint).map((x) => (
              <p key={x}>{x}</p>
            ))}
            <details>
              <summary>Черновик</summary>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Заметки сохранятся вместе с попыткой"
              />
            </details>
          </>
        )}
      </article>
      {speech ? (
        !result && (
          <article>
            <SpeechLab
              key={entry.id}
              s={speech}
              entry={entry}
              settings={settings}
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
              setSeed={setSeed}
              control={control}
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

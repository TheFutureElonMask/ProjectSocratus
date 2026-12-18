import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  Check,
  Lightbulb,
  Play,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import type { Item } from "./catalog";
import { classicLessons, labLessons, speechLessons } from "./content/lessons";
import { lessons } from "./boxLesson";
import { box } from "./engines";
import "./lesson.css";

export function lessonFor(entry: Item, spoken: boolean) {
  if (spoken) return speechLessons[11];
  if (entry.speech) return speechLessons[entry.speech.mode];
  if (entry.task) return classicLessons[entry.task.category];
  return labLessons[entry.lab! - 1];
}

export function Lesson({
  entry,
  spoken,
  hybrid,
  locked,
  allowControl,
  known,
  seed,
  setSeed,
  begin,
}: {
  entry: Item;
  spoken: boolean;
  hybrid: boolean;
  locked: boolean;
  allowControl: boolean;
  known: boolean;
  seed: number;
  setSeed: (s: number) => void;
  begin: (mode: "learn" | "practice" | "control") => void;
}) {
  const [mode, setMode] = useState<"learn" | "practice" | "control">(
    locked ? "control" : known ? "practice" : "learn",
  );
  const [answer, setAnswer] = useState<number>();
  const [variant, setVariant] = useState(String(seed));
  const black = !spoken && entry.lab === 0;
  const topic = black ? lessons[entry.index!] : null;
  const example = lessonFor(entry, spoken);
  const budget = black ? box(entry.index!, seed).budget : 0;
  const practice = mode === "practice",
    learn = mode === "learn",
    control = mode === "control";
  const validSeed = /^\d+$/.test(variant) && Number(variant) <= 4294967295;
  const speech = spoken || !!entry.speech;
  const action = black
    ? "Выберите вход и отправьте его в ящик. Сравните результат с правилами. Когда останется одно, укажите, какой опыт исключает альтернативу, и предскажите следующий ответ."
    : speech
      ? "Ответьте вслух с микрофоном или без записи. После ответа сравните его с примером и отметьте выполненные критерии."
      : entry.task?.kind === "number"
        ? "Введите число без единиц измерения. Можно использовать точку или запятую. Нажмите «Проверить»."
        : entry.task?.kind === "choice"
          ? "Выберите один ответ. Нажмите «Проверить», чтобы увидеть объяснение и типичную ошибку."
          : entry.task?.kind === "case"
            ? "Откройте источники в пределах бюджета, выберите версию и обоснуйте её письменно. Затем сверьтесь с критериями."
            : entry.task
              ? "Запишите решение и обоснование. Сравните с разбором, затем отметьте только выполненные критерии."
              : [
                  "",
                  "Запишите гипотезу, проведите измерения по плану и сделайте прогноз.",
                  "Выберите причину, знак и следствие. Нажмите «Связать». Добавьте все прямые связи.",
                  "Сравните данные, выберите вариант и запишите расчёт.",
                  "Сопоставьте документы, запросите улики, выберите проверку и составьте доклад.",
                  "Сделайте шесть ходов. В конце нужны доверие не ниже 6 и средства не ниже 2.",
                ][entry.lab!];
  return (
    <article className="lesson intro">
      <div className="lesson-tag">
        {hybrid
          ? spoken
            ? "2/2 · Устная защита"
            : "1/2 · Анализ"
          : entry.group}
        {black && " · " + entry.title} <span>·</span> Уровень {entry.level}/10
      </div>
      <h2>
        {black
          ? "Какое правило спрятано в ящике?"
          : spoken
            ? "Объясните решение вслух"
            : entry.title}
      </h2>
      {black ? (
        <p>
          {entry.index === 4
            ? "Отправляйте пары нулей и единиц"
            : "Отправляйте числа от 0 до 9"}{" "}
          и по ответам найдите одно из {entry.index === 4 ? "пяти" : "четырёх"}{" "}
          правил. Всего опытов: {budget}.
        </p>
      ) : (
        <p>{control ? action : example[1]}</p>
      )}
      {hybrid && !spoken && (
        <p className="coach-note">
          После решения вы объясните ход мысли вслух без записей. За анализ и
          речь будут две отдельные оценки.
        </p>
      )}
      {!locked && (
        <div className="lesson-modes" role="group" aria-label="Режим занятия">
          <button aria-pressed={learn} onClick={() => setMode("learn")}>
            <BookOpen />
            Обучение
          </button>
          <button aria-pressed={practice} onClick={() => setMode("practice")}>
            <Play />
            Практика
          </button>
          {allowControl && (
            <button aria-pressed={control} onClick={() => setMode("control")}>
              <ShieldCheck />
              Контроль
            </button>
          )}
        </div>
      )}
      {learn && topic && (
        <>
          <div className="method">
            <h3>{topic[0]}</h3>
            <p>{topic[1]}</p>
            <div className="worked">
              <b>Пример</b> {topic[2]}
            </div>
          </div>
          <p className="lesson-tip">
            <Lightbulb size={19} />
            Выбирайте числа, на которых правила дают разные ответы.
          </p>
        </>
      )}
      {learn && !topic && (
        <>
          <div className="method">
            <h3>{example[0]}</h3>
            <p>{example[2]}</p>
          </div>
          <h4>Разберём пример</h4>
          <p>{example[3]}</p>
          <div className="warmup">
            {example[4].map((text, j) => (
              <button
                key={j}
                aria-pressed={answer === j}
                onClick={() => setAnswer(j)}
              >
                {text}
                {answer === j ? <Check /> : <ChevronRight />}
              </button>
            ))}
          </div>
          {answer !== undefined && (
            <div className="coach-note" role="status">
              <b>
                {answer === example[5]
                  ? "Верно. "
                  : "Лучше так: " + example[4][example[5]] + " "}
              </b>
              {example[6]}
            </div>
          )}
          <p className="lesson-tip">
            <Lightbulb size={19} />
            {action}
          </p>
        </>
      )}
      {practice && (
        <>
          <h3>Ваша задача</h3>
          <p>{action}</p>
          {!black && !speech && !entry.task && (
            <p>Обоснуйте вывод и после разбора оцените его по критериям.</p>
          )}
        </>
      )}
      {control && (
        <>
          <h3>Самостоятельная проверка</h3>
          {black && <p>{action}</p>}
          <p>
            Без подсказок и учебных примеров. Результат попадёт в статистику
            контроля.
          </p>
        </>
      )}
      {practice && !spoken && (black || entry.lab === 5) && (
        <details className="lesson-help">
          <summary>
            <SlidersHorizontal size={16} />
            Настроить вариант
          </summary>
          <p>
            Ничего менять не нужно. Если хотите повторить конкретный вариант,
            укажите его код из истории.
          </p>
          <label>
            Код опыта
            <input
              inputMode="numeric"
              value={variant}
              onChange={(e) => {
                setVariant(e.target.value);
                if (
                  /^\d+$/.test(e.target.value) &&
                  Number(e.target.value) <= 4294967295
                )
                  setSeed(+e.target.value);
              }}
            />
          </label>
          {!validSeed && (
            <p role="alert">Введите целое число от 0 до 4294967295.</p>
          )}
        </details>
      )}
      <div className="lesson-start">
        <button
          className="primary"
          disabled={practice && !validSeed}
          onClick={() => begin(learn && !black ? "practice" : mode)}
        >
          {control
            ? "Начать контроль"
            : learn && black
              ? "Начать с учителем"
              : "Начать практику"}
          <ArrowRight size={18} />
        </button>
        <small>
          {learn
            ? black
              ? "Без таймера и баллов. Затем — самостоятельный вариант."
              : "Пример не оценивается. Время практики отсчитывается после старта."
            : practice
              ? "Объяснение метода доступно бесплатно."
              : "Уверенность можно указать перед разбором."}
        </small>
      </div>
    </article>
  );
}

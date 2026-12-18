import { useState, type ReactNode } from "react";
import { ArrowRight, Check, Box, RotateCcw } from "lucide-react";
import { box, families } from "./engines";
import {
  lessons,
  inputName,
  calculation,
  prediction,
  suggest,
  forecastInput,
  rivalOf,
  checkAnswer,
  type Inputs,
} from "./boxLesson";

const letters = "АБВГД";
export const tutorialSeed = 924517;
export type BoxReview = { lines: string[]; information: string[] };
type Props = {
  index: number;
  seed: number;
  guided: boolean;
  control: boolean;
  confidence: ReactNode;
  finish: (ok: boolean, response: string, review: BoxReview) => void;
  practice: () => void;
};

export function BlackBox({
  index,
  seed,
  guided,
  control,
  confidence,
  finish,
  practice,
}: Props) {
  const model = box(index, guided ? tutorialSeed : seed);
  const lesson = lessons[index];
  const dual = index === 4;
  const name = (pair: number[]) => inputName(model, pair);
  const first = index === 1 ? [5, 0] : suggest(model, []).input;
  const [inputs, setInputs] = useState<Inputs>([]);
  const [input, setInput] = useState(guided ? first : [0, 0]);
  const [phase, setPhase] = useState<
    "probe" | "compare" | "forecast" | "solved" | "answer" | "spent"
  >("probe");
  const [picked, setPicked] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const [forecast, setForecast] = useState("");
  const [guess, setGuess] = useState(-1);
  const [evidence, setEvidence] = useState(-1);
  const [note, setNote] = useState("");
  const output = model.sequence(inputs, model.target);
  const remaining = model.remaining(inputs);
  const point = forecastInput(model, inputs);
  const compare = phase === "compare";
  const prior = compare ? inputs.slice(0, -1) : inputs;
  const visible = guided
    ? model.remaining(prior)
    : model.rules.map((_, id) => id);
  const ids = visible
    .filter((id) => id !== 0)
    .concat(visible.includes(0) ? [0] : []);
  const result = (id: number) => prediction(model, prior, input, id);
  const distinct = new Set(visible.map(result)).size;
  const reserved =
    dual && new Set(inputs.map(name)).size === 3 && name(input) === name(point);
  const rival = guess >= 0 ? rivalOf(model, inputs, guess) : null;
  const trial = (j: number) =>
    "№" + (j + 1) + ": " + name(inputs[j]) + " → " + output[j];
  const ruleLabel = (id: number) =>
    letters[(id + model.rules.length - 1) % model.rules.length];
  function switchTo(next: typeof phase) {
    setPhase(next);
    setMessage("");
    scrollTo(0, 0);
  }
  function send() {
    if (reserved || inputs.length >= model.budget) return;
    const next = [...inputs, input];
    setInputs(next);
    setForecast("");
    setEvidence(-1);
    setPicked([]);
    if (guided) switchTo("compare");
    else if (next.length === model.budget) switchTo("answer");
    else
      setMessage(
        "Опыт №" +
          next.length +
          ": ящик вернул " +
          model.sequence(next, model.target).at(-1) +
          ".",
      );
  }
  function checkSelection() {
    const wrong = picked.find((id) => !remaining.includes(id));
    if (wrong !== undefined) {
      setMessage(
        "Правило " +
          ruleLabel(wrong) +
          " даёт " +
          result(wrong) +
          ", а ящик вернул " +
          output.at(-1) +
          ". Снимите отметку с этой строки.",
      );
      return;
    }
    if (picked.length !== remaining.length) {
      setMessage(
        "Найдите все строки, где результат равен " +
          output.at(-1) +
          ". Не отбрасывайте совпадающие версии.",
      );
      return;
    }
    if (remaining.length === 1) switchTo("forecast");
    else if (inputs.length === model.budget) switchTo("spent");
    else {
      const best = suggest(model, inputs);
      setInput(index === 1 && inputs[0][0] === 5 ? [2, 0] : best.input);
      switchTo("probe");
    }
  }
  function submit() {
    const answer = checkAnswer(
      model,
      inputs,
      guess,
      evidence,
      Number(forecast),
    );
    finish(
      answer.ok,
      [
        ...inputs.map((_, j) => trial(j)),
        "Мой выбор: " + model.rules[guess],
        "Что исключает «" +
          model.rules[rival!.rule] +
          "»: " +
          (evidence === inputs.length ? "ни один опыт" : trial(evidence)),
        "Прогноз для " + name(point) + ": " + forecast,
        note,
      ]
        .filter(Boolean)
        .join("\n"),
      { lines: answer.lines, information: model.review(inputs) },
    );
    scrollTo(0, 0);
  }
  const prompt = compare
    ? "Какие правила дали тот же ответ?"
    : phase === "forecast"
      ? "Предскажите ответ без нового опыта"
      : phase === "solved"
        ? "Вы нашли правило и проверили его"
        : phase === "spent"
          ? "Пока подходит несколько правил"
          : phase === "answer"
            ? "Какое правило объясняет все ответы?"
            : inputs.length
              ? "Как различить оставшиеся версии?"
              : dual
                ? "Какую пару отправим в ящик?"
                : "Какое число отправим в ящик?";
  return (
    <article className="box-work lesson">
      <div className="between">
        <span className="lesson-tag">
          <Box size={17} />
          {families[index]} ·{" "}
          {guided ? "С учителем" : control ? "Контроль" : "Практика"}
        </span>
        <small>
          Опыты: {inputs.length} из {model.budget}
        </small>
      </div>
      <h2>{prompt}</h2>
      {inputs.length > 0 && (
        <div className="observations" aria-label="Ваши опыты">
          {inputs.map((_, j) => (
            <span key={j}>{trial(j)}</span>
          ))}
        </div>
      )}
      {index >= 6 && (
        <p className="box-memory">
          Память ящика не сбрасывается между опытами. Начальное значение — 0.
        </p>
      )}
      {phase === "probe" && (
        <>
          <p>
            {guided
              ? inputs.length
                ? "Верно! Теперь найдите число, для которого оставшиеся правила дадут разные ответы."
                : "Сравните прогнозы. Опыт тратится только при отправке."
              : "Выберите вход и сравните ответ ящика с правилами. Когда останется одно объяснение, переходите к прогнозу."}
          </p>
          <div className="machine">
            {input.slice(0, dual ? 2 : 1).map((v, j) => (
              <label key={j}>
                {j ? "y" : "x"}{" "}
                <select
                  aria-label={j ? "y" : "x"}
                  value={v}
                  onChange={(e) => {
                    setInput(
                      input.map((n, k) => (k === j ? +e.target.value : n)),
                    );
                    setMessage("");
                  }}
                >
                  {Array.from({ length: dual ? 2 : 10 }, (_, a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
            ))}
            <ArrowRight size={19} />
            <b>
              <Box size={19} />
              Ящик
            </b>
            <ArrowRight size={19} />
            <b>?</b>
          </div>
        </>
      )}
      {compare && (
        <p>
          Ящик вернул <b>{output.at(-1)}</b>. Отметьте все совпадения, даже если
          их несколько.
        </p>
      )}
      {(phase === "probe" || compare || phase === "answer") && (
        <>
          {phase === "probe" && (
            <div className="between rule-heading">
              <b>Возможные правила</b>
              {guided && <small>Прогноз для {name(input)}</small>}
            </div>
          )}
          <div className="box-rules">
            {ids.map((id) => {
              const selected = compare ? picked.includes(id) : guess === id;
              const content = (
                <>
                  <span className="rule-letter">{ruleLabel(id)}</span>
                  <span className="rule-name">
                    {model.rules[id]}
                    {guided && (
                      <small>{calculation(model, prior, input, id)}</small>
                    )}
                  </span>
                  {guided && <b>{result(id)}</b>}
                </>
              );
              return phase === "probe" ? (
                <div className="box-rule" key={id}>
                  {content}
                </div>
              ) : (
                <button
                  key={id}
                  className="box-rule"
                  aria-pressed={selected}
                  onClick={() => {
                    setMessage("");
                    if (compare)
                      setPicked(
                        selected
                          ? picked.filter((n) => n !== id)
                          : [...picked, id],
                      );
                    else {
                      setGuess(id);
                      setEvidence(-1);
                    }
                  }}
                >
                  {content}
                  <span className="box-check">
                    {selected && <Check size={16} />}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
      {phase === "probe" && guided && (
        <p className="coach-note">
          {distinct === 1
            ? index >= 6
              ? "Все ответы одинаковы. Такой ход может изменить память, но сейчас не исключит ни одного правила."
              : "Все правила дают один ответ. Выберите другой вход, чтобы не тратить опыт."
            : "Разных ответов: " +
              distinct +
              ". " +
              (distinct === visible.length
                ? "Этот опыт точно разделит все версии."
                : "После опыта оставьте только совпавшие варианты.")}
        </p>
      )}
      {reserved && phase === "probe" && (
        <p>
          Последняя новая пара нужна для прогноза. Перейдите к ответу или
          выберите другую пару.
        </p>
      )}
      {(phase === "forecast" || phase === "solved") && (
        <section>
          <b>Осталось правило: {model.rules[model.target]}</b>
          <p>Только оно совпало со всеми ответами ящика.</p>
          {inputs.map((row, j) => {
            const before = inputs.slice(0, j);
            const eliminated = model
              .remaining(before)
              .filter((id) => prediction(model, before, row, id) !== output[j]);
            return (
              eliminated.length > 0 && (
                <p key={j}>
                  Опыт №{j + 1} исключил:{" "}
                  {eliminated
                    .map(
                      (id) =>
                        model.rules[id] +
                        " → " +
                        prediction(model, before, row, id),
                    )
                    .join("; ")}
                  . У ящика ответ {output[j]}.
                </p>
              )
            );
          })}
          <b>Следующий ввод: {name(point)}</b>
          <div>
            {calculation(model, inputs, point, model.target)} →{" "}
            {phase === "solved"
              ? prediction(model, inputs, point, model.target)
              : "?"}
          </div>
        </section>
      )}
      {phase === "spent" && (
        <p>
          Совпали: {remaining.map((id) => model.rules[id]).join("; ")}.{" "}
          {lesson[3]}
        </p>
      )}
      {phase === "answer" && rival && (
        <label className="proof">
          Какой опыт исключает правило «{model.rules[rival.rule]}»?
          <select
            aria-label="Опыт для обоснования"
            value={evidence}
            onChange={(e) => setEvidence(+e.target.value)}
          >
            <option value={-1}>Выберите наблюдение</option>
            {inputs.map((_, j) => (
              <option key={j} value={j}>
                {trial(j)}
              </option>
            ))}
            <option value={inputs.length}>Ни один из моих опытов</option>
          </select>
        </label>
      )}
      {(phase === "forecast" || (phase === "answer" && rival)) && (
        <>
          <label className="proof">
            Что вернёт ящик для {dual ? "пары " : "x = "}
            {name(point)}?
            <input
              type="number"
              value={forecast}
              placeholder="Ваш прогноз"
              onChange={(e) => {
                setForecast(e.target.value);
                setMessage("");
              }}
            />
          </label>
          <small>Посчитайте сами. На прогноз опыт не тратится.</small>
          {!guided && (
            <>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Почему вы исключили другие правила? (необязательно)"
              />
              {forecast.trim() && evidence >= 0 && confidence}
            </>
          )}
        </>
      )}
      {message && (
        <p role="status" className="coach-note">
          {message}
        </p>
      )}
      {phase === "forecast" && message && (
        <details className="lesson-help">
          <summary>Показать расчёт</summary>
          <p>
            {model.rules[model.target]} при вводе {name(point)}:{" "}
            {calculation(model, inputs, point, model.target)} →{" "}
            {prediction(model, inputs, point, model.target)}.
          </p>
          {index === 1 && (
            <p>
              Вычитаем столько полных групп, сколько помещается в числе. Если
              оно меньше делителя, вычитаем ноль и сохраняем всё число.
            </p>
          )}
        </details>
      )}
      {phase === "answer" && !rival && (
        <p>
          Выберите одно правило. Затем подтвердите его наблюдением и сделайте
          прогноз.
        </p>
      )}
      <div className="actions">
        {phase === "probe" && (
          <>
            <button
              className="primary"
              disabled={reserved || (guided && distinct === 1 && index < 6)}
              onClick={send}
            >
              Отправить {name(input)} в ящик
            </button>
            {!guided && inputs.length > 0 && (
              <button className="soft" onClick={() => switchTo("answer")}>
                Перейти к ответу
              </button>
            )}
          </>
        )}
        {compare && (
          <button className="primary" onClick={checkSelection}>
            Проверить выбор
          </button>
        )}
        {phase === "forecast" && (
          <button
            className="primary"
            disabled={!forecast.trim()}
            onClick={() => {
              if (
                Number(forecast) ===
                prediction(model, inputs, point, model.target)
              )
                switchTo("solved");
              else
                setMessage(
                  "Пока не совпало. " +
                    lesson[1] +
                    " Проверьте расчёт ещё раз.",
                );
            }}
          >
            Проверить прогноз
          </button>
        )}
        {phase === "answer" && (
          <>
            <button
              className="primary"
              disabled={guess < 0 || !forecast.trim() || evidence < 0}
              onClick={submit}
            >
              Проверить решение
            </button>
            {inputs.length < model.budget && (
              <button className="soft" onClick={() => switchTo("probe")}>
                Ещё один опыт
              </button>
            )}
          </>
        )}
        {guided && (
          <>
            <button
              className={phase === "solved" ? "primary" : "purple"}
              onClick={practice}
            >
              Начать практику <ArrowRight />
            </button>
            {inputs.length > 0 && (
              <button
                className="purple"
                onClick={() => {
                  setInputs([]);
                  setInput(first);
                  setPicked([]);
                  setForecast("");
                  switchTo("probe");
                }}
              >
                <RotateCcw size={16} />
                Сначала
              </button>
            )}
          </>
        )}
      </div>
      {guided && (
        <small>
          Учебный пример не влияет на результат. В практике будет новый ящик.
        </small>
      )}
      {!control && (
        <details className="lesson-help">
          <summary>{lesson[0]} · как считать</summary>
          <p>{lesson[1]}</p>
          <p>{lesson[2]}</p>
        </details>
      )}
    </article>
  );
}

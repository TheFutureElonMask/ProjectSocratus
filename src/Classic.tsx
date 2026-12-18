import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer } from "recharts";
import katex from "katex";
import { correct, points, type Task, type Log } from "./game";
import { cats } from "./catalog";
export function Exercise({
  t,
  save,
  limit,
  reveal,
  confidence,
}: {
  t: Task;
  save: (l: Log) => void;
  limit: number;
  reveal: () => void;
  confidence: React.ReactNode;
}) {
  const [input, setInput] = useState(""),
    [note, setNote] = useState(""),
    [h, setHints] = useState(0),
    [opened, setOpened] = useState<number[]>([]),
    [review, setReview] = useState(false),
    [checks, setChecks] = useState<number[]>([]),
    [done, setDone] = useState<Log>();
  const toggle = (a: number[], i: number) =>
    a.includes(i) ? a.filter((x) => x !== i) : [...a, i];
  function finish() {
    const ok =
      (t.kind === "essay" || correct(t, input)) &&
      (!("criteria" in t) || checks.length === t.criteria.length);
    const l = {
      id: t.id,
      time: Date.now(),
      ok,
      xp: points(t.level, h, ok),
      response: "options" in t ? t.options[+input] : input,
      note,
      hints: h,
      sources: opened,
      checks,
    };
    setDone(l);
    save(l);
  }
  return (
    <article>
      <small>
        {cats[t.category]} · Сложность {t.level}/10
      </small>
      <h2>{t.title}</h2>
      <section>
        {t.data.includes("\n") ? (
          <table>
            <tbody>
              {t.data.split("\n").map((line, i) => (
                <tr key={i}>
                  {line
                    .split(" / ")
                    .map((cell, j) =>
                      i ? <td key={j}>{cell}</td> : <th key={j}>{cell}</th>,
                    )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          t.data
        )}
      </section>
      {t.chart && (
        <figure>
          <figcaption>{t.chart.name}</figcaption>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={t.chart.values} margin={{ top: 25 }}>
              <XAxis dataKey="label" />
              <YAxis width={40} />
              <Bar
                dataKey="value"
                name={t.chart.name}
                fill="#8063ed"
                radius={[6, 6, 0, 0]}
                label={{ position: "top", fill: "var(--ink)" }}
              />
            </BarChart>
          </ResponsiveContainer>
        </figure>
      )}
      <b>{t.prompt}</b>
      {t.kind === "case" && (
        <>
          <p>
            Откройте до {t.budget} источников. Выберите гипотезу и обоснуйте её
            фактами. Укажите, чего пока не знаете.
          </p>
          <h3>
            {review
              ? "Все источники"
              : "Источники · осталось " + (t.budget - opened.length)}
          </h3>
          {t.sources.map((s, i) => (
            <button
              className="option"
              key={i}
              disabled={
                review || opened.includes(i) || opened.length >= t.budget
              }
              onClick={() => setOpened([...opened, i])}
            >
              {review || opened.includes(i)
                ? (opened.includes(i) ? "✓ " : "") + s
                : s.split(":")[0]}
            </button>
          ))}
        </>
      )}
      {t.kind === "case" && <h3>Гипотезы</h3>}
      {"options" in t &&
        t.options.map((o, i) => (
          <button
            key={i}
            disabled={review}
            className={"option " + (input === String(i) ? "active" : "")}
            onClick={() => setInput(String(i))}
          >
            {o}
          </button>
        ))}
      {t.kind === "number" && (
        <input
          disabled={review}
          placeholder="Числовой ответ"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
      )}
      {!review && "criteria" in t && (
        <div className="answer-guide">
          <b>Что написать в ответе</b>
          <p>
            {t.kind === "case"
              ? "Назовите версию и факт из открытого источника. Какой другой вариант он исключает? Чего пока нельзя утверждать?"
              : t.category === 2
                ? "Запишите допущения, расчёт с единицами и итоговый диапазон. Что сильнее всего изменит оценку?"
                : t.category === 5
                  ? "Опишите возможную причину, альтернативное объяснение и проверку, которая поможет их различить."
                  : t.category === 6
                    ? "Покажите цепочку изменений. Что изменится сразу, что с задержкой и где стоит вмешаться?"
                    : "Назовите решение и сравните его с альтернативой. При каком условии вы измените свой выбор?"}
          </p>
          <small>
            После отправки сравните своё решение с разбором и отметьте только
            выполненные критерии.
          </small>
        </div>
      )}
      <textarea
        disabled={review}
        placeholder={
          "criteria" in t
            ? "Ваш вывод и обоснование (обязательно)"
            : "Ход рассуждений (необязательно)"
        }
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      {!review &&
        (t.kind === "essay" || !!input.trim()) &&
        (!("criteria" in t) || !!note.trim()) &&
        confidence}
      {t.hints.slice(0, h).map((x) => (
        <p key={x}>{x}</p>
      ))}
      {!review ? (
        <div className="flex flex-wrap gap-3">
          <button
            className="primary"
            disabled={
              (t.kind !== "essay" && !input.trim()) ||
              ("criteria" in t && !note.trim()) ||
              (t.kind === "number" &&
                !Number.isFinite(Number(input.replace(",", ".")))) ||
              (t.kind === "case" && !opened.length)
            }
            onClick={() => {
              reveal();
              setReview(true);
              if (!("criteria" in t)) finish();
            }}
          >
            {"criteria" in t ? "Сравнить с разбором" : "Проверить"}
          </button>
          {h < Math.min(limit, t.hints.length) && (
            <button onClick={() => setHints(h + 1)}>Подсказка −3 XP</button>
          )}
        </div>
      ) : (
        <section>
          {done && (
            <h3>
              {done.ok ? "Верно! +" + done.xp + " XP" : "Стоит повторить"}
            </h3>
          )}
          {"answer" in t && (
            <b>Ответ: {"options" in t ? t.options[t.answer] : t.answer}</b>
          )}
          <p>{t.solution}</p>
          {t.kind === "case" && (
            <small>
              После ответа доступны все источники. При самооценке учитывайте
              только сведения, которые вы запросили сами.
            </small>
          )}
          {t.formula && (
            <div
              dangerouslySetInnerHTML={{
                __html: katex.renderToString(t.formula),
              }}
            />
          )}
          <p>Ловушка: {t.mistake}</p>
          {t.alternative && <p>Другой путь: {t.alternative}</p>}
          {"criteria" in t && !done && (
            <>
              <h3>Отметьте выполненные критерии</h3>
              {t.criteria.map((x, i) => (
                <label key={i} className="block my-3">
                  <input
                    type="checkbox"
                    onChange={() => setChecks(toggle(checks, i))}
                  />{" "}
                  {x}
                </label>
              ))}
              <button className="primary" onClick={finish}>
                Сохранить самооценку
              </button>
            </>
          )}
        </section>
      )}
    </article>
  );
}

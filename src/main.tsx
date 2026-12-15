import { useState } from "react";
import { createRoot } from "react-dom/client";
import { get, set } from "idb-keyval";
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import katex from "katex";
import "katex/dist/katex.min.css";
import {
  LayoutDashboard,
  BookOpen,
  RotateCcw,
  ChartColumn,
  History,
  Sun,
  Moon,
  ArrowRight,
  BrainCircuit,
  Calculator,
  ScanSearch,
  Dices,
  Fingerprint,
  Network,
  Workflow,
  Target,
  MessageCircleQuestion,
  ChartPie,
  Flame,
  Zap,
  ChevronRight,
  Play,
  Trophy,
} from "lucide-react";
import {
  daily,
  pick,
  points,
  correct,
  rating,
  type Task,
  type Log,
} from "./game";
const raw = Object.values(
  import.meta.glob<Task[]>("./*.json", { eager: true, import: "default" }),
)
  .flat()
  .sort((a, b) => a.category - b.category);
import "./style.css";
const tasks = raw as Task[],
  cats = [
    "Логика",
    "Математика",
    "Задачи Ферми",
    "Вероятность",
    "Расследования",
    "Причины и следствия",
    "Системное мышление",
    "Стратегия",
    "Критическое мышление",
    "Анализ данных",
  ];
const icons = [
  BrainCircuit,
  Calculator,
  ScanSearch,
  Dices,
  Fingerprint,
  Workflow,
  Network,
  Target,
  MessageCircleQuestion,
  ChartPie,
];
const nav = ["Обзор", "Библиотека", "Повторение", "Статистика", "История"];
const day = (time: number) => new Date(time).toLocaleDateString("ru");
function Landscape() {
  return (
    <svg viewBox="0 0 500 260" className="land" aria-hidden>
      <circle cx="313" cy="112" r="79" fill="#ffce96" />
      {Array.from({ length: 40 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 137) % 490}
          cy={(i * i * 31) % 180}
          r={i % 4 === 0 ? 1.8 : 0.8}
          fill="white"
        />
      ))}
      {Array.from({ length: 38 }, (_, i) => {
        let y = 170 + i * 3;
        return (
          <path
            key={i}
            d={`M0 ${y + 45} Q100 ${y - 100 + i * 3} 202 ${y - 38 + i} T370 ${y - 65 + i * 2} Q444 ${y - 145 + i} 520 ${y - 85}${i === 0 ? " L520 300 L0 300 Z" : ""}`}
            fill={i === 0 ? "#8976f0" : "none"}
            stroke="#d6caff"
            strokeWidth=".8"
          />
        );
      })}
      {Array.from({ length: 34 }, (_, i) => (
        <path
          key={i}
          d={`M0 ${254 + i * 3} C175 ${279 - i} 175 ${64 + i * 7} 290 ${158 + i * 4} S440 ${126 + i * 5} 520 ${152 + i * 5}${i === 0 ? " L520 300 L0 300 Z" : ""}`}
          fill={i === 0 ? "#5036bb" : "none"}
          stroke="#ad99ff"
          strokeWidth="1.2"
        />
      ))}
    </svg>
  );
}
function Exercise({
  t,
  save,
  next,
}: {
  t: Task;
  save: (l: Log) => void;
  next: () => void;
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
              setReview(true);
              if (!("criteria" in t)) finish();
            }}
          >
            {"criteria" in t ? "Сравнить с разбором" : "Проверить"}
          </button>
          {h < t.hints.length && (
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
          {done && (
            <button className="primary" onClick={next}>
              Дальше <ArrowRight />
            </button>
          )}
        </section>
      )}
    </article>
  );
}
function App({ initial }: { initial: Log[] }) {
  const [logs, setLogs] = useState(initial),
    [page, setPage] = useState(0),
    [cat, setCategory] = useState(-1),
    [level, setLevel] = useState(0),
    [task, setTask] = useState<Task>(),
    [dark, setDark] = useState(localStorage.theme === "dark"),
    [error, setError] = useState(false);
  const latest = new Map(logs.map((l) => [l.id, l])),
    repeat = tasks.filter((t) => latest.get(t.id)?.ok === false);
  const xp = logs.reduce((s, l) => s + l.xp, 0),
    dayLogs = logs.filter((l) => day(l.time) === day(Date.now())),
    today = new Set(dayLogs.map((l) => l.id)).size;
  const train = () => start(daily(tasks, logs, dayLogs));
  const solved = tasks.filter((t) => latest.get(t.id)?.ok).length;
  const earned = new Set(logs.filter((l) => l.ok).map((l) => l.id)).size;
  function go(i: number, c = -1) {
    setPage(i);
    setCategory(c);
    setLevel(0);
    setTask(undefined);
    scrollTo(0, 0);
  }
  function start(t: Task) {
    setTask(t);
    scrollTo(0, 0);
  }
  const list = (page === 2 ? repeat : tasks).filter(
    (t) => (cat < 0 || t.category === cat) && (!level || t.level === level),
  );
  const stats = cats.map((name, i) => {
    let group = tasks.filter((t) => t.category === i);
    return {
      name,
      value: rating(group, logs),
      count: group.filter((t) => latest.get(t.id)?.ok).length,
      total: group.length,
    };
  });
  return (
    <div className={dark ? "dark shell" : "shell"}>
      <aside>
        <strong>
          <img width="35" src="/icon.svg" />
          MindForge
        </strong>
        {nav.map((x, i) => {
          const Icon = [
            LayoutDashboard,
            BookOpen,
            RotateCcw,
            ChartColumn,
            History,
          ][i];
          return (
            <button
              key={x}
              title={x}
              className={page === i ? "active" : ""}
              onClick={() => go(i)}
            >
              <Icon />
              <span>{x}</span>
              {i === 2 && repeat.length > 0 && <small>{repeat.length}</small>}
            </button>
          );
        })}
        <button
          className="mt-auto"
          title="Сменить тему"
          onClick={() => {
            localStorage.theme = dark ? "light" : "dark";
            setDark(!dark);
          }}
        >
          {dark ? <Sun /> : <Moon />}
          <span>{dark ? "Светлая" : "Тёмная"} тема</span>
        </button>
      </aside>
      <main>
        <div className="mobileBrand">
          <img width="28" src="/icon.svg" />
          MindForge
        </div>
        <header>
          <h1>{task ? "Тренировка" : nav[page]}</h1>
          <div className="flex gap-4 items-center font-semibold">
            <Flame color="#fb8745" />
            {today}
            <Zap color="#eab335" />
            {xp} XP <em>{1 + Math.floor(xp / 200)} ур.</em>
          </div>
        </header>
        {error && <p>Хранилище недоступно. Прогресс только в памяти.</p>}
        {task ? (
          <>
            <button className="mb-4" onClick={() => setTask(undefined)}>
              ← Назад
            </button>
            <Exercise
              key={task.id}
              t={task}
              save={(l) => {
                const a = [...logs, l];
                setLogs(a);
                set("logs", a).catch(() => setError(true));
              }}
              next={() => {
                if (page === 0) {
                  if (
                    today === 5 &&
                    dayLogs.filter((l) => l.id === task.id).length === 1
                  )
                    go(0);
                  else train();
                  return;
                }
                const pool = list.filter((x) => x.id !== task.id);
                if (pool.length) start(pick(pool, logs, tasks));
                else setTask(undefined);
              }}
            />
          </>
        ) : page === 0 ? (
          <>
            <div className="hero">
              <Landscape />
              <div className="relative">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Target /> Ежедневная цель · {Math.min(today, 5)} из 5
                </div>
                <h2>{today >= 5 ? "Цель достигнута!" : "Тренировка дня"}</h2>
                <p>5 заданий на разные навыки · ~15 минут</p>
                <button onClick={train}>
                  <Play fill="currentColor" />
                  {today ? "Продолжить" : "Начать тренировку"}
                </button>
              </div>
            </div>
            <div className="flex justify-between items-center my-7">
              <h3>Направления</h3>
              <button className="purple" onClick={() => go(1)}>
                Все задания <ArrowRight />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {stats.map(({ name, count, total }, i) => {
                let Icon = icons[i],
                  color = [
                    "#805ae7",
                    "#368bdd",
                    "#e78637",
                    "#12a686",
                    "#db5984",
                  ][i % 5];
                return (
                  <button className="card" key={name} onClick={() => go(1, i)}>
                    <div className="flex items-center justify-between">
                      <i style={{ color, background: color + "19" }}>
                        <Icon />
                      </i>
                      <ChevronRight color="#a2a4b4" />
                    </div>
                    <h4>{name}</h4>
                    <small>
                      {count} из {total} решено
                    </small>
                    <div className="track">
                      <div
                        style={{
                          width: (count / total) * 100 + "%",
                          background: color,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        ) : page < 3 ? (
          <>
            <div className="flex flex-wrap gap-3 mb-5">
              <select
                value={cat}
                onChange={(e) => setCategory(+e.target.value)}
              >
                {["Все направления", ...cats].map((x, i) => (
                  <option key={x} value={i - 1}>
                    {x}
                  </option>
                ))}
              </select>
              <select value={level} onChange={(e) => setLevel(+e.target.value)}>
                {Array.from({ length: 11 }, (_, i) => (
                  <option key={i} value={i}>
                    {i ? "Сложность " + i : "Все уровни"}
                  </option>
                ))}
              </select>
            </div>
            {!list.length && "Нет заданий для показа"}
            {list.map((t) => (
              <button className="row" key={t.id} onClick={() => start(t)}>
                <span>
                  {latest.get(t.id)?.ok ? "✓ " : ""}
                  {t.title}
                  <small className="block">{cats[t.category]}</small>
                </span>
                {t.level}/10 <ChevronRight />
              </button>
            ))}
          </>
        ) : page === 3 ? (
          <article>
            <h3>
              Решено {solved} из {tasks.length}
            </h3>
            <p>Рейтинг навыков · от 1 до 10, старт с 2</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats}>
                <XAxis
                  dataKey="name"
                  tickFormatter={(_, i) => String(i + 1)}
                  interval={0}
                />
                <YAxis domain={[0, 10]} width={30} />
                <Tooltip />
                <Bar dataKey="value" name="Рейтинг" fill="#8465ea" />
              </BarChart>
            </ResponsiveContainer>
            {stats.map((s, i) => (
              <p key={s.name}>
                {i + 1}. {s.name} — {s.value}/10
              </p>
            ))}
            <h3>Достижения</h3>
            {["Первый успех", "Десятка", "Полсотни", "Сотня"].map((x, i) => (
              <p key={x} className="flex gap-2">
                <Trophy
                  color={earned >= [1, 10, 50, 100][i] ? "orange" : "gray"}
                />
                {x} · {[1, 10, 50, 100][i]} решено
              </p>
            ))}
          </article>
        ) : (
          <>
            {!logs.length && "Здесь появятся ваши решения."}
            {logs
              .slice()
              .reverse()
              .map((l) => {
                const t = tasks.find((t) => t.id === l.id);
                if (!t)
                  return (
                    <p key={l.time}>
                      Архив · {l.id} · {l.note}
                    </p>
                  );
                return (
                  <details key={l.time}>
                    <summary>
                      {day(l.time)} · {t.title} · {l.ok ? "✓" : "Повторить"} +
                      {l.xp} XP
                    </summary>
                    <p>
                      {l.response} {l.note}
                    </p>
                    {t.kind === "case" &&
                      l.sources.map((i) => <p key={i}>{t.sources[i]}</p>)}
                    <p>Подсказок: {l.hints}</p>
                    {t.solution}
                    {"criteria" in t &&
                      l.checks &&
                      t.criteria.map((x, i) => (
                        <p key={x}>
                          {l.checks?.includes(i) ? "✓" : "○"} {x}
                        </p>
                      ))}
                  </details>
                );
              })}
          </>
        )}
      </main>
    </div>
  );
}
get<Log[]>("logs")
  .catch(() => {
    document.getElementById("root")!.textContent =
      "Не удалось открыть IndexedDB. Разрешите хранение данных сайта и обновите страницу.";
    return null;
  })
  .then(
    (a) =>
      a !== null &&
      createRoot(document.getElementById("root")!).render(
        <App initial={a ?? []} />,
      ),
  );

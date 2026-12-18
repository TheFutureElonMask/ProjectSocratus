import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { set } from "idb-keyval";
import "katex/dist/katex.min.css";
import {
  Mic,
  FlaskConical,
  Blend,
  Settings2,
  NotebookPen,
  Headphones,
  Menu,
  X,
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
} from "lucide-react";
import {
  type Settings,
  type Attempt,
  migrate,
  transferExample,
  plan,
  inTrack,
  due,
  tracks,
  stamp,
  errors,
} from "./learning";
import {
  catalog,
  lookup,
  basics,
  cats,
  hybrids,
  speaking,
  labsList,
  type Item,
} from "./catalog";
import { load, backup, restore } from "./storage";
import { Diary } from "./Audio";
import { Profile } from "./Profile";
import { Session } from "./Session";
import { engines } from "./engines";
import { modes } from "./speech";
import "./style.css";
import "./v2.css";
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

const nav = [
  "Главная",
  "Аналитика",
  "Речевой тренажёр",
  "Симуляции",
  "Гибридные тренировки",
  "Библиотека",
  "Повторение",
  "Журнал ошибок",
  "Аудиодневник",
  "Статистика",
  "История",
  "Настройки",
];
const navIcons = [
  LayoutDashboard,
  BrainCircuit,
  Mic,
  FlaskConical,
  Blend,
  BookOpen,
  RotateCcw,
  NotebookPen,
  Headphones,
  ChartColumn,
  History,
  Settings2,
];
const groups = [...new Set(catalog.map((e) => e.group))];
function App({ initial, config }: { initial: Attempt[]; config: Settings }) {
  const [logs, setLogs] = useState(
      () => migrate(initial, catalog) as Attempt[],
    ),
    [settings, setSettings] = useState(config),
    [page, setPage] = useState(0),
    [group, setGroup] = useState(""),
    [level, setLevel] = useState(0),
    [query, setQuery] = useState(""),
    [menu, setMenu] = useState(false),
    [dark, setDark] = useState(localStorage.theme === "dark"),
    [msg, setMsg] = useState(""),
    [queue, setQueue] = useState<Item[]>([]),
    [control, setControl] = useState(false),
    [oral, setOral] = useState(false),
    [program, setProgram] = useState(false),
    [position, setPosition] = useState(0);
  const task = queue[position],
    latest = new Map(logs.map((l) => [l.id, l])),
    today = new Set(
      logs.filter((l) => day(l.time) === day(Date.now())).map((l) => l.id),
    ).size,
    xp = logs.reduce((s, l) => s + l.xp, 0);
  useEffect(() => {
    function openLesson() {
      if (!location.hash.startsWith("#lesson/")) return;
      const lesson = lookup.get(location.hash.slice(8));
      if (!lesson) return;
      go(
        lesson.bridge ? 4 : lesson.speech ? 2 : lesson.task ? 5 : 3,
        lesson.group,
      );
      setQueue([lesson]);
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
    }
    openLesson();
    window.addEventListener("hashchange", openLesson);
    const leave = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", leave);
    return () => {
      window.removeEventListener("keydown", leave);
      window.removeEventListener("hashchange", openLesson);
    };
  }, []);
  const repeat = catalog.filter((e) => {
    const l = latest.get(e.id);
    return l && (!l.ok || due(l));
  });
  const categoryPool =
    page === 1
      ? [...basics, ...labsList.filter((e) => e.lab !== 5)]
      : page === 2
        ? speaking
        : page === 3
          ? labsList
          : page === 4
            ? hybrids
            : page === 6
              ? repeat
              : catalog;
  const list = categoryPool.filter(
    (e) =>
      (!group || e.group === group) &&
      (!level || e.level === level) &&
      (e.title + " " + e.group).toLowerCase().includes(query.toLowerCase()),
  );
  function go(p: number, g = "", speech = false) {
    setPage(p);
    setGroup(g);
    setLevel(0);
    setQuery("");
    setQueue([]);
    setPosition(0);
    setMenu(false);
    setOral(speech);
    setProgram(false);
    setControl(false);
    scrollTo(0, 0);
  }
  function start(items: Item[], test = false, daily = false) {
    if (!items.length) {
      setMsg(
        test
          ? "Нет новых заданий для контроля. Измените длительность или направление."
          : "Нет новых или подошедших по сроку заданий на это время. Измените программу или откройте упражнение вручную.",
      );
      return;
    }
    setQueue(items);
    setMsg("");
    setPosition(0);
    setControl(test);
    setProgram(daily);
    setMenu(false);
    scrollTo(0, 0);
  }
  function train(test = false) {
    const pool =
      page === 0 ? catalog.filter((e) => inTrack(e, settings)) : list;
    const chosen = plan(pool, logs, settings.minutes, test);
    start(chosen, test, true);
  }
  function update(patch: Partial<Settings>) {
    const value = { ...settings, ...patch };
    setSettings(value);
    set("config", value).catch(() =>
      setMsg("Настройки в памяти: ошибка хранилища"),
    );
  }
  function save(l: Attempt) {
    const next = logs.some((v) => v.time === l.time)
      ? logs.map((v) => (v.time === l.time ? l : v))
      : [...logs, l];
    setLogs(next);
    set("logs", next).catch(() =>
      setMsg("Не удалось сохранить прогресс. Экспортируйте копию."),
    );
  }
  const related =
    task && !program && !task.bridge
      ? transferExample(task, catalog, latest)
      : undefined;
  const programControls = (
    <div className="actions">
      <select
        aria-label="Длительность"
        value={settings.minutes}
        onChange={(e) => update({ minutes: +e.target.value })}
      >
        {[10, 20, 30, 45, 60].map((n) => (
          <option key={n} value={n}>
            {n} мин
          </option>
        ))}
      </select>
      <select
        aria-label="Программа"
        value={settings.track}
        onChange={(e) => update({ track: +e.target.value })}
      >
        {tracks.map((x, i) => (
          <option value={i} key={x}>
            {x}
          </option>
        ))}
      </select>
      {settings.track === 6 && page !== 11 && (
        <button onClick={() => go(11)}>Выбрать навыки</button>
      )}
    </div>
  );
  return (
    <div className={dark ? "shell dark" : "shell"}>
      <aside className={menu ? "open" : ""}>
        <strong>
          <img width={34} src="/icon.svg" />
          MindForge
        </strong>
        {nav.map((name, i) => {
          const Icon = navIcons[i];
          return (
            <button
              key={name}
              title={name}
              className={page === i ? "active" : ""}
              onClick={() => go(i)}
            >
              <Icon />
              <span>{name}</span>
              {i === 6 && repeat.length > 0 && <small>{repeat.length}</small>}
            </button>
          );
        })}
        <button
          className="mt-auto"
          title="Сменить тему"
          onClick={() => {
            localStorage.theme = dark ? "light" : "dark";
            setDark(!dark);
            setMenu(false);
          }}
        >
          {dark ? <Sun /> : <Moon />}
          <span>{dark ? "Светлая" : "Тёмная"} тема</span>
        </button>
      </aside>
      {menu && (
        <button
          aria-label="Закрыть меню"
          className="veil"
          onClick={() => setMenu(false)}
        />
      )}
      <main className={task ? "training" : undefined}>
        <div className="mobileBrand">
          <button title="Меню" onClick={() => setMenu(!menu)}>
            <Menu />
          </button>
          <img width={28} src="/icon.svg" />
          MindForge
        </div>
        <header>
          <h1>{task ? (control ? "Контроль" : "Тренировка") : nav[page]}</h1>
          <div className="actions">
            <Flame color="#ec8950" />
            {today}
            <Zap color="#e4ae30" />
            {xp} XP <em>{1 + Math.floor(xp / 200)} ур.</em>
          </div>
        </header>
        {msg && (
          <section role="alert" className="between">
            {msg}
            <button onClick={() => setMsg("")}>
              <X />
            </button>
          </section>
        )}
        {task ? (
          <>
            <div className="between mb-4">
              <button onClick={() => go(page, group)}>← Назад</button>
              <small>
                {program
                  ? "Программа · " +
                    (position + 1) +
                    " из " +
                    queue.length +
                    " · "
                  : ""}
                ≈ {task.minutes} мин
              </small>
            </div>
            <Session
              key={task.id}
              item={task}
              logs={logs}
              settings={settings}
              control={control}
              onControl={program ? undefined : () => setControl(true)}
              save={save}
              transfer={related ? () => start([related]) : undefined}
              next={() => {
                if (program) {
                  if (position + 1 < queue.length) {
                    setPosition(position + 1);
                    scrollTo(0, 0);
                  } else {
                    go(page, group);
                    setMsg(
                      "Программа завершена · " +
                        queue.length +
                        " упражнений. Результаты доступны в статистике.",
                    );
                  }
                } else {
                  const pool = list.filter(
                    (e) => e.id !== task.id && e.profile === task.profile,
                  );
                  const next = plan(pool, logs, 60)[0];
                  if (next) start([next]);
                  else go(page, group);
                }
              }}
            />
          </>
        ) : page === 0 ? (
          <>
            <div className="hero">
              <Landscape />
              <div className="relative">
                <div className="actions">
                  <Target />
                  Сегодня · {Math.min(today, 5)} из 5 заданий
                </div>
                <h2>{today >= 5 ? "Цель достигнута!" : "Тренировка дня"}</h2>
                <p>
                  {tracks[settings.track]} · ~{settings.minutes} минут
                </p>
                <div className="actions">
                  <button onClick={() => train()}>
                    <Play fill="currentColor" />
                    {today ? "Продолжить" : "Начать тренировку"}
                  </button>
                  <a className="sample-link" href="#lesson/lab-0-1">
                    Разобрать пример
                  </a>
                </div>
              </div>
            </div>
            <div className="between my-5 flex-wrap gap-3">
              {programControls}
              <button className="purple" onClick={() => train(true)}>
                Контроль без подсказок <ArrowRight />
              </button>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              {[2, 3, 4].map((p, i) => {
                const Icon = navIcons[p];
                return (
                  <button key={p} className="portal" onClick={() => go(p)}>
                    <i>
                      <Icon />
                    </i>
                    <span>
                      {["Речь", "Лаборатории", "Гибриды"][i]}
                      <small className="block">
                        {[speaking.length, labsList.length, hybrids.length][i]}{" "}
                        упражнений
                      </small>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="between my-6">
              <h3>Аналитическое мышление</h3>
              <button className="purple" onClick={() => go(5)}>
                Все задания <ArrowRight />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {cats.map((name, i) => {
                const Icon = icons[i],
                  color = [
                    "#805ae7",
                    "#368bdd",
                    "#e78637",
                    "#12a686",
                    "#db5984",
                  ][i % 5],
                  group = basics.filter((e) => e.group === name),
                  total = group.length,
                  count = group.filter((e) => latest.get(e.id)?.ok).length;
                return (
                  <button
                    className="card"
                    key={name}
                    onClick={() => go(5, name)}
                  >
                    <div className="between">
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
        ) : page <= 6 ? (
          <>
            <div className="actions mb-5">
              {page !== 6 && (
                <>
                  <button className="primary" onClick={() => train()}>
                    <Play />
                    Программа · {settings.minutes} мин
                  </button>
                  <button className="soft" onClick={() => train(true)}>
                    Контроль
                  </button>
                </>
              )}
              {page === 2 && (
                <>
                  <button className="soft" onClick={() => go(9, "", true)}>
                    Речевой профиль
                  </button>
                  <button
                    onClick={() =>
                      start(
                        [list[Math.floor(Math.random() * list.length)]].filter(
                          Boolean,
                        ),
                      )
                    }
                  >
                    Случайная тема
                  </button>
                </>
              )}
            </div>
            {page === 6 && (
              <p>
                Ошибки можно исправлять сразу. Остальные задания появляются в
                срок интервального повторения.
              </p>
            )}
            {page === 4 && (
              <p>
                Сначала решите задачу, затем объясните её вслух без опоры на
                экран. Результаты анализа и речи сохраняются отдельно.
              </p>
            )}
            {page === 2 && (
              <p>
                Говорите вслух с записью или без неё. После ответа сравните свою
                речь с разбором.
              </p>
            )}
            {[2, 3].includes(page) && (
              <div className="chips">
                {(page === 2 ? modes : engines).map((g) => (
                  <button
                    className={g === group ? "active" : ""}
                    key={g}
                    onClick={() => {
                      setGroup(g === group ? "" : g);
                      setQuery("");
                    }}
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}
            <div className="actions">
              <select
                aria-label="Направление"
                value={group}
                onChange={(e) => setGroup(e.target.value)}
              >
                <option value="">Все направления</option>
                {[...new Set(categoryPool.map((e) => e.group))].map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
              <select
                aria-label="Уровень"
                value={level}
                onChange={(e) => setLevel(+e.target.value)}
              >
                <option value="0">Все уровни</option>
                {Array.from({ length: 10 }, (_, i) => (
                  <option key={i} value={i + 1}>
                    Сложность {i + 1}
                  </option>
                ))}
              </select>
              <small>Найдено: {list.length}</small>
            </div>
            <input
              className="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск упражнений"
            />
            {list.map((e) => (
              <button className="row" key={e.id} onClick={() => start([e])}>
                <span>
                  {latest.get(e.id)?.ok ? "✓ " : ""}
                  {e.title}
                  <small className="block">
                    {e.group} · ~{e.minutes} мин
                  </small>
                </span>
                {e.level}/10 <ChevronRight />
              </button>
            ))}
          </>
        ) : page === 8 ? (
          <Diary />
        ) : page === 9 ? (
          <Profile logs={logs} speech={oral} />
        ) : page === 11 ? (
          <article>
            <h3>Ежедневная программа</h3>
            {programControls}
            {settings.track === 6 && (
              <div className="chips">
                {groups.map((g) => (
                  <button
                    key={g}
                    className={settings.custom.includes(g) ? "active" : ""}
                    onClick={() =>
                      update({
                        custom: settings.custom.includes(g)
                          ? settings.custom.filter((x) => x !== g)
                          : [...settings.custom, g],
                      })
                    }
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}
            <label className="check">
              <input
                type="checkbox"
                checked={settings.timers}
                onChange={() => update({ timers: !settings.timers })}
              />
              Показывать таймеры и ограничивать время речи
            </label>
            <div className="actions">
              {settings.timers && (
                <>
                  <label>
                    Подготовка по умолчанию{" "}
                    <select
                      value={settings.prep}
                      onChange={(e) => update({ prep: +e.target.value })}
                    >
                      {[0, 5, 15, 30].map((n) => (
                        <option key={n} value={n}>
                          {n} с
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Ответ по умолчанию{" "}
                    <select
                      value={settings.length}
                      onChange={(e) => update({ length: +e.target.value })}
                    >
                      {[30, 60, 120, 180, 300].map((n) => (
                        <option key={n} value={n}>
                          {n} с
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              <label>
                Вопросов в блице{" "}
                <select
                  value={settings.questions}
                  onChange={(e) => update({ questions: +e.target.value })}
                >
                  {Array.from({ length: 11 }, (_, i) => (
                    <option key={i}>{i + 10}</option>
                  ))}
                </select>
              </label>
            </div>
            <h3>Записи и данные</h3>
            <p>
              Микрофон запрашивается только по кнопке. Расшифровка браузером
              необязательна; запись и прогресс хранятся на этом устройстве.
            </p>
            <label>
              Лимит аудио{" "}
              <select
                value={settings.limit}
                onChange={(e) => update({ limit: +e.target.value })}
              >
                {[10, 25, 50, 100, 250, 500].map((n) => (
                  <option value={n} key={n}>
                    {n} МБ
                  </option>
                ))}
              </select>
            </label>
            <p>
              Резервная копия содержит журнал, настройки, записи и тексты.
              Храните её как личный документ.
            </p>
            <button
              className="primary"
              onClick={() =>
                backup(logs, settings).catch(() =>
                  setMsg("Ошибка экспорта. Проверьте доступную память."),
                )
              }
            >
              Экспорт полной копии
            </button>
            <label className="block mt-4">
              Восстановить из копии
              <input
                type="file"
                accept=".json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f)
                    restore(f).catch(() =>
                      setMsg(
                        "Ошибка восстановления. Проверьте формат и объём данных.",
                      ),
                    );
                  e.target.value = "";
                }}
              />
            </label>
          </article>
        ) : (
          <>
            {!logs.some((l) => page === 10 || !l.ok) &&
              "Здесь появятся ваши результаты."}
            {logs
              .filter((l) => page === 10 || !l.ok)
              .slice()
              .reverse()
              .map((l) => {
                const e = lookup.get(l.id),
                  t = e?.base ? undefined : e?.task,
                  example = e && transferExample(e, catalog, latest);
                return (
                  <details key={l.time}>
                    <summary>
                      {stamp(l.time)} · {e?.title ?? l.id} ·{" "}
                      {l.ok ? "✓" : (l.error ?? "Повторить")} +{l.xp} XP
                    </summary>
                    <small>
                      {l.group} {l.control ? "· Контроль" : ""} ·{" "}
                      {l.seconds ?? "—"} с · Подсказок: {l.hints} · Уверенность:{" "}
                      {l.confidence ?? "—"}
                      {l.confidence !== undefined ? "%" : ""}{" "}
                      {!e?.base &&
                      (e?.lab === 0 || e?.lab === 5) &&
                      l.seed !== undefined
                        ? "· Код опыта " + l.seed
                        : ""}
                    </small>
                    <p className="whitespace-pre-wrap">
                      {l.response} {l.note}
                    </p>
                    {t?.kind === "case" &&
                      l.sources.map((i) => <p key={i}>{t.sources[i]}</p>)}
                    {t?.solution}
                    {e?.profile === "analysis" && <p>Принцип: {e.principle}</p>}
                    {l.feedback && (
                      <section className="whitespace-pre-wrap">
                        <b>Разбор</b>
                        <p>{l.feedback}</p>
                      </section>
                    )}
                    {t &&
                      "criteria" in t &&
                      t.criteria.map((x, i) => (
                        <p key={x}>
                          {l.checks?.includes(i) ? "✓" : "○"} {x}
                        </p>
                      ))}
                    {l.marks?.map((x) => (
                      <p key={x}>✓ {x}</p>
                    ))}
                    {!l.ok && (
                      <select
                        value={l.error ?? ""}
                        onChange={(ev) =>
                          save({ ...l, error: ev.target.value })
                        }
                      >
                        <option value="Не классифицировано">
                          Уточнить причину
                        </option>
                        {errors.map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    )}
                    {e && (
                      <div className="actions mt-4">
                        <button className="soft" onClick={() => start([e])}>
                          Повторить
                        </button>
                        {example && (
                          <button onClick={() => start([example])}>
                            Проверить на новом примере
                          </button>
                        )}
                      </div>
                    )}
                  </details>
                );
              })}
          </>
        )}
      </main>
    </div>
  );
}
load()
  .then(({ logs, settings }) =>
    createRoot(document.getElementById("root")!).render(
      <App initial={logs} config={settings} />,
    ),
  )
  .catch(() => {
    document.getElementById("root")!.textContent =
      "Не удалось открыть IndexedDB. Разрешите хранение данных и обновите страницу.";
  });

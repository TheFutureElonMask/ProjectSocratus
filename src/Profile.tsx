import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { Trophy } from "lucide-react";
import { calibration, errors, skill, type Attempt } from "./learning";
import { catalog, classic } from "./catalog";
import { clips } from "./storage";
import { lexical, type Clip } from "./sound";
import { qualities } from "./speech";
function percent(a: Attempt[], f = (x: Attempt) => x.ok) {
  return a.length
    ? Math.round((100 * a.filter(f).length) / a.length) + "%"
    : "—";
}
export function Profile({
  logs,
  speech = false,
}: {
  logs: Attempt[];
  speech?: boolean;
}) {
  const [oral, setOral] = useState(speech),
    [group, setGroup] = useState(""),
    [level, setLevel] = useState(0),
    [audio, setAudio] = useState<Clip[]>([]);
  useEffect(() => {
    clips()
      .then(setAudio)
      .catch(() => {});
  }, []);
  const entries = catalog.filter((e) =>
    oral ? e.profile !== "analysis" : e.profile === "analysis",
  );
  const groups = [...new Set(entries.map((e) => e.group))];
  const subset = logs.filter(
    (l) =>
      (oral ? l.profile !== "analysis" : l.profile === "analysis") &&
      (!group || l.group === group) &&
      (!level || l.level === level),
  );
  const earned = new Set(logs.filter((l) => l.ok).map((l) => l.id)).size;
  const selected = audio
    .filter((c) => c.group === group && c.level === level)
    .reverse()
    .map((c) => {
      const words = lexical(c.text, c.metrics?.total ?? 0);
      return {
        date: new Date(c.time).toLocaleDateString("ru"),
        start: c.metrics?.start,
        active: c.metrics?.active,
        pause: c.metrics?.pauses.length,
        wpm: words.count && c.metrics ? words.wpm : null,
        lex: words.unique,
      };
    });
  return (
    <article>
      <div className="actions">
        {["Аналитика", "Речь"].map((n, i) => (
          <button
            key={i}
            className={oral === !!i ? "soft" : "plain"}
            onClick={() => {
              setOral(!!i);
              setGroup("");
              setLevel(0);
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <p>
        Решено{" "}
        {
          classic.filter((e) => logs.filter((l) => l.id === e.id).at(-1)?.ok)
            .length
        }{" "}
        из {classic.length} базовых задач · {earned} зачтено во всех разделах
      </p>
      <div className="actions">
        <select
          aria-label="Профиль"
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        >
          <option value="">Все навыки</option>
          {groups.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
        <select value={level} onChange={(e) => setLevel(+e.target.value)}>
          <option value={0}>Все уровни</option>
          {Array.from({ length: 10 }, (_, i) => (
            <option key={i} value={i + 1}>
              Уровень {i + 1}
            </option>
          ))}
        </select>
      </div>
      <div className="metrics">
        {[
          ["Попытки", subset.length],
          [
            oral ? "Зачёт по самооценке" : "Зачёт, включая самооценку",
            percent(subset),
          ],
          ["Без подсказок", percent(subset, (l) => !l.hints)],
          ["Подсказок", subset.reduce((s, l) => s + l.hints, 0)],
          ["Первая попытка", percent(subset.filter((l) => l.fresh))],
          ["Контроль", percent(subset.filter((l) => l.control))],
        ].map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            <h3>{v}</h3>
          </div>
        ))}
      </div>
      <h3>Калибровка уверенности</h3>
      <small>
        Прогноз и доля зачётов, % ·{" "}
        {subset.filter((l) => l.confidence !== undefined).length} оценок
      </small>
      <ResponsiveContainer width="100%" height={225}>
        <BarChart data={calibration(subset)}>
          <XAxis dataKey="name" fontSize={11} />
          <YAxis domain={[0, 100]} width={32} />
          <Tooltip />
          <Legend />
          <Bar dataKey="expected" name="Прогноз" fill="#a895f7" />
          <Bar dataKey="actual" name="Зачёт" fill="#199c8b" />
        </BarChart>
      </ResponsiveContainer>
      <small>
        {calibration(subset)
          .filter((b) => b.n)
          .map((b) => b.name + "%: " + b.n + " оценок")
          .join(" · ")}
      </small>
      <h3>Динамика</h3>
      {!group || !level ? (
        <p>Для сравнения выберите один навык и один уровень выше.</p>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart
              data={subset
                .filter((l) => l.seconds !== undefined)
                .map((l, i) => ({ ...l, n: i + 1 }))}
            >
              <XAxis dataKey="n" />
              <YAxis width={38} />
              <Tooltip />
              <Legend />
              <Line
                dataKey="seconds"
                name="Секунд до разбора"
                stroke="#8866ea"
              />
            </LineChart>
          </ResponsiveContainer>
          {group === "Быстрый ответ" &&
            subset.some((l) => l.latencies?.length) && (
              <section>
                <b>Самоотметка начала мысли</b>
                {subset
                  .filter((l) => l.latencies?.length)
                  .map((l) => (
                    <p key={l.time}>
                      {new Date(l.time).toLocaleDateString("ru")} · среднее{" "}
                      {(
                        l.latencies!.reduce((a, b) => a + b, 0) /
                        l.latencies!.length
                      ).toFixed(1)}{" "}
                      с · {l.latencies!.length} ответов
                    </p>
                  ))}
              </section>
            )}
          {oral && (
            <>
              {selected.length ? (
                <section>
                  <table>
                    <thead>
                      <tr>
                        {[
                          "Дата",
                          "До звука, с",
                          "Активно, с",
                          "Пауз",
                          "Слов/мин",
                          "Разных из 50",
                        ].map((t) => (
                          <th key={t}>{t}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {selected.map((r, i) => (
                        <tr key={i}>
                          {Object.values(r).map((v, j) => (
                            <td key={j}>{v ?? "—"}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              ) : (
                "Пока нет сопоставимых аудиозаписей."
              )}
            </>
          )}
        </>
      )}
      {oral && (
        <details>
          <summary>Самооценка речи</summary>
          {qualities.map((q) => (
            <p key={q}>
              {q}: {percent(subset, (l) => !!l.marks?.includes(q))}
            </p>
          ))}
        </details>
      )}
      <details>
        <summary>Ошибки · {subset.filter((l) => !l.ok).length}</summary>
        {[...errors, "Не классифицировано"].map((e) => (
          <p key={e}>
            {e}:{" "}
            {
              subset.filter(
                (l) => !l.ok && (l.error ?? "Не классифицировано") === e,
              ).length
            }
          </p>
        ))}
      </details>
      <h3>Рейтинг навыков</h3>
      <small>Ориентир для подбора заданий, а не измерение интеллекта</small>
      {groups
        .filter((g) => !group || g === group)
        .map((g) => (
          <div key={g} className="my-3">
            <div className="between">
              {g}
              <b>{skill(g, logs)}/10</b>
            </div>
            <div className="track">
              <div
                style={{
                  width: skill(g, logs) * 10 + "%",
                  background: "#8664e7",
                }}
              />
            </div>
          </div>
        ))}
      <h3>Достижения</h3>
      {["Первый успех", "Десятка", "Полсотни", "Сотня"].map((x, i) => (
        <p key={x} className="flex gap-2">
          <Trophy color={earned >= [1, 10, 50, 100][i] ? "orange" : "gray"} />
          {x} · {[1, 10, 50, 100][i]} заданий
        </p>
      ))}
    </article>
  );
}

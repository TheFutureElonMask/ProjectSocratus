import { useEffect, useRef, useState } from "react";
import { Mic, Pause, Square, Play, Download, Trash2 } from "lucide-react";
import { signal, lexical, type Clip } from "./sound";
import { clips, saveClip, removeClip, download } from "./storage";
import { clock, stamp, type Settings, type Entry } from "./learning";
export function ClipView({
  clip,
  refresh,
}: {
  clip: Clip;
  refresh?: () => void;
}) {
  const [src, setSrc] = useState(""),
    [text, setText] = useState(clip.text),
    [fillers, setFillers] = useState(clip.fillers),
    [msg, setMsg] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(clip.blob);
    setSrc(u);
    return () => URL.revokeObjectURL(u);
  }, [clip.blob]);
  const a = clip.metrics,
    x = lexical(text, a?.total ?? 0);
  return (
    <section>
      <b>{clip.title}</b>
      <br />
      <small>
        {stamp(clip.time)} · {clip.group} · {clip.level}/10
      </small>
      <audio controls src={src} className="my-3 w-full" />
      <div className="actions">
        <button
          onClick={() =>
            download(
              clip.blob,
              "MindForge-" +
                clip.time +
                "." +
                (clip.blob.type.includes("mp4")
                  ? "m4a"
                  : clip.blob.type.includes("ogg")
                    ? "ogg"
                    : "webm"),
            )
          }
        >
          <Download />
          Экспорт
        </button>
        {refresh && (
          <button
            onClick={async () => {
              if (confirm("Удалить эту запись и расшифровку?")) {
                await removeClip(clip);
                refresh();
              }
            }}
          >
            <Trash2 />
            Удалить
          </button>
        )}
      </div>
      {a ? (
        <>
          <p>
            Запись {a.total.toFixed(1)} с · звук выше порога ≈{" "}
            {a.active.toFixed(1)} с · до звука{" "}
            {a.start === null ? "—" : a.start.toFixed(2) + " с"}
          </p>
          <svg
            viewBox="0 0 300 38"
            aria-label="Пиковая громкость по полсекунды"
            className="wave"
          >
            {a.envelope.map((v, i) => (
              <rect
                key={i}
                x={(i * 300) / a.envelope.length}
                width={260 / a.envelope.length}
                y={38 - Math.min(38, v * 2)}
                height={Math.min(38, v * 2)}
                fill="currentColor"
              />
            ))}
          </svg>
          <small>
            Паузы от 0,35 с: {a.pauses.length} · всего{" "}
            {a.pauses.reduce((s, n) => s + n, 0).toFixed(1)} с.{" "}
            {a.pitch
              ? "Основной тон, 10–90%: ≈ " + a.pitch.join("–") + " Гц."
              : ""}{" "}
            Шум и тишина влияют на оценку. Это не оценка качества речи.
          </small>
        </>
      ) : (
        <p>Акустические метрики недоступны.</p>
      )}
      <details>
        <summary>Расшифровка и словарь</summary>
        <textarea
          placeholder="Введите или поправьте текст вручную"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setFillers([]);
            setMsg("");
          }}
        />
        {x.count > 0 && (
          <>
            <p>
              {x.count} слов {a ? "· ≈ " + x.wpm + " слов/мин" : ""} · разных
              форм в первых 50: {x.unique ?? "мало слов"}
            </p>
            <p>
              Повторы:{" "}
              {x.repeats.map(([w, n]) => w + " × " + n).join(", ") || "нет"}
            </p>
            {x.possible.length > 0 && (
              <p>
                Отметьте лишь лишние слова по контексту. Подтверждено на 100
                слов: {((fillers.length * 100) / x.count).toFixed(1)}
              </p>
            )}
            {x.possible.map((p, i) => (
              <label className="check" key={i}>
                <input
                  type="checkbox"
                  checked={fillers.includes(i)}
                  onChange={() =>
                    setFillers(
                      fillers.includes(i)
                        ? fillers.filter((j) => j !== i)
                        : [...fillers, i],
                    )
                  }
                />{" "}
                …{p}…
              </label>
            ))}
          </>
        )}
        <button
          onClick={async () => {
            try {
              if (!(await clips()).some((c) => c.time === clip.time))
                throw Error();
              await saveClip({ ...clip, text, fillers });
              setMsg("Сохранено");
              refresh?.();
            } catch {
              setMsg("Ошибка записи");
            }
          }}
        >
          Сохранить текст
        </button>
        {msg}
      </details>
    </section>
  );
}
export function Diary() {
  const [list, setList] = useState<Clip[]>([]),
    [ids, setIds] = useState<number[]>([]),
    [msg, setMsg] = useState("");
  const refresh = () => {
    clips()
      .then(setList)
      .catch(() => setMsg("Хранилище недоступно"));
  };
  useEffect(refresh, []);
  return (
    <>
      <p>
        Выберите до двух записей для сравнения. Использовано{" "}
        {(list.reduce((s, c) => s + c.blob.size, 0) / 1048576).toFixed(1)} МБ.
      </p>
      {msg}
      <div className="grid md:grid-cols-2 gap-3">
        {list
          .filter((c) => ids.includes(c.time))
          .map((c) => (
            <ClipView key={c.time} clip={c} refresh={refresh} />
          ))}
      </div>
      {!list.length &&
        "Записей пока нет. Включите микрофон в речевом упражнении."}
      {list.map((c) => (
        <button
          key={c.time}
          className={"row " + (ids.includes(c.time) ? "active" : "")}
          onClick={() =>
            setIds(
              ids.includes(c.time)
                ? ids.filter((i) => i !== c.time)
                : [...ids.slice(-1), c.time],
            )
          }
        >
          <span>
            {c.title}
            <small className="block">
              {stamp(c.time)} · {c.group}
            </small>
          </span>
          {ids.includes(c.time) ? "Убрать" : "Слушать"}
        </button>
      ))}
    </>
  );
}
type Recognition = {
  start: () => void;
  stop: () => void;
  lang: string;
  continuous: boolean;
  onresult: (e: any) => void;
  onerror: () => void;
};
const Speech =
  (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
export function Recorder({
  entry,
  settings,
  onTick,
  forceDelay = 0,
  onStart,
  onEnd,
  onPause,
}: {
  entry: Entry;
  settings: Settings;
  onTick: (s: number, d: number) => void;
  forceDelay?: number;
  onStart: () => void;
  onEnd: () => void;
  onPause: (paused: boolean) => void;
}) {
  const [phase, setPhase] = useState("idle"),
    [prep, setPrep] = useState(settings.prep),
    [duration, setDuration] = useState(settings.length),
    [sec, setSec] = useState(0),
    [consent, setConsent] = useState(false),
    [msg, setMsg] = useState(""),
    [clip, setClip] = useState<Clip>();
  const allowed = useRef(false);
  const recorder = useRef<MediaRecorder | undefined>(undefined),
    stream = useRef<MediaStream | undefined>(undefined),
    recognition = useRef<Recognition | undefined>(undefined),
    alive = useRef(true),
    elapsed = useRef(0),
    base = useRef(0),
    transcript = useRef("");
  function close() {
    stream.current?.getTracks().forEach((t) => t.stop());
    try {
      recognition.current?.stop();
    } catch {}
  }
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      close();
    };
  }, []);
  function stop() {
    if (recorder.current && recorder.current.state !== "inactive") {
      setPhase("saving");
      recorder.current.stop();
    } else {
      setPhase("done");
      onEnd();
    }
    close();
  }
  function begin() {
    const r = recorder.current;
    if (r) {
      r.start();
      if (allowed.current && Speech) {
        try {
          const st: Recognition = new Speech();
          recognition.current = st;
          st.lang = "ru-RU";
          st.continuous = true;
          st.onresult = (e) => {
            for (let i = e.resultIndex; i < e.results.length; i++)
              if (e.results[i].isFinal)
                transcript.current += e.results[i][0].transcript + " ";
          };
          st.onerror = () =>
            setMsg("Распознавание недоступно. Текст можно ввести вручную.");
          st.start();
        } catch {
          setMsg("Доступна только запись");
        }
      }
    }
    elapsed.current = 0;
    base.current = performance.now();
    setPhase("talk");
    setSec(0);
    onStart();
  }
  async function start(mic: boolean) {
    allowed.current = mic && consent;
    recognition.current = undefined;
    setMsg("");
    setClip(undefined);
    setConsent(false);
    transcript.current = "";
    recorder.current = undefined;
    setPhase("wait");
    try {
      if (mic) {
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
          throw Error();
        const source = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        stream.current = source;
        if (!alive.current) {
          close();
          return;
        }
        const r = new MediaRecorder(source);
        r.onerror = () => {
          setMsg("Запись прервана устройством.");
          close();
          onEnd();
          setPhase("idle");
        };
        recorder.current = r;
        const chunks: Blob[] = [];
        r.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        r.onstop = async () => {
          close();
          if (!alive.current) return;
          const blob = new Blob(chunks, {
            type: r.mimeType || chunks[0]?.type || "audio/webm",
          });
          if (!blob.size) {
            onEnd();
            setMsg("Пустая запись. Попробуйте ещё раз.");
            setPhase("done");
            return;
          }
          let metrics;
          try {
            const ctx = new AudioContext();
            try {
              const data = await ctx.decodeAudioData(await blob.arrayBuffer());
              metrics = signal(data.getChannelData(0), data.sampleRate);
            } finally {
              await ctx.close();
            }
          } catch {}
          const c: Clip = {
            id: entry.id,
            group: entry.group,
            level: entry.level,
            title: entry.title,
            time: Date.now(),
            blob,
            text: transcript.current,
            fillers: [],
            metrics,
          };
          setClip(c);
          try {
            const usage = await navigator.storage?.estimate?.();
            if (
              (await clips()).reduce((s, c) => s + c.blob.size, blob.size) >
                settings.limit * 1048576 ||
              (usage?.quota ?? Infinity) - (usage?.usage ?? 0) < blob.size
            )
              throw Error();
            await saveClip(c);
            setMsg("Запись сохранена в аудиодневнике.");
          } catch {
            setMsg(
              "Не удалось сохранить запись. Проверьте лимит и свободное место. Экспортируйте аудио перед выходом.",
            );
          } finally {
            setPhase("done");
            onEnd();
          }
        };
      }
      const delay = settings.timers ? Math.max(forceDelay, prep) : 0;
      if (delay) {
        setSec(delay);
        base.current = performance.now() + delay * 1000;
        setPhase("prep");
      } else begin();
    } catch {
      close();
      recorder.current = undefined;
      setPhase("idle");
      setMsg(
        "Микрофон недоступен. Проверьте разрешение, HTTPS или localhost. Можно заниматься без записи.",
      );
    }
  }
  useEffect(() => {
    if (phase !== "prep" && phase !== "talk") return;
    const timer = setInterval(() => {
      if (phase === "prep") {
        const left = Math.ceil((base.current - performance.now()) / 1000);
        if (left <= 0) {
          try {
            begin();
          } catch {
            close();
            setPhase("idle");
            setMsg("Не удалось начать запись. Попробуйте без микрофона.");
          }
        } else setSec(left);
        return;
      }
      const v = Math.floor(
        (elapsed.current + performance.now() - base.current) / 1000,
      );
      setSec(v);
      onTick(v, duration);
      if (settings.timers && v >= duration) stop();
    }, 200);
    return () => clearInterval(timer);
  });
  return (
    <div className="studio">
      <div className="actions">
        {["idle", "done"].includes(phase) && (
          <>
            {settings.timers && (
              <>
                <label>
                  Подготовка{" "}
                  <select
                    value={prep}
                    onChange={(e) => setPrep(+e.target.value)}
                  >
                    {[0, 5, 15, 30].map((v) => (
                      <option key={v} value={v}>
                        {v} с
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Ответ{" "}
                  <select
                    value={duration}
                    onChange={(e) => setDuration(+e.target.value)}
                  >
                    {[30, 60, 120, 180, 300].map((v) => (
                      <option key={v} value={v}>
                        {clock(v)}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {Speech && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={() => setConsent(!consent)}
                />{" "}
                Разрешаю браузеру распознавать речь для этой записи. Звук может
                передаваться внешнему сервису.
              </label>
            )}
            <button className="primary" onClick={() => start(true)}>
              <Mic />
              {clip ? "Записать ещё раз" : "Начать с микрофоном"}
            </button>
            <button onClick={() => start(false)}>Без записи</button>
          </>
        )}
        {phase === "wait" && "Ожидаем разрешения…"}
        {phase === "saving" && "Сохраняем…"}
        {["prep", "talk", "paused"].includes(phase) && (
          <>
            <b>
              {phase === "prep"
                ? "Подготовка"
                : phase === "paused"
                  ? "Пауза"
                  : recorder.current
                    ? "● Запись"
                    : "Говорите"}{" "}
              {settings.timers &&
                clock(phase === "prep" ? sec : Math.max(0, duration - sec))}
            </b>
            {phase !== "prep" && (
              <button
                onClick={() => {
                  if (phase === "talk") {
                    elapsed.current += performance.now() - base.current;
                    recorder.current?.pause();
                    onPause(true);
                    try {
                      recognition.current?.stop();
                    } catch {}
                    setPhase("paused");
                  } else {
                    base.current = performance.now();
                    recorder.current?.resume();
                    onPause(false);
                    try {
                      recognition.current?.start();
                    } catch {}
                    setPhase("talk");
                  }
                }}
              >
                {phase === "talk" ? (
                  <>
                    <Pause />
                    Пауза
                  </>
                ) : (
                  <>
                    <Play />
                    Продолжить
                  </>
                )}
              </button>
            )}
            <button
              onClick={() => {
                if (phase === "prep") {
                  close();
                  setPhase("idle");
                } else stop();
              }}
            >
              <Square />
              {phase === "prep" ? "Отменить" : "Завершить ответ"}
            </button>
          </>
        )}
      </div>
      {msg && <p role="status">{msg}</p>}
      {clip && <ClipView key={clip.time} clip={clip} />}
    </div>
  );
}

export function signal(samples: Float32Array, rate: number) {
  const size = Math.round(rate * 0.05),
    levels: number[] = [],
    tones: number[] = [];
  for (let i = 0; i + size <= samples.length; i += size) {
    let power = 0;
    for (let j = 0; j < size; j++) power += samples[i + j] ** 2;
    levels.push(Math.sqrt(power / size));
  }
  const sorted = [...levels].sort((a, b) => a - b);
  const gate = Math.max(
    0.008,
    Math.min(
      (sorted[Math.floor(sorted.length * 0.15)] || 0) * 2.8,
      (sorted[Math.floor(sorted.length * 0.9)] || 0) * 0.35,
    ),
  );
  let active = 0,
    first = -1,
    gap = 0;
  const pauses: number[] = [];
  levels.forEach((v, i) => {
    if (v < gate) {
      gap++;
      return;
    }
    if (first < 0) first = i;
    else if (gap >= 7) pauses.push(gap / 20);
    gap = 0;
    active++;
    // Нормированная автокорреляция, прореживание примерно до 8 кГц
    if (i % 4 !== 0) return;
    const step = Math.max(1, Math.floor(rate / 8000)),
      start = i * size;
    let best = 0.78,
      tone = 0;
    for (let lag = Math.floor(rate / 360); lag < rate / 75; lag += step) {
      let xy = 0,
        xx = 0,
        yy = 0;
      for (let j = start; j < start + size - lag; j += step) {
        const x = samples[j],
          y = samples[j + lag];
        xy += x * y;
        xx += x * x;
        yy += y * y;
      }
      const corr = xy / Math.sqrt(xx * yy);
      if (corr > best) {
        best = corr;
        tone = rate / lag;
      }
      if (tone && corr < best - 0.04) break;
    }
    if (tone) tones.push(tone);
  });
  tones.sort((a, b) => a - b);
  const q = (p: number) => Math.round(tones[Math.floor(tones.length * p)]);
  const envelope: number[] = [];
  for (let i = 0; i < levels.length; i += 10)
    envelope.push(Math.round(100 * Math.max(...levels.slice(i, i + 10))));
  return {
    total: samples.length / rate,
    active: active / 20,
    start: first < 0 ? null : first / 20,
    pauses,
    envelope,
    pitch:
      tones.length >= 12 && tones.length >= active / 10 && q(0.9) < 2 * q(0.1)
        ? [q(0.1), q(0.9)]
        : null,
  };
}
export function lexical(text: string, seconds: number) {
  const words = text.toLocaleLowerCase("ru").match(/[\p{L}’-]+/gu) ?? [];
  const freq = new Map<string, number>();
  for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1);
  const repeats = [...freq]
    .filter(([, n]) => n > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7);
  const possible = [
    ...text.matchAll(
      /(?<!\p{L})(ну|вот|значит|как бы|типа|короче|это самое|в общем)(?!\p{L})/giu,
    ),
  ].map((m) =>
    text.slice(Math.max(0, m.index! - 32), m.index! + m[0].length + 32),
  );
  return {
    count: words.length,
    wpm: seconds ? Math.round((words.length * 60) / seconds) : 0,
    repeats,
    possible,
    unique: words.length >= 50 ? new Set(words.slice(0, 50)).size : null,
  };
}
export type Clip = {
  id: string;
  title: string;
  group: string;
  level: number;
  time: number;
  blob: Blob;
  text: string;
  fillers: number[];
  metrics?: ReturnType<typeof signal>;
};

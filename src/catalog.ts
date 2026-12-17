import type { Task } from "./game";
import { speechPack, modes, type Speech } from "./speech";
import ru from "./content/ru.json";
import { engines, cities, labs, families } from "./engines";
import { graphs, cases, dataSets } from "./scenarios";
import type { Entry } from "./learning";
import { principleById } from "./principles";
export const cats = [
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
export type Item = Entry & {
  task?: Task;
  speech?: Speech;
  lab?: number;
  index?: number;
  bridge?: string;
  base?: Item;
};
export const classic = Object.values(
  import.meta.glob<Task[]>("./*.json", { eager: true, import: "default" }),
)
  .flat()
  .sort((a, b) => a.category - b.category);
export const speeches = speechPack(ru);
export const basics: Item[] = classic.map((task) => ({
  task,
  id: task.id,
  title: task.title,
  level: task.level,
  group: cats[task.category],
  principle: principleById.get(task.id) ?? cats[task.category],
  minutes: task.kind === "case" ? 8 : task.kind === "essay" ? 5 : 3,
  profile: "analysis",
}));
export const labsList: Item[] = engines.flatMap((group, lab) =>
  Array.from({ length: 10 }, (_, index) => ({
    id: "lab-" + lab + "-" + index,
    profile: "analysis" as const,
    level: index + 1,
    minutes: [5, 8, 6, 5, 20, 12][lab],
    title: [
      families[index],
      labs[index][0],
      graphs[index][0],
      dataSets[index][0],
      cases[index][0],
      cities[index][0],
    ][lab],
    group,
    lab,
    index,
    principle: principleById.get("lab-" + lab + "-" + index) ?? group,
  })),
);
export const speaking: Item[] = speeches.map((s) => ({
  speech: s,
  id: "ru-" + s.mode + "-" + s.index,
  group: modes[s.mode],
  title: s.title,
  profile: "speech",
  level:
    s.mode === 2
      ? Math.min(10, Math.max(1, Math.round((s.passage!.length - 110) / 20)))
      : [
          3, 5, 6, 2, 5, 4, 7, 4, 2, 6, 5, 7, 5, 6, 3, 8, 6, 8, 4, 7, 9, 8, 9,
          7, 10,
        ][s.index],
  minutes: [3, 5, 4, 4, 5, 4, 5, 7, 3, 4, 3][s.mode],
  principle: modes[s.mode],
}));
const briefs = [
  [
    "0-1",
    "Объясните на другом примере, почему обратное утверждение не следует из условия.",
  ],
  [
    "0-7",
    "Представьте суду только исключённую версию. Отделите её от недоказанных.",
  ],
  ["0-9", "Объясните скептику, почему две другие карточки не стоит проверять."],
  ["0-13", "Разыграйте проверку двух предположений от лица рассказчика."],
  [
    "1-2",
    "Объясните последовательность путей слушателю без формул, двигаясь от последнего шага.",
  ],
  [
    "1-8",
    "Обоснуйте вычитание запрещённых маршрутов, не используя слово «комбинаторика».",
  ],
  ["1-12", "Убедите владельца участка, что найден именно максимум."],
  ["1-14", "Расскажите, как увидеть спрятанную пятёрку, на меньшем числе."],
  ["3-1", "Объясните разницу между «хотя бы один» и «первый»."],
  ["3-4", "Сообщите результат контроля руководителю, назвав оба знаменателя."],
  [
    "4-1",
    "Проведите короткий брифинг для владельца кафе: факты, версия, проверка.",
  ],
  ["4-7", "Защитите вывод перед диспетчером и предложите контрольный замер."],
  [
    "4-14",
    "Расскажите редактору, почему показатель потерял смысл. Не преувеличивайте вывод.",
  ],
  ["5-4", "Объясните без записей, как отбор создаёт ложную связь."],
  ["5-14", "Защитите дизайн проверки перед студентом ниже порога."],
  ["6-2", "Перескажите петлю задержки своими словами и назовите рычаг."],
  ["7-4", "Продайте решение о тесте директору и назовите предел цены."],
  [
    "8-18",
    "Сформулируйте сильное возражение и честный ответ автора исследования.",
  ],
  [
    "9-7",
    "Опишите динамику с графика и назовите разницу между уровнем и приростом.",
  ],
  ["9-14", "Переведите распределение в обещание клиенту с оговоркой о хвосте."],
  [
    "lab-0-4",
    "Защитите выбор эксперимента с наибольшим сокращением числа моделей.",
  ],
  [
    "lab-1-1",
    "Расскажите, как проверить взаимодействие факторов без специальной терминологии.",
  ],
  ["lab-1-4", "Объясните коллеге, чем контрольная проба сильнее повторения."],
  ["lab-2-1", "Восстановите без схемы оба пути к кислороду."],
  [
    "lab-2-7",
    "Опишите усиливающую петлю в обратном направлении изменения показателей.",
  ],
  ["lab-3-0", "Покажите устно, как состав групп переворачивает ранжирование."],
  ["lab-3-4", "Озвучьте частоту ошибок без смешения условных вероятностей."],
  [
    "lab-4-0",
    "Представьте совету план проверки альтернативного объяснения убытка.",
  ],
  ["lab-5-0", "Доложите жителям, какой ценой вы обеспечивали текущий спрос."],
  [
    "lab-5-2",
    "Объясните инвестору, какой ход стоило заменить и что потеряли бы взамен.",
  ],
];
export const hybrids: Item[] = briefs.map(([id, bridge]) => {
  const base = [...basics, ...labsList].find((e) => e.id === id)!;
  return {
    ...base,
    id: "hy-" + id,
    base,
    bridge,
    profile: "hybrid",
    group: "Гибрид · " + base.group,
    minutes: base.minutes + 3,
  };
});
export const catalog = [...basics, ...labsList, ...speaking, ...hybrids];
export const lookup = new Map(catalog.map((e) => [e.id, e]));

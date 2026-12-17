import { test, expect } from "@playwright/test";
test.use({
  channel: "chrome",
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  },
});
test("Локальный тренажёр и офлайн", async ({ page, context }) => {
  await page.goto("http://localhost:4173");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await expect(page.locator(".card")).toHaveCount(10);
  await page.screenshot({ path: "test-results/home.png" });
  await page.setViewportSize({ width: 375, height: 812 });
  const navigate = async (name: string) => {
    await page.getByTitle("Меню").click();
    await page.locator("aside").getByTitle(name).click();
  };
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".card")).toHaveCount(10);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await page.locator(".card").nth(1).click();
  await page.getByText("Встреча поездов").click();
  await page.getByPlaceholder("Числовой ответ").fill("3");
  await page.getByText("Проверить", { exact: true }).click();
  await page.reload();
  await navigate("Повторение");
  await page.locator(".row").click();
  await page.getByPlaceholder("Числовой ответ").fill("2");
  await page.getByText("Проверить", { exact: true }).click();
  await expect(page.locator("main")).toContainText("Верно!");
  await navigate("Главная");
  await page.locator(".card").nth(4).click();
  await page.getByText("Исчезнувшая выручка").click();
  for (const i of [0, 2, 3]) await page.locator(".option").nth(i).click();
  await expect(page.locator(".option").nth(1)).toBeDisabled();
  await page.getByText("Сбой выгрузки", { exact: true }).click();
  await page
    .locator("textarea:visible")
    .fill(
      "Чеки и банк в норме, вторая касса не синхронизирована. Повторить выгрузку для проверки.",
    );
  await page.getByText("Сравнить с разбором").click();
  for (const c of await page.getByRole("checkbox").all()) await c.check();
  await page.getByText("Сохранить самооценку").click();
  await expect(page.locator("main")).toContainText("Верно!");
  await navigate("Сменить тему");
  await page.reload();
  await expect(page.locator(".shell")).toHaveClass(/dark/);
  await navigate("История");
  await expect(page.locator("details")).toHaveCount(3);
  await navigate("Главная");
  await page.locator(".card").nth(9).click();
  await page.getByText("Накопительный отчёт").click();
  await expect(page.locator("figure svg").first()).toBeVisible();
  await navigate("Главная");
  await page.locator(".card").nth(2).click();
  await page.getByText("Кофе на вокзале").click();
  await expect(page.getByText("Сравнить с разбором")).toBeDisabled();
  await page.locator("textarea:visible").fill("12000 × 0,1 × 1,1 = 1320 чашек");
  await page.getByText("Сравнить с разбором").click();
  await page.getByText("Сохранить самооценку").click();
  await expect(page.locator("main")).toContainText("Стоит повторить");
  await navigate("Статистика");
  await expect(page.locator("main")).toContainText("из 200");
});
test("Перенос принципа на незнакомый пример близкого уровня", async ({
  page,
}) => {
  await page.goto("http://localhost:4173");
  await page.locator(".card").nth(1).click();
  await page.getByText("Встреча поездов").click();
  await page.getByPlaceholder("Числовой ответ").fill("3");
  await page.getByText("Проверить", { exact: true }).click();
  await expect(page.locator("main")).toContainText(
    "Относительная скорость и общий поток",
  );
  await page.getByText("Проверить на новом примере").click();
  await expect(page.locator(".session h2")).toHaveText("Гонка по кругу");
  await expect(page.getByPlaceholder("Числовой ответ")).toHaveValue("");
});
test("Блиц: пауза, 10 вопросов и сохранение времени каждого ответа", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("http://localhost:4173");
  await page.locator("aside").getByTitle("Речевой тренажёр").click();
  await page.locator(".chips").getByText("Быстрый ответ").click();
  await page.locator(".row").first().click();
  await page.locator(".studio select").first().selectOption("0");
  await page.getByText("Без записи", { exact: true }).click();
  await page.getByRole("button", { name: "Пауза", exact: true }).click();
  await page.clock.fastForward(12000);
  await expect(page.getByText("Начал мысль", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  const questions = new Set<string>();
  for (let i = 0; i < 10; i++) {
    questions.add(await page.locator(".session h4").innerText());
    await page.getByText("Начал мысль", { exact: true }).click();
    if (i === 0) {
      const time = await page.getByText(/Ориентир старта/).innerText();
      expect(Number(time.match(/начало через ([\d.]+)/)?.[1])).toBeLessThan(10);
    }
    if (i < 9) await page.getByText("Следующий этап").click();
  }
  expect(questions.size).toBe(10);
  await page.getByText("Завершить ответ").click();
  await page.getByText("Перейти к самооценке").click();
  await page.getByText("Сохранить самооценку").click();
  await page.locator("aside").getByTitle("История").click();
  await page.locator("summary").first().click();
  for (const q of questions)
    await expect(page.locator("main")).toContainText(q + " — ");
});
test("2.0 · лаборатории и гибрид", async ({ page }) => {
  await page.goto("http://localhost:4173");
  const nav = async (t: string) => page.locator("aside").getByTitle(t).click();
  const lab = async (name: string) => {
    await nav("Симуляции");
    await page.locator(".chips").getByText(name, { exact: true }).click();
    await page.locator(".row").first().click();
  };
  await lab("Чёрный ящик");
  await page.getByLabel("Код опыта", { exact: false }).fill("0");
  await page.getByText("Испытать").click();
  await expect(page.locator("main")).toContainText("бит");
  await page.locator("fieldset select").first().selectOption("1");
  await page.getByText("Испытать").click();
  await page.getByText("1x − 2", { exact: true }).click();
  await page.getByPlaceholder("Ожидаемый выход").fill("1");
  await page
    .getByPlaceholder("Вывод, обоснование", { exact: false })
    .fill("При нуле выходит −2, при единице −1. Сдвиг −2, наклон 1.");
  await page.getByText("Показать разбор").click();
  await expect(page.locator("main")).toContainText("Модель согласуется");
  await expect(page.locator("main")).toContainText("дал бы в среднем");
  await lab("Научная лаборатория");
  await page
    .getByPlaceholder("Если изменить", { exact: false })
    .fill("Меняется линейно");
  await page.getByText("Измерить ·").click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  for (const x of ["1", "1", "2"]) {
    await page.locator("fieldset select").first().selectOption(x);
    await page.getByText("Измерить ·").click();
  }
  await page.getByPlaceholder("Ожидаемый выход").fill("31");
  await page
    .getByPlaceholder("Вывод, обоснование", { exact: false })
    .fill("Каждый шаг нагрева добавляет пять.");
  await page.getByText("Показать разбор").click();
  await expect(page.locator("main")).toContainText("Наблюдение: 31. Совпало");
  await expect(page.locator("main")).toContainText("План не проверяет вопрос");
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await page.getByText("Сохранить результат").click();
  await expect(page.locator("main")).toContainText("Стоит повторить");
  await lab("Причинный граф");
  await page.getByLabel("Следствие").selectOption("1");
  await page.getByText("Связать", { exact: true }).click();
  await expect(page.locator("svg.diagram path")).toHaveCount(2);
  await page
    .getByPlaceholder("Вывод, обоснование", { exact: false })
    .fill("Учитываю только строительство");
  await page.getByText("Показать разбор").click();
  await expect(page.locator("main")).toContainText(
    "Пропущена связь: Предложение -→ Цена",
  );
  await lab("Анализ выборок");
  await page.getByPlaceholder("Фильтр по всем столбцам").fill("лёгкие");
  await expect(page.locator("tbody tr")).toHaveCount(2);
  await page.locator("th button").last().click();
  await page.getByLabel("Показатель").selectOption("2");
  await page.getByLabel("Знаменатель").selectOption("3");
  await expect(page.locator("main")).toContainText("Успехи / Всего, %");
  await lab("Большое расследование");
  await page.locator(".option").first().click();
  await page
    .getByPlaceholder("Предварительная версия", { exact: false })
    .fill("Проверить накладные");
  await page.getByText("Зафиксировать версию").click();
  await page.getByText("Экспертиза ·", { exact: false }).click();
  await expect(page.locator("main")).toContainText("Аудит затрат");
  await lab("Симулятор");
  for (let i = 0; i < 6; i++) {
    await page
      .getByPlaceholder("От чего", { exact: false })
      .fill("Откладываю расширение");
    await page.getByText("Экономия · бесплатно", { exact: false }).click();
  }
  await page
    .getByPlaceholder("Вывод, обоснование", { exact: false })
    .fill("Дефицит нарастал");
  await page.getByText("Показать разбор").click();
  await expect(page.locator("main")).toContainText("При тех же событиях");
  await page.getByText("Что изменит один другой ход?").click();
  await page.getByLabel("Заменить ход").selectOption("1");
  await page.getByLabel("Другое решение").selectOption("1");
  await expect(page.locator("tbody tr")).toHaveCount(6);
  await nav("Гибридные тренировки");
  await expect(page.locator(".row")).toHaveCount(30);
  await page.locator(".row").first().click();
  await page.getByLabel("Уверенность").selectOption("70");
  await page.locator(".option").first().click();
  await page.getByText("Проверить", { exact: true }).click();
  await page.getByText("Перейти к устной защите").click();
  await expect(page.getByText("Устная защита", { exact: true })).toBeVisible();
  await page.locator(".studio select").first().selectOption("0");
  await page.getByText("Без записи", { exact: true }).click();
  await page.getByText("Завершить ответ").click();
  await page.getByText("Перейти к самооценке").click();
  await page.getByText("Сохранить самооценку").click();
  await nav("История");
  await expect(page.locator("details")).toHaveCount(3);
  await page.locator("summary").first().click();
  await expect(page.locator("details").first()).toContainText(
    "Просто повторить ответ вместо объяснения механизма",
  );
});
test("Лаборатория: сравнение факторов и восстановление разбора", async ({
  page,
}) => {
  await page.goto("http://localhost:4173");
  await page.locator("aside").getByTitle("Симуляции").click();
  await page.locator(".chips").getByText("Научная лаборатория").click();
  await page.locator(".row").first().click();
  await page.setViewportSize({ width: 375, height: 812 });
  await page
    .getByPlaceholder("Если изменить", { exact: false })
    .fill("Эффект нагрева постоянен");
  for (const [x, y] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [0, 0],
  ]) {
    await page.getByLabel("Нагрев").selectOption(String(x));
    await page.getByLabel("Примесь").selectOption(String(y));
    await page.getByText("Измерить ·").click();
  }
  await expect(page.locator("main")).toContainText("✓ Проверка вопроса");
  await page.getByPlaceholder("Ожидаемый выход").fill("31");
  await page
    .getByPlaceholder("Вывод, обоснование", { exact: false })
    .fill("В обоих случаях +5, за пределами диапазона не проверено.");
  await page.getByText("Показать разбор").click();
  await expect(page.locator("main")).toContainText("№3 → №4: Δ отклика +5");
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await page.getByText("Сохранить результат").click();
  await expect(page.locator("main")).toContainText("Зачтено");
  await page.reload();
  await page.getByTitle("Меню").click();
  await page.locator("aside").getByTitle("История").click();
  await page.locator("summary").first().click();
  await expect(page.locator("main")).toContainText("№3 → №4: Δ отклика +5");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
});
test("2.0 · отказ в микрофоне, диалог и контроль", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => {
          throw new Error("Отказ");
        },
      },
    });
  });
  await page.goto("http://localhost:4173");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".portal").first().click();
  await expect(page.locator(".row")).toHaveCount(275);
  await page.locator(".chips").getByText("Диалог", { exact: true }).click();
  await expect(page.locator(".row")).toHaveCount(25);
  await page.locator(".row").first().click();
  await page.getByText("Начать с микрофоном").click();
  await expect(page.getByRole("status")).toContainText("Микрофон недоступен");
  await page.locator(".studio select").first().selectOption("0");
  await page.getByText("Без записи", { exact: true }).click();
  await page.getByText("Уточнить ситуацию").click();
  await expect(page.locator("main")).toContainText("книжного клуба");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.getByText("Завершить ответ").click();
  await page.getByText("← Назад").click();
  await page.getByText("Контроль", { exact: true }).click();
  await expect(page.locator(".session")).toBeVisible();
  await expect(page.getByText("Подсказка −3 XP")).toHaveCount(0);
});
test.describe("Тестовое аудиоустройство", () => {
  test("запись, пауза, экспорт, удаление и восстановление", async ({
    page,
  }) => {
    await page.goto("http://localhost:4173");
    const nav = async (t: string) =>
      page.locator("aside").getByTitle(t).click();
    await nav("Речевой тренажёр");
    await page.locator(".row").first().click();
    await page.locator(".studio select").first().selectOption("0");
    await page.getByText("Начать с микрофоном").click();
    await page.getByRole("button", { name: "Пауза", exact: true }).click();
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
    await page.waitForTimeout(1200);
    await page.getByText("Завершить ответ").click();
    await expect(page.locator(".studio")).toContainText("Запись сохранена");
    await expect(page.locator(".studio")).toContainText("звук выше порога");
    await nav("Настройки");
    const download = page.waitForEvent("download");
    await page.getByText("Экспорт полной копии").click();
    const path = await (await download).path();
    await nav("Аудиодневник");
    await page.locator(".row").first().click();
    await page.locator("audio").evaluate((a: HTMLAudioElement) => a.play());
    page.on("dialog", (d) => d.accept());
    await page.getByText("Удалить", { exact: true }).click();
    await expect(page.locator("audio")).toHaveCount(0);
    await nav("Настройки");
    await page.locator("input[type=file]").setInputFiles(path!);
    await expect(page.locator("h1")).toHaveText("Главная");
    await nav("Аудиодневник");
    await expect(page.locator(".row")).toHaveCount(1);
  });
});
test("миграция из 1.0, интервалы и резервирование", async ({ page }) => {
  await page.goto("http://localhost:4173");
  await expect(page.locator(".card")).toHaveCount(10);
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open("keyval-store");
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction("keyval", "readwrite");
          const store = tx.objectStore("keyval");
          store.clear();
          store.put(
            [
              {
                id: "1-1",
                time: 1234567890,
                ok: true,
                xp: 27,
                note: "Старая запись",
                response: "2",
                hints: 1,
                sources: [],
              },
            ],
            "logs",
          );
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = reject;
        };
      }),
  );
  await page.reload();
  await expect(page.locator("header")).toContainText("27 XP");
  await page.locator("aside").getByTitle("История").click();
  await page.locator("summary").first().click();
  await expect(page.locator("main")).toContainText("Старая запись");
  await page.locator("aside").getByTitle("Повторение").click();
  await expect(page.locator(".row")).toHaveCount(1);
  await page.locator("aside").getByTitle("Библиотека").click();
  await expect(page.locator(".row")).toHaveCount(565);
  await page.locator("aside").getByTitle("Настройки").click();
  await page.locator("input[type=file]").setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":2,"logs":[]}'),
  });
  await expect(page.getByRole("alert")).toContainText("Ошибка восстановления");
  await page.reload();
  await expect(page.locator("header")).toContainText("27 XP");
});
test("пересказ, черновик, сравнение профилей и мобильная таблица", async ({
  page,
}) => {
  await page.goto("http://localhost:4173");
  const nav = async (t: string) => page.locator("aside").getByTitle(t).click();
  await nav("Настройки");
  await page.locator("input[type=checkbox]").uncheck();
  await nav("Речевой тренажёр");
  await page.locator(".chips").getByText("Пересказ", { exact: true }).click();
  await page.locator(".row").first().click();
  await page.getByText("Скрыть текст").click();
  await expect(page.getByText("Археологи нашли", { exact: false })).toHaveCount(
    0,
  );
  await page.getByText("Черновик", { exact: true }).click();
  await page
    .getByPlaceholder("Заметки", { exact: false })
    .fill("Слой, монета, датировка");
  await page.getByText("Без записи", { exact: true }).click();
  await page.getByText("Завершить ответ").click();
  await page.getByText("Перейти к самооценке").click();
  await expect(
    page.getByText("Археологи нашли", { exact: false }),
  ).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByRole("checkbox").nth(i).check();
  await page.getByText("Сохранить самооценку").click();
  await expect(page.locator("main")).toContainText("Зачтено");
  await nav("Речевой тренажёр");
  await page.getByText("Речевой профиль").click();
  await expect(page.locator(".metrics")).toContainText("100%");
  await nav("Главная");
  await page.setViewportSize({ width: 360, height: 780 });
  await page.locator(".card").last().click();
  await page.getByRole("button", { name: /^Два филиала/ }).click();
  await expect(page.locator("table tr")).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});

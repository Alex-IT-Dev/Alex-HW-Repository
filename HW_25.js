// ## HW-25-TEXT
// Главная цель этого задания — сделать код программы понятнее и аккуратнее.
// Сейчас функция `runFridgeApp` перегружена: она сама ищет элементы в массиве,
//  вручную перезаписывает данные, сама читает и сохраняет файлы.
// При этом в самом начале файла у вас уже написаны отличные функции-помощники,
//  которые пока почти не используются.

// Ваша задача — провести рефакторинг и переписать основную функцию так,
//  чтобы она поручала всю черновую работу этим готовым вспомогательным инструментам.

// **Что именно нужно сделать:**

// ***Передать работу с массивом помощникам.** Внутри цикла `while` вы сейчас вручную
//  ищете индекс продукта и меняете массив. Замените эту логику на вызовы функций
//  `removeProduct` и `addOrUpdateProduct`. При необходимости немного доработайте `addOrUpdateProduct`,
//  чтобы она умела обновлять не только количество, но также цену и срок годности.

// ***Использовать готовые функции для файлов.** В конце программы замените прямые
//  вызовы `writeFile` на готовую утилиту `writeToJsonFile`. А вместо цепочки из `readFile`
//  и `JSON.parse` задействуйте функции `readFromJsonFile` и `displayFileJsonContents`.

// ***Убрать дублирование вывода.** В самом конце кода вы снова перебираете массив через
//  `forEach`, чтобы напечатать список. Удалите этот дублирующий цикл и вместо него просто вызовите
//  `displayFridgeContents`.

// В результате функция `runFridgeApp` должна стать простой и понятной: она будет отвечать только
//  за общение с пользователем (задавать вопросы и получать ответы), а все операции с файлами и
//  структурой данных уполномочены делать соответствующие вспомогательные функции.



import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { writeFile, readFile } from "node:fs/promises";
import path from "node:path";

async function writeToJsonFile(filePath, data) {
  await writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

async function appendToJsonFile(filePath, data) {
  const fileData = await readFile(filePath, "utf-8");
  const existingData = JSON.parse(fileData);
  const updatedData = [...existingData, ...data];
  await writeToJsonFile(filePath, updatedData);
}

async function readFromJsonFile(filePath) {
  const fileData = await readFile(filePath, "utf-8");
  return JSON.parse(fileData);
}

async function loadFridgeFromFile(filePath) {
  try {
    const data = await readFromJsonFile(filePath);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    if (error.code === "ENOENT") {
      return []; // Файл ещё не существует — начинаем с пустого списка
    }
    console.error(`Не удалось загрузить данные из "${filePath}":`, error.message);
    return [];
  }
}

function isValidDate(dateString) {
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!datePattern.test(dateString)) {
    return false;
  }

  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function addOrUpdateProduct(fridge, name, count, price, expDate) {
  const idx = fridge.findIndex((product) => product.name === name);
  if (idx !== -1) {
    fridge[idx].count += count;
    fridge[idx].price = price;
    fridge[idx].expDate = expDate;
    return true;
  } else {
    fridge.push({ name, count, price, expDate });
    return false;
  }
}

function removeProduct(fridge, name) {
  const idx = fridge.findIndex((product) => product.name === name);
  if (idx !== -1) {
    fridge.splice(idx, 1);
    return true;
  }
  return false;
}

function displayFridgeContents(fridge) {
  console.log("=== Содержимое холодильника ===");
  if (fridge.length === 0) {
    console.log("Холодильник пуст.");
    return;
  }

  fridge.forEach((product, index) => {
    console.log(
      `${index + 1}. ${product.name}: ${product.count}, ${product.price} $, expDate: ${product.expDate}`,
    );
  });
}

async function displayFileJsonContents(filePath) {
  const fileData = await readFile(filePath, "utf-8");
  console.log("Данные из файла:", fileData);
}

async function runFridgeApp(fileName, stopWords) {
  const rl = readline.createInterface({ input, output });
  const filePath = path.resolve(fileName);
  const fridge = await loadFridgeFromFile(filePath);
  let hasChanges = false;

  console.log("Программа для учета продуктов в холодильнике.");

  if (fridge.length > 0) {
    console.log(`Загружено продуктов из "${fileName}": ${fridge.length}`);
    displayFridgeContents(fridge);
  } else {
    console.log("Холодильник пока пуст. Начинаем новый список.");
  }

  console.log(
    "Введите продукты в холодильнике. Для завершения введите:",
    stopWords.join(", "),
    "(без учёта регистра).",
  );

  while (true) {
    const name = await rl.question("Введите наименование продукта: ");
    const trimmedName = name.trim();

    if (stopWords.includes(trimmedName.toLowerCase())) {
      break;
    }

    if (trimmedName === "") {
      console.log(
        "Наименование продукта не может быть пустым. Попробуйте снова.",
      );
      continue;
    }

    const countInput = await rl.question(
      `Введите количество продукта "${trimmedName}": `,
    );
    const count = +countInput.trim();

    if (Number.isNaN(count)) {
      console.log("Количество введено некорректно. Попробуйте снова.");
      continue;
    }

    // При count === 0 сразу удаляем продукт, не запрашивая цену и срок годности
    if (count === 0) {
      const isRemoved = removeProduct(fridge, trimmedName);
      if (isRemoved) {
        hasChanges = true;
        console.log(`Продукт "${trimmedName}" удалён из списка.`);
      } else {
        console.log(`Продукт "${trimmedName}" не найден в списке.`);
      }
      console.log("Текущий список продуктов:");
      console.table(fridge);
      continue;
    }

    const priceInput = await rl.question(
      `Введите цену продукта "${trimmedName}": `,
    );
    const price = +priceInput.trim();

    if (Number.isNaN(price)) {
      console.log("Цена введена некорректно. Попробуйте снова.");
      continue;
    }

    const expDateInput = await rl.question(
      `Введите срок годности продукта "${trimmedName}" (YYYY-MM-DD): `,
    );
    const expDate = expDateInput.trim();

    if (!isValidDate(expDate)) {
      console.log(
        "Некорректная дата. Используйте существующую дату в формате YYYY-MM-DD (например, 2026-12-31).",
      );
      continue;
    }

    const isUpdated = addOrUpdateProduct(
      fridge,
      trimmedName,
      count,
      price,
      expDate,
    );
    hasChanges = true;

    if (isUpdated) {
      console.log(`Данные продукта "${trimmedName}" обновлены.`);
    } else {
      console.log(`Продукт "${trimmedName}" добавлен в список.`);
    }

    console.log("Текущий список продуктов:");
    console.table(fridge);
  }

  rl.close();

  if (fridge.length > 0 || hasChanges) {
    try {
      await writeToJsonFile(filePath, fridge);
      console.log(`Данные о продуктах сохранены в файл: ${filePath}`);

      console.log("Считываем данные из файла...");
      await displayFileJsonContents(filePath);

      const savedProducts = await readFromJsonFile(filePath);
      console.log("Данные из файла (объект):", savedProducts);

      displayFridgeContents(savedProducts);
      console.table(savedProducts);
    } catch (error) {
      console.error("Ошибка при работе с файлом:", error.message);
    }
  } else {
    console.log("Список продуктов пуст. Данные не были сохранены.");
  }
}

const fileName = "fridge.json";
const stopWords = ["exit", "выход", "стоп", "stop"];
runFridgeApp(fileName, stopWords);
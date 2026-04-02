const { Given, When, Then, Before, After, setDefaultTimeout } = require('cucumber');
const { expect } = require('chai');
const puppeteer = require('puppeteer');

setDefaultTimeout(60000);

Before(async function () {
  const browser = await puppeteer.launch({ headless: false, slowMo: 50 });
  const page = await browser.newPage();
  this.browser = browser;
  this.page = page;
  await page.goto("https://qamid.tmweb.ru/client/index.php", {
    waitUntil: "networkidle2",
    timeout: 30000
  });
  await page.waitForTimeout(2000);
});

After(async function () {
  if (this.browser) {
    await this.browser.close();
  }
});

const selectDay = async (page, dayName) => {
  await page.waitForSelector('.page-nav__day');
  const days = await page.$$('.page-nav__day');
  for (let day of days) {
    const text = await page.evaluate(el => el.textContent, day);
    if (text.toLowerCase().includes(dayName.toLowerCase())) {
      await day.click();
      await page.waitForTimeout(2000);
      return;
    }
  }
  if (days.length > 0) {
    await days[0].click();
    await page.waitForTimeout(2000);
  }
};

const selectMovieAndTime = async (page) => {
  await page.waitForSelector('.movie');
  const movies = await page.$$('.movie');
  if (movies.length === 0) throw new Error("Нет фильмов");
  
  const timeLink = await movies[0].$('.movie-seances__time');
  if (!timeLink) throw new Error("Нет доступных сеансов");
  
  const timeText = await page.evaluate(el => el.textContent, timeLink);
  console.log(`Выбираем сеанс на ${timeText}`);
  
  await timeLink.click();
  await page.waitForTimeout(3000);
  await page.waitForSelector('.buying-scheme__chair', { timeout: 10000 });
  console.log("Схема зала загружена");
};

const selectFirstAvailableSeat = async (page) => {
  await page.waitForSelector('.buying-scheme__chair_standart:not(.buying-scheme__chair_taken)', { timeout: 10000 });
  const availableSeats = await page.$$('.buying-scheme__chair_standart:not(.buying-scheme__chair_taken)');
  
  if (availableSeats.length === 0) {
    throw new Error("Нет свободных мест");
  }
  
  await availableSeats[0].click();
  await page.waitForTimeout(500);
  console.log("Место выбрано");
};

const selectTwoAvailableSeats = async (page) => {
  await page.waitForSelector('.buying-scheme__chair_standart:not(.buying-scheme__chair_taken)', { timeout: 10000 });
  const availableSeats = await page.$$('.buying-scheme__chair_standart:not(.buying-scheme__chair_taken)');
  
  if (availableSeats.length < 2) {
    throw new Error("Недостаточно свободных мест");
  }
  
  await availableSeats[0].click();
  await availableSeats[1].click();
  await page.waitForTimeout(500);
  console.log("Выбрано два места");
};

const bookTicket = async (page) => {
  await page.waitForSelector('.acceptin-button', { timeout: 10000 });
  await page.click('.acceptin-button');
  console.log("Кнопка бронирования нажата");
};

const isBookingSuccessful = async (page) => {
  try {
    await page.waitForSelector('.ticket__info', { timeout: 10000 });
    console.log("Бронирование успешно!");
    return true;
  } catch {
    console.log("Бронирование не удалось");
    return false;
  }
};

// ШАГИ CUCUMBER 
Given('пользователь на главной странице кинотеатра', async function () {
  await this.page.waitForSelector('.page-nav__day');
});

Given('выбран день {string}', async function (dayName) {
  await selectDay(this.page, dayName);
});

When('пользователь выбирает первый фильм и время сеанса', async function () {
  await selectMovieAndTime(this.page);
});

When('выбирает свободное место', async function () {
  await selectFirstAvailableSeat(this.page);
});

When('выбирает два свободных места', async function () {
  await selectTwoAvailableSeats(this.page);
});

When('выбирает занятое место', async function () {
  await this.page.waitForSelector('.buying-scheme__chair_taken', { timeout: 10000 });
  await this.page.click('.buying-scheme__chair_taken');
  await this.page.waitForTimeout(500);
  console.log("Выбрано занятое место");
});

When('нажимает кнопку {string}', async function (buttonText) {
  await bookTicket(this.page);
});

Then('появляется информация о билете', async function () {
  const success = await isBookingSuccessful(this.page);
  expect(success).to.be.true;
});

Then('кнопка {string} неактивна', async function (buttonText) {
  const isDisabled = await this.page.$eval('.acceptin-button', btn => btn.disabled);
  expect(isDisabled).to.be.true;
  console.log("Кнопка заблокирована");
});

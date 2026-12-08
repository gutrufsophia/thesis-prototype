// Prints the guide to A4 with Chrome. Needs puppeteer-core (npm install puppeteer-core) and Chrome.
import puppeteer from 'puppeteer-core';
import path from 'path';
const [input, output] = process.argv.slice(2);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.goto('file://' + path.resolve(input), { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: output, printBackground: true, preferCSSPageSize: true, timeout: 0 });
await browser.close();

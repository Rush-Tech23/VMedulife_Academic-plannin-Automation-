const { chromium } = require('@playwright/test');
const fs = require('fs');
const { getOtp } = require('./utils/getOtpFromEmail');
require('dotenv').config();

module.exports = async () => {
  console.log('🔧 Running global setup...');

  // 👉 If session exists, validate it
  if (fs.existsSync('storageState.json')) {
    console.log('🔍 Checking existing session...');

    const browser = await chromium.launch();
    const context = await browser.newContext({
      storageState: 'storageState.json',
    });

    const page = await context.newPage();

    try {
      await page.goto('https://preprod.vmedulife.com/modules/myworkspace/#/');
      await page.waitForURL(/modules\/myworkspace/, { timeout: 5000 });

      console.log('✅ Existing session is valid');
      await browser.close();
      return;
    } catch (e) {
      console.log('⚠️ Session expired, re-login required');
      await browser.close();
    }
  }

  // 👉 Perform fresh login
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto('https://preprod.vmedulife.com/public/auth/#/login/dummy-data', {
  waitUntil: 'domcontentloaded',
});

  await page.getByPlaceholder('Username or Email Address')
    .fill(process.env.APP_USERNAME);

  await page.getByPlaceholder('Password')
    .fill(process.env.APP_PASSWORD);

  await page.getByRole('button', { name: /login/i }).click();

  const startTime = new Date();

  await page.waitForSelector('text=Enter One-Time Password');

  console.log('🔐 Waiting for OTP...');

  const otp = await getOtp(startTime, 10, 1000);

  const digits = otp.split('');
  const inputs = page.getByRole('textbox');

  for (let i = 0; i < digits.length; i++) {
    await inputs.nth(i).fill(digits[i]);
  }

  await page.waitForTimeout(1000);

  await page.getByRole('button', { name: /verify & login/i }).click();

  await page.waitForURL(/modules\/myworkspace/);

  // 👉 Save session
  await context.storageState({ path: 'storageState.json' });

  console.log('✅ New session saved via globalSetup');

  await browser.close();
};
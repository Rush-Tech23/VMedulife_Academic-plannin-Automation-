const { test, expect } = require('@playwright/test');
const fs = require('fs');
const { getOtp } = require('../../utils/getOtpFromEmail');
require('dotenv').config();

test.use({ storageState: undefined });

test('ensure valid session', async ({ page }) => {
  test.setTimeout(120000);

  // 👉 Step 1: Check if session file exists
  if (fs.existsSync('storageState.json')) {
    console.log('🔍 Checking existing session...');

    // load session manually
    const context = await page.context().browser().newContext({
      storageState: 'storageState.json',
    });

    const tempPage = await context.newPage();

    await tempPage.goto('https://preprod.vmedulife.com/modules/myworkspace/#/');

    try {
      // 👉 Step 2: verify login by checking URL or UI
      await tempPage.waitForURL(/modules\/myworkspace/, { timeout: 5000 });

      console.log('✅ Session is still valid');
      await context.close();
      return; // ✅ skip login
    } catch (e) {
      console.log('⚠️ Session expired, re-login required');
      await context.close();
    }
  }

  // 👉 Step 3: Perform login (same as your working code)

  await page.goto('https://preprod.vmedulife.com/public/auth/#/login/dummy-data');

  await page.getByPlaceholder('Username or Email Address')
    .fill(process.env.APP_USERNAME);

  await page.getByPlaceholder('Password')
    .fill(process.env.APP_PASSWORD);

  await page.getByRole('button', { name: /login/i }).click();

  const startTime = new Date();

  await expect(page.getByText(/Enter One-Time Password/i)).toBeVisible();

  console.log('🔐 Fetching OTP...');

  const otp = await getOtp(startTime, 10, 1000);

  const digits = otp.split('');
  const inputs = page.getByRole('textbox');

  for (let i = 0; i < digits.length; i++) {
    await inputs.nth(i).fill(digits[i]);
  }

  await page.waitForTimeout(1000);

  await page.getByRole('button', { name: /verify & login/i }).click();

  await page.waitForURL(/modules\/myworkspace/);

  // 👉 Step 4: Save new session
  await page.context().storageState({ path: 'storageState.json' });

  console.log('✅ New session saved');
});
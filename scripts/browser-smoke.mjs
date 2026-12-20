import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
try {
  await mkdir('screenshots', { recursive: true });
  await page.goto('http://localhost:5173');
  await page.getByRole('heading', { name: 'Welcome back.' }).waitFor();
  await page.screenshot({ path: 'screenshots/login-desktop.png', fullPage: true });
  await page.getByLabel('Email address').fill('demo@sweety.app');
  await page.getByLabel('Password', { exact: true }).fill('SweetyDemo123!');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await page.getByRole('heading', { name: 'Your daily check-ins' }).waitFor();
  await page.getByRole('button', { name: 'Add After lunch reading', exact: true }).click();
  await page.getByRole('button', { name: 'Save reading', exact: true }).click();
  await page.getByRole('alert').filter({ hasText: 'Please enter a glucose value.' }).waitFor();
  await page.getByLabel('Glucose value').fill('125');
  await page.getByRole('button', { name: 'Save reading', exact: true }).click();
  await page.getByRole('status').filter({ hasText: 'Reading added.' }).waitFor();
  await page.getByRole('button', { name: 'Edit After lunch reading, 125 mg/dl' }).click();
  await page.getByLabel('Glucose value').fill('128');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('status').filter({ hasText: 'Reading updated.' }).waitFor();
  await page.getByRole('button', { name: /Delete after_lunch reading/ }).click();
  await page.getByRole('button', { name: 'Delete reading', exact: true }).click();
  await page.getByRole('button', { name: 'Add After lunch reading', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Dismiss notification' }).click();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'screenshots/dashboard-desktop.png', fullPage: true });
  await page.getByRole('button', { name: 'Reports', exact: true }).click();
  await page.getByRole('heading', { name: 'Report comparison' }).waitFor();
  await page.getByRole('button', { name: 'Last month' }).click();
  await page.screenshot({ path: 'screenshots/reports-desktop.png', fullPage: true });
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await page.getByRole('heading', { name: 'All readings', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByText(/Page 2 of/).waitFor();
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await page.getByRole('heading', { name: 'Your daily check-ins' }).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    true,
    'Mobile layout overflows',
  );
  await page.screenshot({ path: 'screenshots/dashboard-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.getByRole('heading', { name: 'Welcome back.' }).waitFor();
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Full name').fill('Browser Test');
  await page.getByLabel('Email address').fill(`browser-${Date.now()}@example.com`);
  await page.getByLabel('Password', { exact: true }).fill('BrowserTest123!');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByRole('heading', { name: 'A fresh page for your readings.' }).waitFor();
  assert.deepEqual(errors, [], `Browser errors: ${errors.join(', ')}`);
  console.log(
    'Browser smoke passed: login, validation, create, edit, delete, reports, pagination, mobile overflow, logout, signup, empty state.',
  );
} finally {
  await browser.close();
}

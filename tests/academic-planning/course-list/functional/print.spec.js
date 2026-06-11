const { test, expect } = require('@playwright/test');
const { CourseListPage } = require('../../../../pages/academic-planning/CourseListPage');

test.describe.configure({ mode: 'serial' });

let browserContext;
let courseListPage;

test.beforeAll(async ({ browser }) => {
  browserContext = await browser.newContext({
    storageState: 'storageState.json',
  });
  const page = await browserContext.newPage();

  courseListPage = new CourseListPage(page);
  await courseListPage.open();
});

test.afterAll(async () => {
  await browserContext?.close();
});

test('Course List print uses current paginated grid entries', async () => {
  for (const pageSize of ['10', '25', '40', '100', '250']) {
    await test.step(`Print current page with ${pageSize} entries`, async () => {
      await prepareActiveGrid(courseListPage, pageSize);

      const printResult = await courseListPage.printCurrentGrid();

      expect(printResult.printed).toBe(true);
      expect(printResult.beforeGrid.length).toBeGreaterThan(0);
      expect(printResult.beforeGrid.length).toBeLessThanOrEqual(Number(pageSize));
      expect(printResult.capturedRows).toEqual(printResult.beforeGrid);
    });
  }
});

test('Course List print respects search and institute filter', async () => {
  await courseListPage.searchCourse('Imported Course');
  await courseListPage.selectInstitute('VMEDULIFE INSTITUTE');
  await courseListPage.selectStatus('Active');
  await courseListPage.selectEntriesPerPage('10');
  await courseListPage.waitForGridRows();

  const printResult = await courseListPage.printCurrentGrid();

  expect(printResult.printed).toBe(true);
  expect(printResult.capturedRows.length).toBeGreaterThan(0);
  expect(printResult.capturedRows).toEqual(printResult.beforeGrid);

  for (const row of printResult.capturedRows) {
    expect(row.name.toLowerCase()).toContain('imported course');
    expect(row.status.toLowerCase()).toContain('active');
  }
});

test('Course List print contains only active rows when Active status is selected', async () => {
  await prepareStatusGrid(courseListPage, 'Active');

  const printResult = await courseListPage.printCurrentGrid();

  expect(printResult.printed).toBe(true);
  expect(printResult.capturedRows.length).toBeGreaterThan(0);

  for (const row of printResult.capturedRows) {
    expect(row.status.toLowerCase()).toContain('active');
  }
});

test('Course List print contains inactive rows or valid empty state when Inactive status is selected', async () => {
  await courseListPage.searchCourse('');
  await courseListPage.selectStatus('Inactive');
  await courseListPage.selectEntriesPerPage('10');
  await courseListPage.waitForTableToSettle();

  const rowCount = await courseListPage.visibleRowCount();

  if (rowCount === 0) {
    await courseListPage.verifyNoRecordsOrEmptyGrid();
    return;
  }

  const printResult = await courseListPage.printCurrentGrid();

  expect(printResult.printed).toBe(true);
  expect(printResult.capturedRows).toHaveLength(rowCount);

  for (const row of printResult.capturedRows) {
    expect(row.status.toLowerCase()).toContain('inactive');
  }
});

test('Course List print handles no-record search result', async () => {
  const missingCourse = `missing-print-course-${Date.now()}`;

  await courseListPage.searchCourse(missingCourse);
  await courseListPage.waitForTableToSettle();
  await courseListPage.verifyNoRecordsOrEmptyGrid();

  const printResult = await courseListPage.printCurrentGrid({ timeout: 5000 });

  expect(printResult.beforeGrid).toHaveLength(0);

  if (printResult.printed) {
    expect(printResult.capturedRows).toHaveLength(0);
  }
});

test('Course List print can be triggered repeatedly without changing grid data', async () => {
  await prepareActiveGrid(courseListPage, '10');

  const firstPrint = await courseListPage.printCurrentGrid();
  const secondPrint = await courseListPage.printCurrentGrid();

  expect(firstPrint.printed).toBe(true);
  expect(secondPrint.printed).toBe(true);
  expect(firstPrint.capturedRows).toEqual(firstPrint.beforeGrid);
  expect(secondPrint.capturedRows).toEqual(firstPrint.beforeGrid);
});

test('Course List print button invokes browser print once and leaves no app dialog open', async () => {
  await prepareActiveGrid(courseListPage, '10');

  const printResult = await courseListPage.printCurrentGrid();

  expect(printResult.printed).toBe(true);
  expect(printResult.callCount).toBe(1);
  expect(printResult.capturedRows).toEqual(printResult.beforeGrid);
  await expect(courseListPage.page.locator('#modalContainer.show')).toBeHidden();
  await expect(courseListPage.printButton).toBeVisible();
});

test('Course List print for 250 visible rows completes within acceptable time', async () => {
  const maxPrintTriggerTimeMs = 10000;

  await prepareActiveGrid(courseListPage, '250');

  const startedAt = Date.now();
  const printResult = await courseListPage.printCurrentGrid({
    timeout: maxPrintTriggerTimeMs,
  });
  const elapsedMs = Date.now() - startedAt;

  expect(printResult.printed).toBe(true);
  expect(printResult.beforeGrid.length).toBeGreaterThan(0);
  expect(printResult.beforeGrid.length).toBeLessThanOrEqual(250);
  expect(printResult.capturedRows).toEqual(printResult.beforeGrid);
  expect(elapsedMs).toBeLessThan(maxPrintTriggerTimeMs);
});

async function prepareActiveGrid(courseListPage, pageSize) {
  await prepareStatusGrid(courseListPage, 'Active', pageSize);
}

async function prepareStatusGrid(courseListPage, status, pageSize = '10') {
  await courseListPage.searchCourse('');
  await courseListPage.selectStatus(status);
  await courseListPage.selectEntriesPerPage(pageSize);
  await courseListPage.waitForGridRows();
}

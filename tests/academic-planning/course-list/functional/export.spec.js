const { test, expect } = require('@playwright/test');
const { CourseListPage } = require('../../../../pages/academic-planning/CourseListPage');
const { readExportTable } = require('../helpers/course-export-file');

const EXPECTED_EXPORT_HEADERS = [
  'Sr.No.',
  'Course Index',
  'Course Code',
  'Course Name',
  'Course Credits',
  'Course Type',
  'Source',
  'Linked Institutes',
  'Course Group',
  'Learning Type',
  'Linked Semester',
  'Last Modified By',
  'Status',
];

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

test('Course List export current page validates filename, headers, row count, and first row data', async ({
}, testInfo) => {
  await prepareActiveGrid(courseListPage, '10');

  const expectedRows = await courseListPage.visibleGridData();
  const download = await courseListPage.downloadExportedEntries();
  const exportFile = await readDownloadedExport(download, testInfo, 'course-list-current');

  expect(exportFile.filename).toMatch(/^courseList\.(xls|csv|xlsx)$/i);
  expect(exportFile.table.headers).toEqual(EXPECTED_EXPORT_HEADERS);
  expect(exportFile.table.rows).toHaveLength(expectedRows.length);
  expect(exportFile.table.rows).toHaveLength(10);

  const firstGridRow = expectedRows[0];
  const firstExportRow = toExportRowObject(exportFile.table.rows[0]);

  expect(firstExportRow.courseCode).toBe(firstGridRow.code);
  expect(firstExportRow.courseName).toBe(firstGridRow.name);
  expect(firstExportRow.status.toLowerCase()).toContain('active');
});

test('Course List export current page matches every visible grid row code, name, and status', async ({
}, testInfo) => {
  await prepareActiveGrid(courseListPage, '10');

  const gridRows = await courseListPage.visibleGridData();
  const download = await courseListPage.downloadExportedEntries();
  const exportFile = await readDownloadedExport(download, testInfo, 'course-list-all-visible');
  const exportedRows = exportFile.table.rows.map(toExportRowObject);

  expect(exportedRows).toHaveLength(gridRows.length);
  expect(exportedRows).toHaveLength(10);
  expectExportRowsToMatchGridRows(exportedRows, gridRows);
});

test('Course List export exact course search downloads only the matching course row', async ({
}, testInfo) => {
  await prepareActiveGrid(courseListPage, '10');

  const [courseToSearch] = await courseListPage.visibleGridData();

  expect(courseToSearch.code).toMatch(/\S+/);

  await courseListPage.searchCourse(courseToSearch.code);
  await courseListPage.waitForGridRows();

  const gridRows = await courseListPage.visibleGridData();

  expect(gridRows.length).toBe(1);
  expect(gridRows[0].code).toBe(courseToSearch.code);

  const download = await courseListPage.downloadExportedEntries();
  const exportFile = await readDownloadedExport(download, testInfo, 'course-list-exact-search');
  const exportedRows = exportFile.table.rows.map(toExportRowObject);

  expect(exportedRows).toHaveLength(1);
  expect(exportedRows[0].courseCode).toBe(courseToSearch.code);
  expect(exportedRows[0].courseName).toBe(gridRows[0].name);
  expect(exportedRows[0].status.toLowerCase()).toContain(
    gridRows[0].status.toLowerCase(),
  );
});

test('Course List export current page respects entries-per-page values 10, 25, 40, 100, and 250', async ({
}, testInfo) => {
  for (const pageSize of ['10', '25', '40', '100', '250']) {
    await test.step(`Export current page with ${pageSize} entries`, async () => {
      await prepareActiveGrid(courseListPage, pageSize);

      const expectedCount = await courseListPage.visibleRowCount();

      expect(expectedCount).toBeGreaterThan(0);
      expect(expectedCount).toBeLessThanOrEqual(Number(pageSize));

      const download = await courseListPage.downloadExportedEntries();
      const exportFile = await readDownloadedExport(
        download,
        testInfo,
        `course-list-${pageSize}`,
      );

      expect(exportFile.table.rows).toHaveLength(expectedCount);
    });
  }
});

test('Course List export current page respects search text and institute filter', async ({
}, testInfo) => {
  await courseListPage.searchCourse('Imported Course');
  await courseListPage.selectInstitute('VMEDULIFE INSTITUTE');
  await courseListPage.selectStatus('Active');
  await courseListPage.selectEntriesPerPage('10');
  await courseListPage.waitForGridRows();

  const gridRows = await courseListPage.visibleGridData();

  expect(gridRows.length).toBeGreaterThan(0);

  const download = await courseListPage.downloadExportedEntries();
  const exportFile = await readDownloadedExport(download, testInfo, 'course-list-filtered');
  const exportedRows = exportFile.table.rows.map(toExportRowObject);

  expect(exportedRows).toHaveLength(gridRows.length);

  for (const row of exportedRows) {
    expect(row.courseName.toLowerCase()).toContain('imported course');
    expect(row.status.toLowerCase()).toContain('active');
  }
});

test('Course List export current page contains only active rows when Active status is selected', async ({
}, testInfo) => {
  await prepareStatusGrid(courseListPage, 'Active');

  const download = await courseListPage.downloadExportedEntries();
  const exportFile = await readDownloadedExport(download, testInfo, 'course-list-active');
  const exportedRows = exportFile.table.rows.map(toExportRowObject);

  expect(exportedRows.length).toBeGreaterThan(0);
  for (const row of exportedRows) {
    expect(row.status.toLowerCase()).toContain('active');
  }
});

test('Course List export current page contains inactive rows or valid empty state when Inactive status is selected', async ({
}, testInfo) => {
  await courseListPage.searchCourse('');
  await courseListPage.selectStatus('Inactive');
  await courseListPage.selectEntriesPerPage('10');
  await courseListPage.waitForTableToSettle();

  const rowCount = await courseListPage.visibleRowCount();

  if (rowCount === 0) {
    await courseListPage.verifyNoRecordsOrEmptyGrid();
    return;
  }

  const download = await courseListPage.downloadExportedEntries();
  const exportFile = await readDownloadedExport(download, testInfo, 'course-list-inactive');
  const exportedRows = exportFile.table.rows.map(toExportRowObject);

  expect(exportedRows.length).toBe(rowCount);
  for (const row of exportedRows) {
    expect(row.status.toLowerCase()).toContain('inactive');
  }
});

test('Course List export handles no-record search result without exporting stale rows', async ({
}, testInfo) => {
  const missingCourse = `missing-export-course-${Date.now()}`;

  await courseListPage.searchCourse(missingCourse);
  await courseListPage.waitForTableToSettle();
  await courseListPage.verifyNoRecordsOrEmptyGrid();

  const download = await courseListPage.tryDownloadExportedEntries(5000);

  if (!download) {
    expect(await courseListPage.visibleRowCount()).toBe(0);
    return;
  }

  const exportFile = await readDownloadedExport(
    download,
    testInfo,
    'course-list-no-record',
    { allowEmpty: true },
  );

  expect(exportFile.table.rows).toHaveLength(0);
});

test('Course List export can be downloaded twice from the same Course List page', async ({
}, testInfo) => {
  await prepareActiveGrid(courseListPage, '10');

  const expectedCount = await courseListPage.visibleRowCount();

  for (const attempt of [1, 2]) {
    const download = await courseListPage.downloadExportedEntries();
    const exportFile = await readDownloadedExport(
      download,
      testInfo,
      `course-list-repeat-${attempt}`,
    );

    expect(exportFile.table.rows).toHaveLength(expectedCount);
  }
});

test.fixme('Course List export all downloads all filtered entries for current filtered list', async ({
}, testInfo) => {
  await courseListPage.searchCourse('Imported Course');
  await courseListPage.selectStatus('Active');
  await courseListPage.selectEntriesPerPage('10');
  await courseListPage.waitForGridRows();

  const visibleRows = await courseListPage.visibleRowCount();
  const totalRecords = await courseListPage.totalRecordsCount();

  expect(visibleRows).toBeGreaterThan(0);
  expect(totalRecords).toBeGreaterThanOrEqual(visibleRows);

  const download = await courseListPage.downloadAllExportedEntries();
  const exportFile = await readDownloadedExport(download, testInfo, 'course-list-all');

  expect(exportFile.table.rows).toHaveLength(totalRecords);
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

async function readDownloadedExport(download, testInfo, filePrefix, options = {}) {
  const filename = download.suggestedFilename();
  const outputPath = testInfo.outputPath(`${filePrefix}-${filename}`);

  expect(filename).toMatch(/\.(csv|xls|xlsx)$/i);
  await download.saveAs(outputPath);

  const table = readExportTable(outputPath);

  if (!options.allowEmpty) {
    expect(table.rows.length).toBeGreaterThan(0);
  }

  return {
    filename,
    outputPath,
    table,
  };
}

function toExportRowObject(row) {
  return {
    srNo: row[0] ?? '',
    courseIndex: row[1] ?? '',
    courseCode: row[2] ?? '',
    courseName: row[3] ?? '',
    courseCredits: row[4] ?? '',
    courseType: row[5] ?? '',
    source: row[6] ?? '',
    linkedInstitutes: row[7] ?? '',
    courseGroup: row[8] ?? '',
    learningType: row[9] ?? '',
    linkedSemester: row[10] ?? '',
    lastModifiedBy: row[11] ?? '',
    status: row[12] ?? '',
  };
}

function expectExportRowsToMatchGridRows(exportedRows, gridRows) {
  for (const [index, gridRow] of gridRows.entries()) {
    const exportedRow = exportedRows[index];

    expect(exportedRow.courseCode).toBe(gridRow.code);
    expect(exportedRow.courseName).toBe(gridRow.name);
    expect(exportedRow.status.toLowerCase()).toContain(
      gridRow.status.toLowerCase(),
    );
  }
}

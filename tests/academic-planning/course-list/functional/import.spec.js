const { test, expect } = require('@playwright/test');
const fs = require('fs');
const { CourseListPage } = require('../../../../pages/academic-planning/CourseListPage');
const {
  createCourseImportCsvFromSample,
} = require('../helpers/course-import-csv');
const {
  importCourses,
  buildImportCourses,
} = require('../test-data/import-courses');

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

test('Course List import downloads sample CSV and creates valid upload file', async ({
}, testInfo) => {
  const courses = buildImportCourses(1);

  const generatedCsvPath = await downloadSampleAndCreateCsv(
    courseListPage,
    testInfo,
    courses,
    'sample-download',
  );

  expect(fs.existsSync(generatedCsvPath)).toBeTruthy();
  await courseListPage.closeImportDialog();
});

test('Course List import uploads valid CSV and increases total record count', async ({
}, testInfo) => {
  const courses = getPositiveImportCourses();
  const courseToVerify = pickRandomCourse(courses);

  const totalRecordsBeforeImport = await courseListPage.totalRecordsCount();
  const generatedCsvPath = await downloadSampleAndCreateCsv(
    courseListPage,
    testInfo,
    courses,
    'valid-import',
  );

  await courseListPage.importCourseFromCsv(generatedCsvPath, courses, courseToVerify, {
    verifyGrid: false,
  });

  const totalRecordsAfterImport = await courseListPage.totalRecordsCount();

  expect(totalRecordsAfterImport).toBe(totalRecordsBeforeImport + courses.length);

  await courseListPage.searchCourse(courseToVerify.code);
  await courseListPage.verifyCourseVisible(courseToVerify);
});

test('Course List import shows Last Modified details for imported course', async ({
}, testInfo) => {
  const [courseToVerify] = buildImportCourses(1);

  const generatedCsvPath = await downloadSampleAndCreateCsv(
    courseListPage,
    testInfo,
    [courseToVerify],
    'last-modified',
  );

  await courseListPage.importCourseFromCsv(
    generatedCsvPath,
    [courseToVerify],
    courseToVerify,
    { verifyGrid: false },
  );

  await courseListPage.searchCourse(courseToVerify.code);
  await courseListPage.verifyCourseVisible(courseToVerify);

  const importedRow = await courseListPage.courseRowData(courseToVerify.code);

  expect(importedRow.lastModifiedBy).toMatch(/\S+/);
  expect(importedRow.lastModifiedBy).toMatch(
    /\|\s*\d{1,2}(st|nd|rd|th)\s+\w{3},\s+\d{4}/i,
  );
  expect(importedRow.status.toLowerCase()).toContain('active');
});

test('Course List imported course can be edited and verified in grid', async ({
}, testInfo) => {
  const [courseToEdit] = buildImportCourses(1);
  const editedCourseName = `${courseToEdit.name} Edited`;

  const generatedCsvPath = await downloadSampleAndCreateCsv(
    courseListPage,
    testInfo,
    [courseToEdit],
    'edit-imported',
  );

  await courseListPage.importCourseFromCsv(
    generatedCsvPath,
    [courseToEdit],
    courseToEdit,
    { verifyGrid: false },
  );

  await courseListPage.searchCourse(courseToEdit.code);
  await courseListPage.verifyCourseVisible(courseToEdit);

  await courseListPage.openCourse(courseToEdit.name);
  await courseListPage.updateCourseName(editedCourseName);
  await courseListPage.searchCourse(courseToEdit.code);

  await courseListPage.verifyCourseVisible({
    ...courseToEdit,
    name: editedCourseName,
  });

  const editedRow = await courseListPage.courseRowData(courseToEdit.code);

  expect(editedRow.lastModifiedBy).toMatch(/\S+/);
  expect(editedRow.status.toLowerCase()).toContain('active');
});

async function downloadSampleAndCreateCsv(
  courseListPage,
  testInfo,
  courses,
  filePrefix,
) {
  const download = await courseListPage.downloadSampleCsv();
  const samplePath = await download.path();

  expect(samplePath).toBeTruthy();
  expect(download.suggestedFilename()).toMatch(/\.csv$/i);

  const generatedCsvPath = testInfo.outputPath(`${filePrefix}-course-import.csv`);

  createCourseImportCsvFromSample(samplePath, generatedCsvPath, courses);
  expect(fs.existsSync(generatedCsvPath)).toBeTruthy();

  return generatedCsvPath;
}

function getPositiveImportCourses() {
  const importCourseCount = Number(process.env.IMPORT_COURSE_COUNT ?? 5);

  return importCourses.length
    ? importCourses
    : buildImportCourses(importCourseCount);
}

function pickRandomCourse(courses) {
  return courses[Math.floor(Math.random() * courses.length)];
}

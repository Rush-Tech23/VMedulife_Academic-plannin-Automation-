const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { CourseListPage } = require('../../../../pages/academic-planning/CourseListPage');
const { buildImportCourses } = require('../test-data/import-courses');
const {
  createCourseImportCsvFromSample,
} = require('../helpers/course-import-csv');

test.describe('Course List import negative flows', () => {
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

  test('rejects duplicate course codes', async ({}, testInfo) => {
    const duplicateCourse = buildImportCourses(1)[0];
    const samplePath = await downloadSampleCsv(courseListPage);

    const firstCsvPath = testInfo.outputPath('duplicate-base-import.csv');
    createCourseImportCsvFromSample(samplePath, firstCsvPath, [duplicateCourse]);
    await courseListPage.importCourseFromCsv(firstCsvPath, [duplicateCourse], duplicateCourse);

    await courseListPage.openImportDialog();
    const duplicateCsvPath = testInfo.outputPath('duplicate-import.csv');
    createCourseImportCsvFromSample(samplePath, duplicateCsvPath, [duplicateCourse]);

    await courseListPage.verifyImportValidationFailure(
      duplicateCsvPath,
      [duplicateCourse],
      /already exists|duplicate|same course code/i,
    );
  });

  test('rejects missing mandatory course code', async ({}, testInfo) => {
    const samplePath = await downloadSampleCsv(courseListPage);
    const course = { ...buildImportCourses(1)[0], code: '' };
    const csvPath = testInfo.outputPath('missing-course-code.csv');

    createCourseImportCsvFromSample(samplePath, csvPath, [course]);
    await courseListPage.verifyImportValidationFailure(
      csvPath,
      [course],
      /course code|required|mandatory|red boxes/i,
    );
  });

  test('rejects missing mandatory course name', async ({}, testInfo) => {
    const samplePath = await downloadSampleCsv(courseListPage);
    const course = { ...buildImportCourses(1)[0], name: '' };
    const csvPath = testInfo.outputPath('missing-course-name.csv');

    createCourseImportCsvFromSample(samplePath, csvPath, [course]);
    await courseListPage.verifyImportValidationFailure(
      csvPath,
      [course],
      /course name|required|mandatory|red boxes/i,
    );
  });

  test('rejects invalid course credit', async ({}, testInfo) => {
    const samplePath = await downloadSampleCsv(courseListPage);
    const course = { ...buildImportCourses(1)[0], credits: '-1' };
    const csvPath = testInfo.outputPath('invalid-course-credit.csv');

    createCourseImportCsvFromSample(samplePath, csvPath, [course]);
    await courseListPage.verifyImportValidationFailure(
      csvPath,
      [course],
      /course credit|credit|invalid|red boxes/i,
    );
  });

  test('rejects invalid course type', async ({}, testInfo) => {
    const samplePath = await downloadSampleCsv(courseListPage);
    const course = { ...buildImportCourses(1)[0], type: 'Invalid Type' };
    const csvPath = testInfo.outputPath('invalid-course-type.csv');

    createCourseImportCsvFromSample(samplePath, csvPath, [course]);
    await courseListPage.verifyImportValidationFailure(
      csvPath,
      [course],
      /course type|invalid|red boxes/i,
    );
  });

  test('rejects invalid learning type', async ({}, testInfo) => {
    const samplePath = await downloadSampleCsv(courseListPage);
    const course = { ...buildImportCourses(1)[0], learningType: 'Invalid Learning' };
    const csvPath = testInfo.outputPath('invalid-learning-type.csv');

    createCourseImportCsvFromSample(samplePath, csvPath, [course]);
    await courseListPage.verifyImportValidationFailure(
      csvPath,
      [course],
      /learning type|invalid|red boxes/i,
    );
  });

  test('rejects wrong file format', async () => {
    await courseListPage.verifyInvalidImportFile(
      path.join(__dirname, '../fixtures/invalid-import.txt'),
    );
  });
});

async function downloadSampleCsv(courseListPage) {
  const download = await courseListPage.downloadSampleCsv();
  const samplePath = await download.path();

  expect(samplePath).toBeTruthy();
  return samplePath;
}

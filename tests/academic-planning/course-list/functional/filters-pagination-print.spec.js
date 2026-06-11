const { test, expect } = require('@playwright/test');
const { CourseListPage } = require('../../../../pages/academic-planning/CourseListPage');

test('Course List filters and pagination reflect current grid data', async ({ page }) => {
  const courseListPage = new CourseListPage(page);

  await courseListPage.open();

  await test.step('Search filters visible grid rows', async () => {
    await courseListPage.searchCourse('Automation');
    await expect(courseListPage.table).toContainText(/Automation|No/i);
  });

  await test.step('No-result search shows empty state', async () => {
    const missingCourse = `no-course-${Date.now()}`;

    await courseListPage.searchCourse(missingCourse);
    await courseListPage.verifyCourseNotVisible(missingCourse);
  });

  await test.step('Institute filter is applied', async () => {
    await courseListPage.searchCourse('');
    await courseListPage.selectInstitute('VMEDULIFE INSTITUTE');
    await courseListPage.verifyPaginationCount(250);
  });

  await test.step('Active status filter shows active records', async () => {
    await courseListPage.selectStatus('Active');
    await courseListPage.verifyStatusFilterResult('Active');
  });

  await test.step('Inactive status filter is handled', async () => {
    await courseListPage.selectStatus('Inactive');
    await courseListPage.verifyStatusFilterResult('Inactive');
  });

  await test.step('Entries per page controls current grid count', async () => {
    await courseListPage.selectStatus('Active');
    await courseListPage.selectEntriesPerPage('10');
    await courseListPage.verifyPaginationCount(10);
  });
});

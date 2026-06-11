const { test, expect } = require('@playwright/test');
const { CourseListPage } = require('../../../../pages/academic-planning/CourseListPage');

test('Course List UI components are visible and usable', async ({ page }) => {
  const courseListPage = new CourseListPage(page);

  await courseListPage.open();
  await courseListPage.verifyUiComponents();

  await test.step('Add Course modal opens and cancels', async () => {
    await courseListPage.clickAddCourse();
    await expect(courseListPage.courseNameInput).toBeVisible();
    await expect(courseListPage.courseCodeInput).toBeVisible();
    await expect(courseListPage.courseCreditsInput).toBeVisible();
    await expect(courseListPage.courseTypeDropdown).toBeVisible();
    await expect(courseListPage.linkedInstituteDropdown).toBeVisible();
    await courseListPage.cancelCourseForm();
  });

  await test.step('Course Group opens its management UI', async () => {
    await courseListPage.openCourseGroup();
  });
});

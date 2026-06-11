const { test, expect } = require('@playwright/test');
const { CourseListPage } = require('../../../../pages/academic-planning/CourseListPage');

test('Course List negative validations keep invalid course from saving', async ({ page }) => {
  const courseListPage = new CourseListPage(page);
  const uniqueId = Date.now();
  const duplicateCourse = {
    name: `Duplicate Base Course ${uniqueId}`,
    credits: '5',
    type: 'Theory',
    customType: 'Theory',
    index: '1',
    code: `${uniqueId}`,
    group: 'biology',
    learningType: 'Field Work',
    linkedInstitute: 'VMEDULIFE INSTITUTE',
  };

  await courseListPage.open();

  await test.step('Required fields validation', async () => {
    await courseListPage.clickAddCourse();
    await courseListPage.submitCourseExpectingValidation();
    await expect(courseListPage.courseNameInput).toBeVisible();
    await expect(courseListPage.courseCodeInput).toBeVisible();
  });

  await test.step('Credits field is restricted to numeric input', async () => {
    await expect(courseListPage.courseCreditsInput).toHaveAttribute('type', 'number');
    await courseListPage.courseNameInput.fill(`Invalid Course ${uniqueId}`);
    await courseListPage.courseCodeInput.fill(`invalid-${uniqueId}`);
    await courseListPage.courseCreditsInput.fill('5');
    await expect(courseListPage.courseCreditsInput).toHaveValue('5');
    await courseListPage.cancelCourseForm();
  });

  await test.step('Duplicate course code is rejected', async () => {
    await courseListPage.clickAddCourse();
    await courseListPage.fillCourseForm(duplicateCourse);
    await courseListPage.submitCourse();
    await courseListPage.searchCourse(duplicateCourse.code);
    await courseListPage.verifyCourseVisible(duplicateCourse);

    await courseListPage.clickAddCourse();
    await courseListPage.fillCourseForm({
      ...duplicateCourse,
      name: `${duplicateCourse.name} Copy`,
    });
    await courseListPage.submitCourseExpectingValidation();
    await expect(page.locator('body')).toContainText(/duplicate|already|exist/i);
    await courseListPage.cancelCourseForm();
  });
});

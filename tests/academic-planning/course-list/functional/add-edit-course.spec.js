const { test, expect } = require('@playwright/test');
const { CourseListPage } = require('../../../../pages/academic-planning/CourseListPage');

test('Course List positive flow: add, search and edit course', async ({ page }) => {
  const courseListPage = new CourseListPage(page);
  const uniqueId = Date.now();

  const courseData = {
    name: `Automation Course ${uniqueId}`,
    credits: '5',
    type: 'Theory',
    customType: 'Theory',
    index: '1',
    code: `${uniqueId}`,
    group: 'biology',
    learningType: 'Field Work',
    linkedInstitute: 'VMEDULIFE INSTITUTE',
  };
  const updatedCourseName = `${courseData.name} Updated`;

  await test.step('Open Course List', async () => {
    await courseListPage.open();
  });

  await test.step('Add course with valid data', async () => {
    await courseListPage.clickAddCourse();
    await courseListPage.fillCourseForm(courseData);
    await expect(courseListPage.courseTypeDropdown).toContainText(courseData.type);
    await courseListPage.submitCourse();
  });

  await test.step('Verify added course is searchable', async () => {
    await courseListPage.searchCourse(courseData.code);
    await courseListPage.verifyCourseVisible(courseData);
  });

  await test.step('Edit course name and verify updated row', async () => {
    await courseListPage.openCourse(courseData.name);
    await courseListPage.updateCourseName(updatedCourseName);
    await courseListPage.searchCourse(courseData.code);

    await courseListPage.verifyCourseVisible({
      ...courseData,
      name: updatedCourseName,
    });
  });
});

test('Course List negative flow: cancelled course is not saved', async ({ page }) => {
  const courseListPage = new CourseListPage(page);
  const uniqueId = Date.now();
  const draftCourseName = `Cancelled Course ${uniqueId}`;
  const draftCourseCode = `cancel-${uniqueId}`;

  await courseListPage.open();

  await test.step('Fill Add Course form and cancel', async () => {
    await courseListPage.clickAddCourse();
    await courseListPage.courseNameInput.fill(draftCourseName);
    await courseListPage.courseCodeInput.fill(draftCourseCode);
    await courseListPage.courseCreditsInput.fill('3');
    await courseListPage.cancelCourseForm();
  });

  await test.step('Verify cancelled course does not appear in search', async () => {
    await courseListPage.searchCourse(draftCourseCode);
    await courseListPage.verifyCourseNotVisible(draftCourseCode);
  });
});

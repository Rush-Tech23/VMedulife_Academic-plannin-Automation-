const { test, expect } = require('@playwright/test');
const { AcademicPlanningPage } = require('../../pages/AcademicPlanningPage');

test('Navigate to Academic Planning and switch view to Admin', async ({ page }) => {
  const academicPage = new AcademicPlanningPage(page);

  await test.step('Navigate to Academic Planning module', async () => {
    await academicPage.navigateToModule();
  });

  await test.step('Open Assigned Courses', async () => {
    await academicPage.openAssignedCourses();
    await expect(page).toHaveURL(/assigned/i);
  });

  await test.step('Switch to Admin View', async () => {
    await academicPage.switchToAdminView();
  });

  await test.step('Verify Admin View is active', async () => {
    await expect(
      page.getByRole('button', { name: /Switch to user View/i })
    ).toHaveText(/Switch to user View/i);
  });
});

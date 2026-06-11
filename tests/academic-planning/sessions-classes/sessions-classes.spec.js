const { test, expect } = require('@playwright/test');
const { AcademicPlanningPage } = require('../../../pages/AcademicPlanningPage');
const { SessionsClassesPage } = require('../../../pages/academic-planning/sessions-classes/SessionsClassesPage');

test('Navigate to Sessions/Classes from Academic Planning admin view', async ({ page }) => {
  const academicPage = new AcademicPlanningPage(page);
  const sessionsClassesPage = new SessionsClassesPage(page);
  const today = new Date();
  const sessionDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(today);
  const dayName = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long'
  }).format(today);
  const sessionData = {
    academicYear: '2025-26',
    institute: 'Vmedulife Institute,Pune',
    program: 'Computer Engineering',
    groupSemester: 'Automation-BE- computer sem-1',
    course: 'Automation Course 1778050198794',
    faculty: 'Rushikesh',
    date: sessionDate,
    dayName,
    startTime: '10:00',
    endTime: '11:00'
  };

  await test.step('Navigate to Academic Planning new version', async () => {
    await academicPage.navigateToModule();
  });

  await test.step('Switch to Admin View', async () => {
    await academicPage.ensureAdminView();
    await expect(
      page.getByRole('button', { name: /Switch to user View/i })
    ).toBeVisible({ timeout: 10000 });
  });

  await test.step('Open Sessions/Classes from sidebar', async () => {
    await sessionsClassesPage.openFromSidebar();
  });

  await test.step('Verify Sessions/Classes screen', async () => {
    await sessionsClassesPage.verifyVisible();
    await expect(page.getByText(/Session\/Classes|Sessions\/Classes|Session\/Classess|Sessions\/Classess/i).first())
      .toBeVisible({ timeout: 10000 });
  });

  await test.step('Add regular session', async () => {
    await sessionsClassesPage.addRegularSession(sessionData);
  });
});

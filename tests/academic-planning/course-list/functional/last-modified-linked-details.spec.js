const { test, expect } = require('@playwright/test');
const { CourseListPage } = require('../../../../pages/academic-planning/CourseListPage');
const { SemesterCoursePage } = require('../../../../pages/academic-planning/SemesterCoursePage');
const { ProfilePage } = require('../../../../pages/ProfilePage');

test.describe('Course List last modified, linked institute, and linked semester flows', () => {
  test.describe.configure({ mode: 'serial' });

  let browserContext;
  let page;
  let courseListPage;
  let semesterCoursePage;
  let profilePage;
  let courseData;
  let addActionWindow;
  let editActionWindow;
  const additionalLinkedInstitute =
    process.env.COURSE_LIST_ADDITIONAL_LINKED_INSTITUTE ?? 'NIS';

  test.beforeAll(async ({ browser }) => {
    browserContext = await browser.newContext({
      storageState: 'storageState.json',
    });
    page = await browserContext.newPage();
    courseListPage = new CourseListPage(page);
    semesterCoursePage = new SemesterCoursePage(page);
    profilePage = new ProfilePage(page);

    const uniqueId = Date.now();
    courseData = {
      name: `AUTO${uniqueId}`,
      credits: '4',
      type: 'Theory',
      customType: 'Theory',
      index: '1',
      code: `${uniqueId}`,
      group: 'biology',
      learningType: 'Field Work',
      linkedInstitute: process.env.COURSE_LIST_LINKED_INSTITUTE ?? 'VMEDULIFE INSTITUTE',
    };

    await courseListPage.openCourseListScreen();
  });

  test.afterAll(async () => {
    await browserContext?.close();
  });

  test('Course List setup creates a course for Last Modified, institute, and semester validation', async () => {
    await courseListPage.clickAddCourse();
    await courseListPage.fillCourseForm(courseData);
    const startedAt = new Date();
    await courseListPage.submitCourse();
    addActionWindow = {
      startedAt,
      endedAt: new Date(),
    };
    await courseListPage.searchCourse(courseData.code);
    await courseListPage.verifyCourseVisible(courseData);
  });

  test('Last Modified By and activity log are correct immediately after adding a course', async () => {
    await courseListPage.searchCourse(courseData.code);
    await courseListPage.verifyCourseVisible(courseData);

    const lastModified = await courseListPage.verifyLastModifiedWithinActionWindow(
      courseData.code,
      addActionWindow,
    );

    expect(lastModified.text).toContain('|');

    await courseListPage.openActivityLogForCourse(courseData.code);
    await courseListPage.verifyActivityLogForCourse(courseData, lastModified);
    await courseListPage.verifyLatestActivityForCourse(courseData, lastModified, {
      titlePattern: /Added a new course|added/i,
      operationPattern: /Add|Added/i,
    });
    await courseListPage.closeActivityLog();
  });

  test('Last Modified By shows user name, date, and time after editing a course', async () => {
    const editedName = `${courseData.name} Updated`;

    await courseListPage.searchCourse(courseData.code);
    await courseListPage.openCourse(courseData.name);
    const startedAt = new Date();
    await courseListPage.updateCourseName(editedName);
    editActionWindow = {
      startedAt,
      endedAt: new Date(),
    };
    courseData = { ...courseData, name: editedName };

    await courseListPage.searchCourse(courseData.code);
    await courseListPage.verifyCourseVisible(courseData);

    const lastModified = await courseListPage.verifyLastModifiedWithinActionWindow(
      courseData.code,
      editActionWindow,
    );

    expect(lastModified.text).toContain('|');
  });

  test('Activity log opens from Last Modified By and matches the grid user and time', async () => {
    await courseListPage.searchCourse(courseData.code);
    const lastModified = await courseListPage.verifyLastModifiedBy(courseData.code);

    await courseListPage.openActivityLogForCourse(courseData.code);
    await courseListPage.verifyActivityLogForCourse(courseData, lastModified);
    await courseListPage.verifyLatestActivityForCourse(courseData, lastModified, {
      titlePattern: /updated successfully|updated/i,
      operationPattern: /Update|Updated/i,
    });
    await courseListPage.closeActivityLog();
  });

  test('Selected course can be marked inactive and updates Last Modified By and latest activity', async () => {
    await courseListPage.selectInstitute('Select Institute');
    await courseListPage.selectStatus('Active');
    await courseListPage.searchCourse(courseData.code);
    await courseListPage.selectCourseRow(courseData.code);

    const startedAt = new Date();
    await courseListPage.updateSelectedCourseStatus('Inactive');
    const inactiveActionWindow = {
      startedAt,
      endedAt: new Date(),
    };

    await courseListPage.selectInstitute('Select Institute');
    await courseListPage.selectStatus('Inactive');
    await courseListPage.searchCourse(courseData.code);
    await courseListPage.verifyCourseVisible(courseData);

    const rowData = await courseListPage.courseRowData(courseData.code);
    expect(rowData.status.toLowerCase()).toContain('inactive');

    const lastModified = await courseListPage.verifyLastModifiedWithinActionWindow(
      courseData.code,
      inactiveActionWindow,
    );

    await courseListPage.openActivityLogForCourse(courseData.code);
    await courseListPage.verifyActivityLogForCourse(courseData, lastModified);
    await courseListPage.verifyLatestActivityForCourse(courseData, lastModified, {
      titlePattern: /inactive|marked as inactive|updated/i,
      operationPattern: /Update|Updated/i,
    });
    await courseListPage.closeActivityLog();
  });

  test('Selected inactive course can be marked active and updates Last Modified By and latest activity', async () => {
    await courseListPage.selectInstitute('Select Institute');
    await courseListPage.selectStatus('Inactive');
    await courseListPage.searchCourse(courseData.code);
    await courseListPage.selectCourseRow(courseData.code);

    const startedAt = new Date();
    await courseListPage.updateSelectedCourseStatus('Active');
    const activeActionWindow = {
      startedAt,
      endedAt: new Date(),
    };

    await courseListPage.selectInstitute('Select Institute');
    await courseListPage.selectStatus('Active');
    await courseListPage.searchCourse(courseData.code);
    await courseListPage.verifyCourseVisible(courseData);

    const rowData = await courseListPage.courseRowData(courseData.code);
    expect(rowData.status.toLowerCase()).toContain('active');

    const lastModified = await courseListPage.verifyLastModifiedWithinActionWindow(
      courseData.code,
      activeActionWindow,
    );

    await courseListPage.openActivityLogForCourse(courseData.code);
    await courseListPage.verifyActivityLogForCourse(courseData, lastModified);
    await courseListPage.verifyLatestActivityForCourse(courseData, lastModified, {
      titlePattern: /active|marked as active|updated/i,
      operationPattern: /Update|Updated/i,
    });
    await courseListPage.closeActivityLog();
  });

  test('Last Modified By and activity log use the changed account time zone and restore the original time zone', async () => {
    const preferredTimeZone = process.env.COURSE_LIST_ALTERNATE_TIMEZONE ?? 'UTC';
    let originalTimeZone;
    let alternateTimeZone;

    try {
      originalTimeZone = await profilePage.currentTimeZone();
      alternateTimeZone = await profilePage.pickAlternateTimeZone(
        originalTimeZone,
        preferredTimeZone,
      );

      test.skip(!alternateTimeZone, 'No alternate time zone option is available for this account.');

      const changedTimeZone = await profilePage.changeTimeZone(alternateTimeZone);
      expect(changedTimeZone).toBe(alternateTimeZone);
      await courseListPage.openCourseListScreen();

      const editedName = `${courseData.name} TZ`;
      await courseListPage.searchCourse(courseData.code);
      await courseListPage.openCourse(courseData.name);
      const timezoneUpdateStartedAt = new Date();
      await courseListPage.updateCourseName(editedName);
      const timezoneUpdateWindow = {
        startedAt: timezoneUpdateStartedAt,
        endedAt: new Date(),
      };
      courseData = { ...courseData, name: editedName };

      await courseListPage.searchCourse(courseData.code);
      const gridTime = await courseListPage.verifyLastModifiedWithinActionWindow(
        courseData.code,
        timezoneUpdateWindow,
      );

      await courseListPage.openActivityLogForCourse(courseData.code);
      await courseListPage.verifyActivityLogForCourse(courseData, gridTime);
      await courseListPage.verifyLatestActivityForCourse(courseData, gridTime, {
        titlePattern: /updated successfully|updated/i,
        operationPattern: /Update|Updated/i,
      });
      await courseListPage.closeActivityLog();
    } finally {
      if (originalTimeZone) {
        await profilePage.openAccessPersonalize();
        const restoredTimeZone = await profilePage.changeTimeZone(originalTimeZone);
        expect(restoredTimeZone).toBe(originalTimeZone);
        await courseListPage.openCourseListScreen();
      }
    }
  });

  test('Linked Institute count opens institute details and shows the selected institute', async () => {
    await courseListPage.searchCourse(courseData.code);

    const rowData = await courseListPage.courseRowData(courseData.code);

    expect(Number(rowData.linkedInstitutes)).toBeGreaterThanOrEqual(1);

    await courseListPage.openLinkedInstitutesForCourse(courseData.code);
    await courseListPage.verifyLinkedInstituteDialog(courseData.linkedInstitute);
    await courseListPage.closeLinkedInstituteDetails();
  });

  test('Link more institutes can be cancelled without changing linked institute count', async () => {
    await courseListPage.searchCourse(courseData.code);
    const countBeforeCancel = await courseListPage.linkedInstituteCount(courseData.code);

    await courseListPage.openLinkedInstitutesForCourse(courseData.code);
    await courseListPage.openLinkMoreInstitutesForm();
    await courseListPage.cancelLinkMoreInstitutesForm();
    await courseListPage.closeLinkedInstituteDetails();

    await courseListPage.searchCourse(courseData.code);
    const countAfterCancel = await courseListPage.linkedInstituteCount(courseData.code);

    expect(countAfterCancel).toBe(countBeforeCancel);
  });

  test('Link more institutes validates when no institute is selected', async () => {
    await courseListPage.searchCourse(courseData.code);
    const countBeforeValidation = await courseListPage.linkedInstituteCount(courseData.code);

    await courseListPage.openLinkedInstitutesForCourse(courseData.code);
    await courseListPage.openLinkMoreInstitutesForm();
    await courseListPage.verifyLinkMoreWithoutSelectionValidation();
    await courseListPage.closeLinkedInstituteDetails();

    await courseListPage.searchCourse(courseData.code);
    const countAfterValidation = await courseListPage.linkedInstituteCount(courseData.code);

    expect(countAfterValidation).toBe(countBeforeValidation);
  });

  test('Link more institutes adds another institute and updates Last Modified By and latest activity', async () => {
    const uniqueId = Date.now();
    const initialInstitute = additionalLinkedInstitute;
    const instituteToLink = courseData.linkedInstitute;

    test.skip(
      initialInstitute.toLowerCase() === instituteToLink.toLowerCase(),
      'Initial and additional institutes are the same, so Link more institutes cannot add another institute.',
    );

    const linkMoreCourseData = {
      ...courseData,
      name: `AUTO-LINK${uniqueId}`,
      code: `${uniqueId}`,
      linkedInstitute: initialInstitute,
    };

    await courseListPage.clickAddCourse();
    await courseListPage.fillCourseForm(linkMoreCourseData);
    await courseListPage.submitCourse();
    await courseListPage.searchCourse(linkMoreCourseData.code);
    await courseListPage.verifyCourseVisible(linkMoreCourseData);

    const countBeforeLink = await courseListPage.linkedInstituteCount(
      linkMoreCourseData.code,
    );

    await courseListPage.openLinkedInstitutesForCourse(linkMoreCourseData.code);
    await courseListPage.openLinkMoreInstitutesForm();
    await courseListPage.selectInstituteToLink(instituteToLink);
    const startedAt = new Date();
    await courseListPage.linkSelectedInstitute();
    const linkInstituteWindow = {
      startedAt,
      endedAt: new Date(),
    };
    await courseListPage.closeLinkedInstituteDetails();

    await courseListPage.searchCourse(linkMoreCourseData.code);
    const countAfterLink = await courseListPage.linkedInstituteCount(
      linkMoreCourseData.code,
    );

    expect(countAfterLink).toBe(countBeforeLink + 1);

    const lastModified = await courseListPage.verifyLastModifiedWithinActionWindow(
      linkMoreCourseData.code,
      linkInstituteWindow,
    );

    await courseListPage.openLinkedInstitutesForCourse(linkMoreCourseData.code);
    await courseListPage.verifyLinkedInstituteDialog(linkMoreCourseData.linkedInstitute);
    await courseListPage.verifyLinkedInstituteDialog(instituteToLink);
    await courseListPage.closeLinkedInstituteDetails();

    await courseListPage.searchCourse(linkMoreCourseData.code);
    await courseListPage.openActivityLogForCourse(linkMoreCourseData.code);
    await courseListPage.verifyActivityLogForCourse(
      linkMoreCourseData,
      lastModified,
    );
    await courseListPage.verifyLatestActivityForCourse(linkMoreCourseData, lastModified, {
      titlePattern: /linked to the course|Institute .* linked|linked/i,
      operationPattern: /Update|Updated/i,
    });
    await courseListPage.closeActivityLog();
  });

  test('Institute filter includes the course for its linked institute', async () => {
    await courseListPage.selectInstitute(courseData.linkedInstitute);
    await courseListPage.searchCourse(courseData.code);
    await courseListPage.verifyCourseVisible(courseData);
  });

  test('Course List initially shows linked semester as viewable before semester assignment', async () => {
    await courseListPage.selectInstitute(courseData.linkedInstitute);
    await courseListPage.searchCourse(courseData.code);

    const rowData = await courseListPage.courseRowData(courseData.code);

    expect(rowData.linkedSemester).toMatch(/View|\d+/i);
  });

  test('Semester Course List assigns the course to a semester', async () => {
    const programName = process.env.COURSE_LIST_SEMESTER_PROGRAM ?? 'Computer Engineering';
    const semesterValue = process.env.COURSE_LIST_SEMESTER_VALUE ?? '1';

    await semesterCoursePage.openSemesterTab();
    await semesterCoursePage.clickAssignCourse();
    await semesterCoursePage.searchCourse(courseData.code);
    await semesterCoursePage.selectFirstCourse();
    await semesterCoursePage.selectProgram(programName);
    await semesterCoursePage.selectSemester(semesterValue);
    await semesterCoursePage.submitAssignment();

    await semesterCoursePage.searchAssignedCourse(courseData.code);
    await expect(semesterCoursePage.courseRow(courseData.code).first())
      .toBeVisible({ timeout: 15000 });
  });

  test('Linked Semester opens semester details after assignment', async () => {
    const semesterValue = process.env.COURSE_LIST_SEMESTER_VALUE ?? '1';

    await courseListPage.courseListTab.click();
    await courseListPage.verifyLoaded();
    await courseListPage.selectInstitute(courseData.linkedInstitute);
    await courseListPage.searchCourse(courseData.code);

    const rowData = await courseListPage.courseRowData(courseData.code);

    expect(rowData.linkedSemester).toMatch(/View|\d+/i);

    await courseListPage.openLinkedSemesterForCourse(courseData.code);
    await courseListPage.verifyLinkedSemesterDialog(
      new RegExp(`${courseListPage.escapeRegExp(courseData.code)}|Semester|${semesterValue}`, 'i'),
    );
    await courseListPage.closeOpenDialog();
  });
});

const { test, expect } = require('@playwright/test');
const { SemesterCoursePage } = require('../../../pages/academic-planning/SemesterCoursePage');
const { AcademicPlanningPage } = require('../../../pages/AcademicPlanningPage');

test('Assign course to semester, verify and update', async ({ page }) => {
  const academicPage = new AcademicPlanningPage(page);
  const semesterPage = new SemesterCoursePage(page);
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
    linkedInstitute: 'VMEDULIFE INSTITUTE'
  };
  const updatedSemester = '2';

  await academicPage.navigateToModule();
  await academicPage.openAssignedCourses();
  await academicPage.switchToAdminView();

  await academicPage.clickAddCourse();
  await academicPage.fillCourseForm(courseData);
  await academicPage.submitCourse();

  await semesterPage.openSemesterTab();

  await semesterPage.clickAssignCourse();

  // ✅ use loaded data
  await semesterPage.searchCourse(courseData.code);

  await semesterPage.selectCourseType('theory');
  await semesterPage.selectFirstCourse();

  await semesterPage.selectProgram('Computer Engineering');
  await semesterPage.selectSemester('1');

  await semesterPage.submitAssignment();

  await semesterPage.searchAssignedCourse(courseData.name);

  const row = semesterPage.courseRow(courseData.name);

  await expect(row).toBeVisible({ timeout: 10000 });
  await expect(row).toContainText(courseData.code);
  await expect(row).toContainText('1');

  await semesterPage.openAssignedCourseEdit(courseData.name);
  await expect(page.locator('#modalContainer.show').last()).toContainText(
    'Update Course'
  );

  await semesterPage.filterCourseInEditDialog(courseData.code, 'theory');
  await semesterPage.selectCourseInEditDialog(courseData.code);
  await semesterPage.updateAssignedCourseSemester({
    academicYear: '2025-26',
    department: 'Computer Engineering',
    semester: updatedSemester
  });

  await semesterPage.searchAssignedCourse(courseData.name);

  const updatedRow = semesterPage.courseSemesterRow(
    courseData.name,
    updatedSemester
  );

  await expect(updatedRow).toBeVisible({ timeout: 10000 });
  await expect(updatedRow).toContainText(courseData.code);
  await expect(updatedRow).toContainText(updatedSemester);
});

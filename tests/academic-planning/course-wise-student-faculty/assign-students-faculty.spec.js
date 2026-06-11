const { test, expect } = require('@playwright/test');
const { AcademicPlanningPage } = require('../../../pages/AcademicPlanningPage');
const { SemesterCoursePage } = require('../../../pages/academic-planning/SemesterCoursePage');
const { CourseWisePage } = require('../../../pages/academic-planning/CourseWiseStudentFacultyPage');

test('Assign student and faculty to course', async ({ page }) => {
  const academicPage = new AcademicPlanningPage(page);
  const semesterPage = new SemesterCoursePage(page);
  const courseWisePage = new CourseWisePage(page);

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

  // ---------- NAVIGATION ----------
  await academicPage.navigateToModule();
  await academicPage.openAssignedCourses();
  await academicPage.switchToAdminView();

  // ---------- ADD COURSE ----------
  await academicPage.clickAddCourse();
  await academicPage.fillCourseForm(courseData);
  await academicPage.submitCourse();

  // ---------- ASSIGN TO SEMESTER ----------
  await semesterPage.openSemesterTab();
  await semesterPage.clickAssignCourse();

  await semesterPage.searchCourse(courseData.code);
  await semesterPage.selectCourseType('theory');
  await semesterPage.selectFirstCourse();

  await semesterPage.selectProgram('Computer Engineering');
  await semesterPage.selectSemester('1');

  await semesterPage.submitAssignment();
  await page.waitForTimeout(2000);

  // ---------- COURSE WISE FLOW ----------
  await courseWisePage.openCourseWiseTab();
  await courseWisePage.clickAssignCourse();

  await courseWisePage.selectAcademicYear('2025-26');
  await courseWisePage.selectProgram('Computer Engineering');
  await courseWisePage.selectSemester('1');

  await courseWisePage.applyFilters();

  // ✅ Select correct course (FIXED)
  await courseWisePage.selectCourse(courseData.name);

  await courseWisePage.scrollToBottom();
  await courseWisePage.selectBatchSource('No Batches');
  await courseWisePage.selectStudentSource('Admission Division');
  await courseWisePage.selectSemesterDivision('Automation-BE- computer sem-1');
  await courseWisePage.submitAssignCourse();

  // ---------- ASSIGN FACULTY ----------
  await courseWisePage.openAssignedRow(courseData.code);

  await courseWisePage.assignFaculty('Rushikesh Ghadge');

  // ---------- VALIDATION ----------
  await expect(page.locator('body')).toContainText('Rushikesh Ghadge');
});

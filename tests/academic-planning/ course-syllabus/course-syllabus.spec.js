const { test } = require('@playwright/test');
const { AcademicPlanningPage } = require('../../../pages/AcademicPlanningPage');
const {
  CourseSyllabusPage,
} = require('../../../pages/academic-planning/course-syllabus/CourseSyllabusPage');
const {
  SyllabusManagementPage,
} = require('../../../pages/academic-planning/course-syllabus/SyllabusManagementPage');
const {
  CourseSkillPage,
} = require('../../../pages/academic-planning/course-syllabus/CourseSkillPage');
const {
  CourseObjectivePage,
} = require('../../../pages/academic-planning/course-syllabus/CourseObjectivePage');
const {
  CourseOutcomePage,
} = require('../../../pages/academic-planning/course-syllabus/CourseOutcomePage');
const {
  CourseSyllabusTopicPage,
} = require('../../../pages/academic-planning/course-syllabus/CourseSyllabusTopicPage');

test('Add skills, objectives and outcomes for course', async ({ page }) => {
  test.setTimeout(900000);

  const academicPage = new AcademicPlanningPage(page);
  const courseSyllabusPage = new CourseSyllabusPage(page);
  const syllabusManagementPage = new SyllabusManagementPage(page);
  const courseSkillPage = new CourseSkillPage(page);
  const courseObjectivePage = new CourseObjectivePage(page);
  const courseOutcomePage = new CourseOutcomePage(page);
  const courseSyllabusTopicPage = new CourseSyllabusTopicPage(page);

  const uniqueId = Date.now().toString().slice(-5);

  const courseData = {
    code: '1778050198794',
    department: 'Specialized Marketing Courses',
  };

  const syllabusAccessCourseCode = '1778059000246';

  const motorSkillData = {
    id: `MS${uniqueId}`,
    name: `auto motor skill ${uniqueId}`,
    order: `${uniqueId}`,
  };

  const updatedMotorSkillData = {
    ...motorSkillData,
    name: `auto motor skill updated ${uniqueId}`,
  };

  const intellectualSkillData = {
    id: `IS${uniqueId}`,
    name: `auto intellectual skill ${uniqueId}`,
    order: `${Number(uniqueId) + 1}`,
  };

  const updatedIntellectualSkillData = {
    ...intellectualSkillData,
    name: `auto intellectual skill updated ${uniqueId}`,
  };

  const courseObjectiveData = {
    id: `COBJ${uniqueId}`,
    name: `auto course objective ${uniqueId}`,
    order: `${Number(uniqueId) + 2}`,
  };

  const updatedCourseObjectiveData = {
    ...courseObjectiveData,
    name: `auto course objective updated ${uniqueId}`,
  };

  const learningObjectiveData = {
    id: `LOBJ${uniqueId}`,
    name: `auto learning objective ${uniqueId}`,
    order: `${Number(uniqueId) + 3}`,
    bloomLevel: 'Apply',
  };

  const updatedLearningObjectiveData = {
    ...learningObjectiveData,
    name: `auto learning objective updated ${uniqueId}`,
  };

  const courseOutcomeData = {
    id: `CO${uniqueId}`,
    name: `auto course outcome ${uniqueId}`,
    order: `${Number(uniqueId) + 4}`,
    poPso: 'PO2',
    cognitiveLevel: 'Apply',
    knowledgeCategory: 'Factual',
    targetPercent: '85',
  };

  const updatedCourseOutcomeData = {
    ...courseOutcomeData,
    name: `auto course outcome updated ${uniqueId}`,
    targetPercent: '90',
  };

  const unitOutcomeData = {
    id: `UO${uniqueId}`,
    name: `auto unit outcome ${uniqueId}`,
    order: `${Number(uniqueId) + 5}`,
  };

  const updatedUnitOutcomeData = {
    ...unitOutcomeData,
    name: `auto unit outcome updated ${uniqueId}`,
  };

  const coPoMappingData = {
    value: '3',
    averageValue: '3',
    justification: `auto-justification-${uniqueId}`,
  };

  const syllabusTopicData = {
    kind: 'Topic',
    number: uniqueId,
    name: `auto syllabus topic ${uniqueId}`,
    courseOutcomeId: updatedCourseOutcomeData.id,
    learningOutcomeId: updatedLearningObjectiveData.id,
    intellectualSkillId: updatedIntellectualSkillData.id,
    motorSkillId: updatedMotorSkillData.id,
    book: `auto book ${uniqueId}`,
    hours: '1',
    minutes: '0',
    order: `${Number(uniqueId) + 6}`,
  };

  const updatedSyllabusTopicData = {
    ...syllabusTopicData,
    name: `auto syllabus topic updated ${uniqueId}`,
    book: `auto book updated ${uniqueId}`,
  };

  const syllabusSubtopicData = {
    kind: 'SubTopic',
    number: `${uniqueId}.1`,
    name: `auto syllabus subtopic ${uniqueId}`,
    courseOutcomeId: updatedCourseOutcomeData.id,
    learningOutcomeId: updatedLearningObjectiveData.id,
    intellectualSkillId: updatedIntellectualSkillData.id,
    motorSkillId: updatedMotorSkillData.id,
    book: `auto subtopic book ${uniqueId}`,
    hours: '1',
    minutes: '0',
    order: `${Number(uniqueId) + 7}`,
  };

  const updatedSyllabusSubtopicData = {
    ...syllabusSubtopicData,
    name: `auto syllabus subtopic updated ${uniqueId}`,
    book: `auto subtopic book updated ${uniqueId}`,
  };

  await academicPage.navigateToModule();
  await academicPage.openAssignedCourses();
  await academicPage.switchToAdminView();

  await courseSyllabusPage.openCourseSyllabus();
  await courseSyllabusPage.searchCourseByCode(courseData.code);
  await courseSyllabusPage.selectDepartment(courseData.department);
  await courseSyllabusPage.showCourses();
  await courseSyllabusPage.openSyllabusManagement(courseData.code);

  await syllabusManagementPage.openSkills();
  await courseSkillPage.addMotorSkill(motorSkillData);
  await courseSkillPage.editMotorSkill(motorSkillData, updatedMotorSkillData);
  await courseSkillPage.addIntellectualSkill(intellectualSkillData);
  await courseSkillPage.editIntellectualSkill(
    intellectualSkillData,
    updatedIntellectualSkillData
  );

  await syllabusManagementPage.openObjective();
  await courseObjectivePage.addCourseObjective(courseObjectiveData);
  await courseObjectivePage.editCourseObjective(
    courseObjectiveData,
    updatedCourseObjectiveData
  );
  await courseObjectivePage.addLearningObjective(learningObjectiveData);
  await courseObjectivePage.editLearningObjective(
    learningObjectiveData,
    updatedLearningObjectiveData
  );

  await syllabusManagementPage.openOutcome();
  await courseOutcomePage.addCourseOutcome(courseOutcomeData);
  await courseOutcomePage.editCourseOutcome(
    courseOutcomeData,
    updatedCourseOutcomeData
  );
  await courseOutcomePage.addUnitOutcome(unitOutcomeData);
  await courseOutcomePage.editUnitOutcome(unitOutcomeData, updatedUnitOutcomeData);
  await courseOutcomePage.completeCoPoMapping(
    updatedCourseOutcomeData,
    coPoMappingData
  );

  await syllabusManagementPage.openCourseSyllabus();
  await courseSyllabusTopicPage.completeTopicAndSubtopicFlow({
    topic: syllabusTopicData,
    updatedTopic: updatedSyllabusTopicData,
    subtopic: syllabusSubtopicData,
    updatedSubtopic: updatedSyllabusSubtopicData,
    facultyName: 'Rushikesh Ghadge',
  });

  await courseSyllabusPage.toggleSyllabusAdditionAccessForCourse(
    syllabusAccessCourseCode
  );
});

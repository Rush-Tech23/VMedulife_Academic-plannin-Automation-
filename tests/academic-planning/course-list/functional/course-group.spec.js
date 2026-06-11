const { test, expect } = require('@playwright/test');
const { CourseListPage } = require('../../../../pages/academic-planning/CourseListPage');

test.describe.configure({ mode: 'serial' });

let browserContext;
let courseListPage;
let createdCourseGroupName;
let secondCourseGroupName;

test.beforeAll(async ({ browser }) => {
  browserContext = await browser.newContext({
    storageState: 'storageState.json',
  });
  const page = await browserContext.newPage();

  courseListPage = new CourseListPage(page);
  await courseListPage.open();
});

test.afterAll(async () => {
  await browserContext?.close();
});

test('Course Group modal opens from Course List and shows expected UI components', async () => {
  await courseListPage.openCourseGroupDialog();

  const modal = courseListPage.courseGroupModal();

  await expect(modal.locator('.modal-title')).toHaveText(/Course Group/i);
  await expect(modal.getByRole('button', { name: 'Add Course Group' })).toBeVisible();
  await expect(modal).toContainText(/Course Group feature/i);
  await expect(modal).toContainText(/Sr.No/i);
  await expect(modal).toContainText(/Linked Institutes/i);
  await expect(modal).toContainText(/Added By/i);
  await expect(modal).toContainText(/Status/i);

  await courseListPage.closeCourseGroupDialog();
});

test('Course Group can be added with valid name and shows success toast', async () => {
  createdCourseGroupName = `Auto_CG_${Date.now()}-A1`;

  await courseListPage.openCourseGroupDialog();
  await courseListPage.addCourseGroup(createdCourseGroupName);
  await courseListPage.verifyCourseGroupRow(createdCourseGroupName, 'active');
  await courseListPage.closeCourseGroupDialog();
});

test('Added Course Group is available in Add Course popup Course Group dropdown', async () => {
  expect(createdCourseGroupName).toMatch(/\S+/);

  await courseListPage.verifyCourseGroupAvailableInAddCourse(createdCourseGroupName);
});

test.fixme('Course Group add rejects duplicate Course Group name with validation message', async () => {
  await courseListPage.openCourseGroupDialog();
  await courseListPage.clickAddCourseGroupRow();
  await courseListPage.fillCourseGroupName(createdCourseGroupName);
  await courseListPage.saveCourseGroupRowExpectingValidation(
    /already|exist|duplicate|Course group/i,
  );
  await courseListPage.cancelCourseGroupRow();
  await courseListPage.closeCourseGroupDialog();
});

test.fixme('Course Group add rejects whitespace-only Course Group name', async () => {
  await courseListPage.openCourseGroupDialog();
  await courseListPage.clickAddCourseGroupRow();
  await courseListPage.fillCourseGroupName('     ');
  await courseListPage.saveCourseGroupRowExpectingValidation(
    /Please enter course group text to continue|enter course group|required/i,
  );
  await courseListPage.cancelCourseGroupRow();
  await courseListPage.closeCourseGroupDialog();
});

test('Course Group add accepts special characters and long valid name', async () => {
  const specialCourseGroupName = `Auto_CG_Special_${Date.now()}_QA-2026_#A`;

  await courseListPage.openCourseGroupDialog();
  await courseListPage.addCourseGroup(specialCourseGroupName);
  await courseListPage.verifyCourseGroupRow(specialCourseGroupName, 'active');
  await courseListPage.closeCourseGroupDialog();
});

test('Course Group grid row shows linked institute, added by, and active status for added group', async () => {
  expect(createdCourseGroupName).toMatch(/\S+/);

  await courseListPage.openCourseGroupDialog();
  await courseListPage.verifyCourseGroupRow(createdCourseGroupName, 'active');

  const rowData = await courseListPage.courseGroupRowData(createdCourseGroupName);

  expect(rowData.groupName).toBe(createdCourseGroupName);
  expect(Number(rowData.linkedInstituteCount)).toBeGreaterThan(0);
  expect(rowData.linkedInstituteTitle).toMatch(/\S+/);
  expect(rowData.addedBy).toMatch(/\S+/);
  expect(rowData.status.toLowerCase()).toContain('active');

  await courseListPage.closeCourseGroupDialog();
});

test('Course Group edit rejects blank Course Group name and keeps edit row open', async () => {
  await courseListPage.openCourseGroupDialog();
  await courseListPage.openCourseGroupForEdit(createdCourseGroupName);
  await courseListPage.fillEditingCourseGroupName('');
  await courseListPage.saveEditingCourseGroupExpectingValidation(
    /Please enter course group text to continue|enter course group|required/i,
  );
  await courseListPage.cancelEditingCourseGroup();
  await courseListPage.verifyCourseGroupRow(createdCourseGroupName, 'active');
  await courseListPage.closeCourseGroupDialog();
});

test.fixme('Course Group edit rejects duplicate Course Group name with validation message', async () => {
  secondCourseGroupName = `Auto_CG_${Date.now()}-DuplicateTarget`;

  await courseListPage.openCourseGroupDialog();
  await courseListPage.addCourseGroup(secondCourseGroupName);
  await courseListPage.openCourseGroupForEdit(secondCourseGroupName);
  await courseListPage.fillEditingCourseGroupName(createdCourseGroupName);
  await courseListPage.saveEditingCourseGroupExpectingValidation(
    /already|exist|duplicate|Course group/i,
  );
  await courseListPage.cancelEditingCourseGroup();
  await courseListPage.verifyCourseGroupRow(secondCourseGroupName, 'active');
  await courseListPage.closeCourseGroupDialog();
});

test('Course Group can be edited and updated name is shown in grid', async () => {
  const updatedCourseGroupName = `${createdCourseGroupName}-Edited`;

  await courseListPage.openCourseGroupDialog();
  await courseListPage.updateCourseGroupName(
    createdCourseGroupName,
    updatedCourseGroupName,
  );

  await expect(courseListPage.courseGroupRow(createdCourseGroupName)).toBeHidden({
    timeout: 5000,
  });
  await courseListPage.verifyCourseGroupRow(updatedCourseGroupName, 'active');
  createdCourseGroupName = updatedCourseGroupName;

  await courseListPage.closeCourseGroupDialog();
});

test('Course Group linked institute can be edited by adding another institute when available', async () => {
  await courseListPage.openCourseGroupDialog();
  await courseListPage.openCourseGroupForEdit(createdCourseGroupName);

  const beforeLinkedInstituteText =
    await courseListPage.editingCourseGroupLinkedInstituteText();

  await courseListPage.addEditingCourseGroupLinkedInstitute('NIS');
  await courseListPage.saveEditingCourseGroup();

  const rowData = await courseListPage.courseGroupRowData(createdCourseGroupName);

  expect(rowData.linkedInstituteCount).toMatch(/[12]/);
  expect(rowData.linkedInstituteTitle).toMatch(/VMEDULIFE|NIS|Institute/i);
  expect(beforeLinkedInstituteText).toMatch(/VMEDULIFE|Institute|Vm 3/i);

  await courseListPage.closeCourseGroupDialog();
});

test('Course Group edit rejects removing all linked institutes', async () => {
  await courseListPage.openCourseGroupDialog();
  await courseListPage.openCourseGroupForEdit(createdCourseGroupName);
  await courseListPage.removeAllEditingCourseGroupLinkedInstitutes();
  await courseListPage.saveEditingCourseGroupExpectingValidation(
    /institute|required|select|linked/i,
  );
  await courseListPage.cancelEditingCourseGroup();

  const rowData = await courseListPage.courseGroupRowData(createdCourseGroupName);

  expect(Number(rowData.linkedInstituteCount)).toBeGreaterThan(0);

  await courseListPage.closeCourseGroupDialog();
});

test('Course Group edit row shows linked institute selector and preserves linked institute in grid', async () => {
  await courseListPage.openCourseGroupDialog();
  await courseListPage.openCourseGroupForEdit(createdCourseGroupName);

  const editingLinkedInstituteText =
    await courseListPage.editingCourseGroupLinkedInstituteText();

  expect(editingLinkedInstituteText).toMatch(/VMEDULIFE|Institute|Vm 3/i);

  await courseListPage.cancelEditingCourseGroup();

  const rowData = await courseListPage.courseGroupRowData(createdCourseGroupName);

  expect(Number(rowData.linkedInstituteCount)).toBeGreaterThan(0);
  expect(rowData.linkedInstituteTitle).toMatch(/\S+/);

  await courseListPage.closeCourseGroupDialog();
});

test('Course Group status can be changed to inactive and grid shows inactive status', async () => {
  await courseListPage.openCourseGroupDialog();
  await courseListPage.updateCourseGroupStatus(createdCourseGroupName, 'Inactive');

  const rowData = await courseListPage.courseGroupRowData(createdCourseGroupName);

  expect(rowData.status.toLowerCase()).toContain('inactive');

  await courseListPage.closeCourseGroupDialog();
});

test('Inactive Course Group remains available in Add Course popup Course Group dropdown', async () => {
  await courseListPage.verifyCourseGroupAvailableInAddCourse(createdCourseGroupName);
});

test('Course Group status can be changed back to active and grid shows active status', async () => {
  await courseListPage.openCourseGroupDialog();
  await courseListPage.updateCourseGroupStatus(createdCourseGroupName, 'Active');

  const rowData = await courseListPage.courseGroupRowData(createdCourseGroupName);

  expect(rowData.status.toLowerCase()).toContain('active');

  await courseListPage.closeCourseGroupDialog();
});

test('Course Group edit cancellation keeps original grid data unchanged', async () => {
  const cancelledEditName = `${createdCourseGroupName}-Cancelled`;

  await courseListPage.openCourseGroupDialog();
  await courseListPage.openCourseGroupForEdit(createdCourseGroupName);
  await courseListPage.fillEditingCourseGroupName(cancelledEditName);
  await courseListPage.cancelEditingCourseGroup();

  await courseListPage.verifyCourseGroupRow(createdCourseGroupName, 'active');
  await expect(courseListPage.courseGroupRow(cancelledEditName)).toBeHidden({
    timeout: 5000,
  });

  await courseListPage.closeCourseGroupDialog();
});

test('Course Group add validates blank group name and keeps draft row editable', async () => {
  await courseListPage.openCourseGroupDialog();
  await courseListPage.clickAddCourseGroupRow();
  await courseListPage.saveCourseGroupRow();

  await courseListPage.expectToast(/Please enter course group text to continue/i);
  await expect(
    courseListPage.courseGroupModal().getByPlaceholder('Enter Course Group'),
  ).toBeVisible();

  await courseListPage.cancelCourseGroupRow();
  await courseListPage.closeCourseGroupDialog();
});

test('Course Group cancelled draft is not saved in Course Group list', async () => {
  const draftGroupName = `Cancelled_CG_${Date.now()}`;

  await courseListPage.openCourseGroupDialog();
  await courseListPage.clickAddCourseGroupRow();
  await courseListPage.fillCourseGroupName(draftGroupName);
  await courseListPage.cancelCourseGroupRow();

  await expect(courseListPage.courseGroupRow(draftGroupName)).toBeHidden({
    timeout: 5000,
  });
  await courseListPage.closeCourseGroupDialog();
});

test('Course Group modal closes and returns to Course List screen', async () => {
  await courseListPage.openCourseGroupDialog();
  await courseListPage.closeCourseGroupDialog();

  await expect(courseListPage.courseGroupModal()).toBeHidden();
  await courseListPage.verifyLoaded();
  await expect(courseListPage.courseGroupButton).toBeVisible();
  await expect(courseListPage.addCourseButton).toBeVisible();
});

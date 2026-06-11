class CourseObjectivePage {
  constructor(page) {
    this.page = page;

    this.addObjectiveButton = page.locator(
      'xpath=//*[normalize-space()="Objective Type"]/following::button[normalize-space()="Add"][1]'
    );
  }

  async selectObjectiveType(objectiveType) {
    await this.page
      .locator(
        `xpath=//*[normalize-space()="Objective Type"]/following::*[normalize-space()="${objectiveType}"][1]`
      )
      .click();
    await this.page
      .locator(
        `xpath=//*[normalize-space()="Objective Type"]/following::p[normalize-space()="${objectiveType}"][1]`
      )
      .waitFor({ state: 'visible', timeout: 10000 });
  }

  async addCourseObjective(objectiveData) {
    await this.selectObjectiveType('Course Objective');
    await this.addObjectiveButton.click();

    await this.page
      .getByPlaceholder('Enter Course Objective Id')
      .fill(objectiveData.id);
    await this.page
      .getByPlaceholder('Enter Course Objective Text')
      .fill(objectiveData.name);
    await this.page
      .getByPlaceholder('Enter Order Number')
      .fill(objectiveData.order);

    await this.submitOpenObjectiveForm();
    await this.verifyObjectiveAdded(objectiveData);
  }

  async editCourseObjective(objectiveData, updatedObjectiveData) {
    await this.selectObjectiveType('Course Objective');
    await this.openObjectiveForEdit(objectiveData);

    await this.page
      .getByPlaceholder('Enter Course Objective Text')
      .fill(updatedObjectiveData.name);
    await this.page
      .getByPlaceholder('Enter Order Number')
      .fill(updatedObjectiveData.order);

    await this.submitOpenEditForm();
    await this.verifyObjectiveAdded(updatedObjectiveData);
  }

  async addLearningObjective(objectiveData) {
    await this.selectObjectiveType('Learning Objective');
    await this.addObjectiveButton.click();

    await this.page
      .getByPlaceholder('Enter Learning Objective Id')
      .fill(objectiveData.id);
    await this.page
      .getByPlaceholder('Enter Learning Objective Text')
      .fill(objectiveData.name);
    await this.page
      .getByPlaceholder('Enter Order Number')
      .fill(objectiveData.order);
    await this.selectBloomLevel(objectiveData.bloomLevel);

    await this.submitOpenObjectiveForm();
    await this.verifyObjectiveAdded(objectiveData);
  }

  async editLearningObjective(objectiveData, updatedObjectiveData) {
    await this.selectObjectiveType('Learning Objective');
    await this.openObjectiveForEdit(objectiveData);

    await this.page
      .getByPlaceholder('Enter Learning Objective Text')
      .fill(updatedObjectiveData.name);
    await this.page
      .getByPlaceholder('Enter Order Number')
      .fill(updatedObjectiveData.order);

    await this.submitOpenEditForm();
    await this.verifyObjectiveAdded(updatedObjectiveData);
  }

  async selectBloomLevel(bloomLevel) {
    await this.page.locator(`input[name="${bloomLevel}"]`).last().check();
  }

  async submitOpenObjectiveForm() {
    await this.page
      .locator(
        'xpath=//input[contains(@placeholder,"Objective Id")]/following::button[normalize-space()="Add"][1]'
      )
      .click();
  }

  async submitOpenEditForm() {
    await this.page
      .locator(
        'xpath=//input[contains(@placeholder,"Objective Id")]/following::button[normalize-space()="Update"][1]'
      )
      .click();
  }

  async openObjectiveForEdit(objectiveData) {
    const row = this.objectiveRow(objectiveData);

    await row.waitFor({ state: 'visible', timeout: 10000 });
    await row.locator('span.editableOc', { hasText: objectiveData.id }).click();

    await this.page
      .getByText(/Edit .* Objective/i)
      .waitFor({ state: 'visible', timeout: 10000 });
  }

  objectiveRow(objectiveData) {
    return this.page
      .locator('tr')
      .filter({ hasText: objectiveData.id })
      .filter({ hasText: objectiveData.name })
      .first();
  }

  async verifyObjectiveAdded(objectiveData) {
    await this.objectiveRow(objectiveData).waitFor({
      state: 'visible',
      timeout: 30000,
    });
  }
}

module.exports = { CourseObjectivePage };

class SyllabusManagementPage {
  constructor(page) {
    this.page = page;

    this.managementPanel = page.locator('text=Syllabus Management');
    this.skillsTab = page.locator('p', { hasText: /^Skills$/ });
    this.outcomeTab = page.locator('p', { hasText: /^Outcome$/ });
    this.objectiveTab = page.locator('p', { hasText: /^Objective$/ });
    this.courseSyllabusTab = page.locator('p', { hasText: /^Course Syllabus$/ });
  }

  async openSkills() {
    await this.managementPanel.waitFor({ state: 'visible', timeout: 10000 });
    await this.skillsTab.click();
    await this.page.getByText('Skills Type').waitFor({
      state: 'visible',
      timeout: 10000,
    });
  }

  async openObjective() {
    await this.managementPanel.waitFor({ state: 'visible', timeout: 10000 });
    await this.objectiveTab.click();
    await this.page.getByText('Objective Type').waitFor({
      state: 'visible',
      timeout: 10000,
    });
  }

  async openOutcome() {
    await this.managementPanel.waitFor({ state: 'visible', timeout: 10000 });
    await this.outcomeTab.click();
    await this.page.getByText('Outcome Type').waitFor({
      state: 'visible',
      timeout: 10000,
    });
  }

  async openCourseSyllabus() {
    await this.managementPanel.waitFor({ state: 'visible', timeout: 10000 });
    await this.courseSyllabusTab.last().click();
    await this.page
      .locator('button:visible')
      .filter({ hasText: /^Add$/ })
      .first()
      .waitFor({ state: 'visible', timeout: 10000 });
  }
}

module.exports = { SyllabusManagementPage };

class SessionsClassesPage {
  constructor(page) {
    this.page = page;

    this.sessionsClassesText = /Session\/Classes|Sessions\/Classes|Session\/Classess|Sessions\/Classess/i;
    this.sidebarLink = page
      .getByRole('link', { name: /Click here to view Sessions\/Classes/i })
      .first();

    this.pageTitle = page
      .locator('h1, h2, h3, h4, h5, h6, p')
      .filter({ hasText: this.sessionsClassesText })
      .first();
  }

  async openFromSidebar() {
    if (await this.sidebarLink.isVisible({ timeout: 10000 }).catch(() => false)) {
      await this.sidebarLink.scrollIntoViewIfNeeded();
      await this.sidebarLink.click();
    } else {
      await this.page.goto(
        'https://preprod.vmedulife.com/modules/academicplanning/#/newcalender/managesessions'
      );
    }

    await this.verifyVisible();
  }

  async verifyVisible() {
    await this.page.waitForLoadState('domcontentloaded').catch(() => {});

    const titleVisible = await this.pageTitle
      .isVisible({ timeout: 10000 })
      .catch(() => false);

    if (titleVisible) {
      return;
    }

    await this.page
      .getByText(this.sessionsClassesText)
      .first()
      .waitFor({ state: 'visible', timeout: 10000 });
  }

  async addRegularSession(data) {
    await this.openAddSessionsForm();
    await this.selectRegularSession();
    await this.verifyDefaultAcademicYear(data.academicYear);
    await this.verifyDefaultInstitute(data.institute);
    await this.selectAddSessionProgram(data.program);
    await this.selectAddSessionGroup(data.groupSemester);
    await this.selectAddSessionCourse(data.course);
    await this.selectFaculty(data.faculty);
    await this.fillSessionDateRange(data.date);
    await this.fillTodayWeeklyTimetable(data.dayName, data.startTime, data.endTime);
    await this.selectClassroomDetails();
    await this.checkRule('Allow overlapping of sessions');
    await this.submitAddSession();
  }

  async openAddSessionsForm() {
    await this.page.getByText('Calender View', { exact: true }).click();
    await this.page
      .getByRole('button', { name: /Add Session/i })
      .waitFor({ state: 'visible', timeout: 15000 });
    await this.page.getByRole('button', { name: /Add Session/i }).click();
    await this.page.getByText('Add Sessions', { exact: true }).click();
    await this.page
      .getByText('Add Weekly Time Table', { exact: true })
      .waitFor({ state: 'visible', timeout: 15000 });
  }

  async selectRegularSession() {
    await this.page.getByText('Regular Session', { exact: true }).first().click();
  }

  async verifyDefaultAcademicYear(expectedYear) {
    await this.expectSelectValueText(this.addSessionBasicSelect(0), expectedYear);
  }

  async verifyDefaultInstitute(expectedInstitute) {
    await this.expectSelectValueText(this.addSessionBasicSelect(1), expectedInstitute);
  }

  async selectAddSessionProgram(program) {
    await this.selectByText(this.addSessionBasicSelect(2), program);
  }

  async selectAddSessionGroup(groupSemester) {
    const groupSelect = this.addSessionBasicSelect(3);

    await this.waitForSelectOption(groupSelect, groupSemester);
    await this.selectByText(groupSelect, groupSemester);
  }

  async selectAddSessionCourse(course) {
    const courseSelect = this.addSessionBasicSelect(4);

    await this.waitForSelectOption(courseSelect, course);
    await this.selectByText(courseSelect, course);
  }

  async selectFaculty(faculty) {
    const facultyInput = this.page
      .locator(
        'xpath=//*[normalize-space()="Basic Details"]/following::*[normalize-space()="Faculty *"][1]/following::input[@role="combobox"][1]'
      )
      .first();

    await facultyInput.waitFor({ state: 'visible', timeout: 15000 });
    await facultyInput.fill(faculty.split(' ')[0]);

    const option = this.page
      .locator('[role="option"], [class*="option"], p, div')
      .filter({ hasText: new RegExp(faculty, 'i') })
      .first();

    await option.waitFor({ state: 'visible', timeout: 15000 });
    await option.click();
  }

  async fillSessionDateRange(date) {
    const dateInputs = this.page
      .locator('xpath=//*[normalize-space()="Basic Details"]/following::input[@type="date"]');

    await dateInputs.nth(0).fill(date);
    await dateInputs.nth(1).fill(date);
  }

  async fillTodayWeeklyTimetable(dayName, startTime, endTime) {
    const dayRow = this.page
      .locator('tr')
      .filter({ hasText: new RegExp(`^\\s*${dayName}\\s*`, 'i') })
      .filter({ has: this.page.locator('input[type="checkbox"]') })
      .first();

    await dayRow.waitFor({ state: 'visible', timeout: 15000 });
    await dayRow.locator('input[type="checkbox"]').first().check({ force: true });

    const timeInputs = dayRow.locator('input[type="time"]');

    await timeInputs.nth(0).fill(startTime);
    await timeInputs.nth(1).fill(endTime);
  }

  async selectClassroomDetails() {
    const buildingSelect = this.classroomSelectAfterLabel('Building');
    const floorSelect = this.classroomSelectAfterLabel('Floor');
    const classroomSelect = this.classroomSelectAfterLabel('Classroom');

    await this.selectFirstAvailableOption(buildingSelect);
    await this.waitForEnabledSelectWithOptions(floorSelect);
    await this.selectFirstAvailableOption(floorSelect);
    await this.waitForEnabledSelectWithOptions(classroomSelect);
    await this.selectFirstAvailableOption(classroomSelect);
  }

  async checkRule(ruleText) {
    const checkbox = this.page
      .locator(
        `xpath=//*[normalize-space()="Rules"]/following::*[contains(normalize-space(), "${ruleText}")][1]/preceding::input[@type="checkbox"][1]`
      )
      .first();

    await checkbox.check({ force: true });
  }

  async submitAddSession() {
    await this.page
      .locator('button')
      .filter({ hasText: /^Add$/ })
      .last()
      .click({ force: true });
    await this.confirmIfPromptAppears();
    await this.page.waitForLoadState('domcontentloaded').catch(() => {});
  }

  addSessionBasicSelect(index) {
    return this.page.locator('select:visible').nth(index + 5);
  }

  classroomSelectAfterLabel(label) {
    return this.page
      .locator(
        `xpath=//*[normalize-space()="Classroom Details"]/following::*[normalize-space()="${label}" or normalize-space()="${label} *"][1]/following::select[1]`
      )
      .first();
  }

  async expectSelectValueText(locator, expectedText) {
    await locator.waitFor({ state: 'visible', timeout: 15000 });

    const selectedText = await locator.evaluate((select) => {
      return select.options[select.selectedIndex]?.text.trim();
    });

    if (selectedText !== expectedText) {
      throw new Error(`Expected selected value "${expectedText}" but found "${selectedText}"`);
    }
  }

  async selectByText(locator, value) {
    await locator.waitFor({ state: 'visible', timeout: 15000 });
    await this.waitForSelectOption(locator, value);
    await locator.evaluate((select, expected) => {
      const normalizedExpected = expected.trim().toLowerCase();
      const option = [...select.options].find((item) => {
        const text = item.text.trim().toLowerCase();

        return text === normalizedExpected || text.includes(normalizedExpected);
      });

      if (!option) {
        throw new Error(`Option "${expected}" was not found`);
      }

      select.value = option.value;
      option.selected = true;
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }, value);
  }

  async waitForSelectOption(locator, value) {
    await locator.waitFor({ state: 'visible', timeout: 15000 });
    await this.page.waitForFunction(
      ([select, expected]) => {
        const normalizedExpected = expected.trim().toLowerCase();

        return [...select.options].some((item) => {
          const text = item.text.trim().toLowerCase();

          return text === normalizedExpected || text.includes(normalizedExpected);
        });
      },
      [await locator.elementHandle(), value],
      { timeout: 20000 }
    );
  }

  async waitForEnabledSelectWithOptions(locator) {
    await locator.waitFor({ state: 'visible', timeout: 15000 });
    await this.page.waitForFunction(
      (select) => !select.disabled && [...select.options].some((option) => option.value),
      await locator.elementHandle(),
      { timeout: 20000 }
    );
  }

  async selectFirstAvailableOption(locator) {
    await locator.waitFor({ state: 'visible', timeout: 15000 });
    await locator.evaluate((select) => {
      const option = [...select.options].find((item) => item.value);

      if (!option) {
        throw new Error('No selectable option was found');
      }

      select.value = option.value;
      option.selected = true;
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  async confirmIfPromptAppears() {
    const confirmButton = this.page
      .locator('button')
      .filter({ hasText: /^(Yes|Ok|OK|Confirm)$/ })
      .first();

    if (await confirmButton.isVisible({ timeout: 3000 }).catch(() => false)) {
      await confirmButton.click();
    }
  }
}

module.exports = { SessionsClassesPage };

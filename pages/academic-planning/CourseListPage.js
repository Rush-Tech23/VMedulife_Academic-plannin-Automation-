const { expect } = require('@playwright/test');
const { AcademicPlanningPage } = require('../AcademicPlanningPage');

class CourseListPage {
  constructor(page) {
    this.page = page;
    this.academicPage = new AcademicPlanningPage(page);

    this.courseListTab = page.getByRole('heading', {
      name: 'Course List',
      exact: true,
    });
    this.semesterCourseListTab = page.getByRole('heading', {
      name: 'Semester Course List',
    });
    this.courseWiseTab = page.getByRole('heading', {
      name: 'Course wise Student & Faculty',
    });
    this.courseSelectionTemplateTab = page.getByRole('heading', {
      name: 'Course Selection Template',
    });

    this.title = page.getByText('Academic Year wise list of all courses');
    this.searchInput = page.getByPlaceholder('Search by Course Name, Course Code');
    this.instituteFilter = page.locator('select').filter({
      hasText: /Select Institute|VMEDULIFE INSTITUTE|NIS Software/i,
    }).first();
    this.statusFilter = page.locator('select').filter({
      hasText: /Active|Inactive/i,
    }).first();
    this.entriesPerPageDropdown = page.locator('select').filter({
      hasText: /10|25|40|100|250/,
    }).last();

    this.courseGroupButton = page.getByRole('button', { name: 'Course Group' });
    this.addCourseButton = page.getByRole('button', { name: 'Add Course' });
    this.printButton = page.getByRole('button', { name: 'Print' });
    this.importButton = page.getByRole('button', { name: 'Import' });
    this.exportButton = page.getByRole('button', { name: /Export/i });
    this.sortButton = page.locator('img[alt="Click to sort data."]').locator('..');
    this.advancedFilterButton = page
      .locator('img[alt="Click to see advance filters."]')
      .locator('..');

    this.table = page.locator('table', { hasText: 'Course Code' }).first();
    this.tableRows = this.table.locator('tbody tr');
    this.totalRecordsText = page.getByText(/Total Records\s*:/i);

    this.courseNameInput = page.getByRole('textbox', {
      name: 'Enter Course Name',
    });
    this.courseCreditsInput = page.getByPlaceholder('Enter Course Credits');
    this.courseIndexInput = page.getByPlaceholder('Enter Course Index');
    this.courseCodeInput = page.getByRole('textbox', {
      name: 'Enter Course Code',
    });
    this.courseTypeDropdown = page.locator(
      'xpath=//h3[normalize-space()="Add Course"]/following::*[normalize-space()="Course Type *"][1]/following::select[1]',
    );
    this.customCourseTypeDropdown = page.locator(
      'xpath=//h3[normalize-space()="Add Course"]/following::*[normalize-space()="Custom Course Type"][1]/following::select[1]',
    );
    this.courseGroupDropdown = page.locator(
      'xpath=//h3[normalize-space()="Add Course"]/following::*[normalize-space()="Course Group"][1]/following::select[1]',
    );
    this.learningTypeDropdown = page.locator(
      'xpath=//h3[normalize-space()="Add Course"]/following::*[normalize-space()="Learning Type"][1]/following::select[1]',
    );
    this.courseStatusDropdown = page.locator(
      'xpath=//*[normalize-space()="Course Status"][1]/following::select[1]',
    );
    this.linkedInstituteDropdown = page.locator(
      'xpath=//h3[normalize-space()="Add Course"]/following::*[normalize-space()="Linked Institute"][1]/following::*[@role="combobox"][1]',
    );
    this.submitCourseButton = page.locator(
      'xpath=//h3[normalize-space()="Add Course"]/following::button[normalize-space()="Add Course"][1]',
    );
    this.cancelCourseButton = page.locator(
      'xpath=//h3[normalize-space()="Add Course"]/following::button[normalize-space()="Cancel"][1]',
    );
    this.updateCourseButton = page.getByRole('button', {
      name: /Update Course|Update/i,
    });
  }

  async open() {
    await this.academicPage.navigateToModule();
    await this.academicPage.openAssignedCourses();
    await this.academicPage.ensureAdminView();
    await this.verifyLoaded();
  }

  async openCourseListScreen() {
    const courseListUrl =
      'https://preprod.vmedulife.com/moduleversions/academicplanning/V1/#/courseListScreen';
    let lastError;

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      await this.page.goto(courseListUrl, { waitUntil: 'domcontentloaded' })
        .catch((error) => {
          lastError = error;
        });
      await this.page.waitForLoadState('networkidle', { timeout: 15000 })
        .catch(() => {});

      if (await this.isLoaded()) {
        return;
      }

      const courseListCard = this.page.locator('a[href="#/courseListScreen"]').first();

      if (await courseListCard.isVisible({ timeout: 5000 }).catch(() => false)) {
        await courseListCard.evaluate((element) => element.click()).catch((error) => {
          lastError = error;
        });
        await this.page.waitForLoadState('networkidle', { timeout: 15000 })
          .catch(() => {});

        if (await this.isLoaded()) {
          return;
        }
      }

      await this.page.waitForTimeout(3000 * attempt);
    }

    throw new Error(
      `Course List did not load after retries. Preprod may be deploying or slow. Last error: ${lastError?.message ?? 'none'}`,
    );
  }

  async isLoaded() {
    return (
      await this.searchInput.isVisible({ timeout: 1000 }).catch(() => false)
    ) && (
      await this.table.isVisible({ timeout: 1000 }).catch(() => false)
    );
  }

  async verifyLoaded() {
    await expect(this.courseListTab).toBeVisible({ timeout: 15000 });
    await expect(this.title).toBeVisible({ timeout: 15000 });
    await expect(this.searchInput).toBeVisible({ timeout: 15000 });
    await expect(this.table).toBeVisible({ timeout: 15000 });
  }

  async verifyUiComponents() {
    await expect(this.courseListTab).toBeVisible();
    await expect(this.semesterCourseListTab).toBeVisible();
    await expect(this.courseWiseTab).toBeVisible();
    await expect(this.courseSelectionTemplateTab).toBeVisible();
    await expect(this.searchInput).toBeVisible();
    await expect(this.instituteFilter).toBeVisible();
    await expect(this.statusFilter).toBeVisible();
    await expect(this.courseGroupButton).toBeVisible();
    await expect(this.addCourseButton).toBeVisible();
    await expect(this.printButton).toBeVisible();
    await expect(this.importButton).toBeVisible();
    await expect(this.exportButton).toBeVisible();
    await expect(this.table).toBeVisible();

    for (const header of [
      'Sr.No.',
      'Course Index',
      'Course Code',
      'Course Name',
      'Course Credits',
      'Course Type',
      'Source',
      'Linked Institutes',
      'Course Group',
      'Learning Type',
      'Linked Semester',
      'Last Modified By',
      'Status',
    ]) {
      await expect(this.table.getByText(header, { exact: true })).toBeVisible();
    }
  }

  async clickAddCourse() {
    await this.addCourseButton.click();
    await this.courseNameInput.waitFor({ state: 'visible', timeout: 10000 });
  }

  async fillCourseForm(data) {
    await this.courseNameInput.fill(data.name ?? '');
    await this.courseCreditsInput.fill(data.credits ?? '');
    await this.selectDropdown(this.courseTypeDropdown, data.type);
    await this.selectDropdown(this.customCourseTypeDropdown, data.customType, {
      optional: true,
    });
    await this.selectDropdown(this.courseTypeDropdown, data.type);
    await this.courseIndexInput.fill(data.index ?? '');
    await this.courseCodeInput.fill(data.code ?? '');
    await this.selectDropdown(this.courseGroupDropdown, data.group, {
      optional: true,
    });
    await this.selectDropdown(this.learningTypeDropdown, data.learningType, {
      optional: true,
    });
    await this.selectDropdown(this.linkedInstituteDropdown, data.linkedInstitute);
  }

  async submitCourse() {
    await this.submitCourseButton.click();
    await this.courseNameInput.waitFor({ state: 'hidden', timeout: 15000 });
  }

  async submitCourseExpectingValidation() {
    await this.submitCourseButton.click();
    await expect(this.courseNameInput).toBeVisible({ timeout: 5000 });
  }

  async cancelCourseForm() {
    await this.cancelCourseButton.click();
    await this.courseNameInput.waitFor({ state: 'hidden', timeout: 10000 });
  }

  async searchCourse(value) {
    await this.searchInput.fill('');
    await this.searchInput.fill(value);
    await this.page.keyboard.press('Enter');
    await this.page.waitForTimeout(1000);
  }

  courseRow(value) {
    return this.table.locator('tbody tr', { hasText: value }).first();
  }

  async verifyCourseVisible(courseData) {
    const row = this.courseRow(courseData.code);

    await expect(row).toBeVisible({ timeout: 15000 });
    await expect(row).toContainText(courseData.name);
    await expect(row).toContainText(courseData.code);
  }

  async verifyCourseNotVisible(value) {
    await expect(this.courseRow(value)).toBeHidden({ timeout: 10000 });
  }

  async verifyNoRecordsOrEmptyGrid() {
    const rowCount = await this.visibleRowCount();

    if (rowCount === 0) {
      return;
    }

    await expect(this.page.locator('body')).toContainText(
      /No\s*Records|No\s*Data|No\s*course|Total Records\s*:\s*0/i,
    );
  }

  async openCourse(courseName) {
    const row = this.courseRow(courseName);

    await expect(row).toBeVisible({ timeout: 15000 });
    await row.getByText(courseName, { exact: true }).click();
    await this.courseNameInput.waitFor({ state: 'visible', timeout: 10000 });
  }

  async updateCourseName(courseName) {
    await this.courseNameInput.fill(courseName);
    await this.updateCourseButton.click();
    await this.courseNameInput.waitFor({ state: 'hidden', timeout: 15000 });
  }

  async updateCourseStatus(status) {
    await this.selectNativeDropdown(this.courseStatusDropdown, status);
    await this.updateCourseButton.click();
    await this.courseNameInput.waitFor({ state: 'hidden', timeout: 15000 });
    await this.waitForTableToSettle();
  }

  async selectCourseRow(value) {
    const row = this.courseRow(value);

    await expect(row).toBeVisible({ timeout: 15000 });
    await row.locator('input[type="checkbox"]').first().check({ force: true });
    await expect(this.page.locator('.deleteComponent').filter({ hasText: /Active|Inactive/i }).first())
      .toBeVisible({ timeout: 10000 });
  }

  async updateSelectedCourseStatus(status) {
    const action = this.page
      .locator('.deleteComponent')
      .filter({ hasText: new RegExp(`^\\s*${this.escapeRegExp(status)}\\s*$`, 'i') })
      .first();

    await expect(action).toBeVisible({ timeout: 10000 });
    await action.click({ force: true });
    await this.expectToast(
      new RegExp(`Course marked as ${this.escapeRegExp(status.toLowerCase())} successfully`, 'i'),
    );
    await this.waitForTableToSettle();
  }

  async selectInstitute(value) {
    await this.selectNativeDropdown(this.instituteFilter, value);
    await this.waitForTableToSettle();
  }

  async selectStatus(value) {
    await this.selectNativeDropdown(this.statusFilter, value);
    await this.waitForTableToSettle();
  }

  async selectEntriesPerPage(value) {
    await this.selectNativeDropdown(this.entriesPerPageDropdown, String(value));
    await this.waitForTableToSettle();
  }

  async visibleRowCount() {
    return this.tableRows.evaluateAll((rows) =>
      rows.filter((row) => row.textContent.trim().length > 0).length,
    );
  }

  async visibleColumnValues(columnIndex) {
    return this.tableRows.evaluateAll((rows, index) =>
      rows
        .filter((row) => row.textContent.trim().length > 0)
        .map((row) => row.querySelectorAll('td')[index]?.textContent.trim())
        .filter(Boolean),
    columnIndex);
  }

  async visibleGridData() {
    return this.tableRows.evaluateAll((rows) =>
      rows
        .filter((row) => row.textContent.trim().length > 0)
        .map((row) => {
          const cells = [...row.querySelectorAll('td')].map((cell) =>
            cell.textContent.trim().replace(/\s+/g, ' '),
          );

          return {
            code: cells[3] ?? '',
            name: cells[4] ?? '',
            lastModifiedBy: cells[12] ?? '',
            status: cells[13] ?? '',
          };
        }),
    );
  }

  async courseRowData(value) {
    const row = this.courseRow(value);

    await expect(row).toBeVisible({ timeout: 15000 });

    return row.evaluate((element) => {
      const cells = [...element.querySelectorAll('td')].map((cell) =>
        cell.textContent.trim().replace(/\s+/g, ' '),
      );

      return {
        srNo: cells[1] ?? '',
        index: cells[2] ?? '',
        code: cells[3] ?? '',
        name: cells[4] ?? '',
        credits: cells[5] ?? '',
        type: cells[6] ?? '',
        source: cells[7] ?? '',
        linkedInstitutes: cells[8] ?? '',
        group: cells[9] ?? '',
        learningType: cells[10] ?? '',
        linkedSemester: cells[11] ?? '',
        lastModifiedBy: cells[12] ?? '',
        status: cells[13] ?? '',
      };
    });
  }

  async lastModifiedDetails(value) {
    const rowData = await this.courseRowData(value);
    const text = rowData.lastModifiedBy;
    const match = text.match(
      /^(.*?)\s*\|\s*(\d{1,2}(?:st|nd|rd|th)?\s+\w{3},\s+\d{4})\s+(\d{1,2}:\d{2}\s*[AP]M)$/i,
    );

    return {
      text,
      name: match?.[1]?.trim() ?? '',
      date: match?.[2]?.trim() ?? '',
      time: match?.[3]?.replace(/\s+/g, ' ').trim() ?? '',
      timestampMs: match
        ? this.parseDisplayedDateTime(`${match[2]} ${match[3]}`)
        : Number.NaN,
    };
  }

  async verifyLastModifiedBy(value, options = {}) {
    const details = await this.lastModifiedDetails(value);

    expect(details.name).toMatch(/\S+/);
    expect(details.date).toMatch(/\d{1,2}(st|nd|rd|th)?\s+\w{3},\s+\d{4}/i);
    expect(details.time).toMatch(/\d{1,2}:\d{2}\s*[AP]M/i);
    expect(Number.isNaN(details.timestampMs)).toBe(false);

    if (options.expectedUserPattern) {
      expect(details.name).toMatch(options.expectedUserPattern);
    }

    return details;
  }

  async verifyLastModifiedWithinActionWindow(value, actionWindow, options = {}) {
    const details = await this.verifyLastModifiedBy(value, options);
    const toleranceMs = options.toleranceMs ?? 60000;

    expect(details.timestampMs).toBeGreaterThanOrEqual(
      actionWindow.startedAt.getTime() - toleranceMs,
    );
    expect(details.timestampMs).toBeLessThanOrEqual(
      actionWindow.endedAt.getTime() + toleranceMs,
    );

    return details;
  }

  parseDisplayedDateTime(value) {
    const normalized = String(value)
      .replace(/(\d{1,2})(st|nd|rd|th)/i, '$1')
      .replace(',', '')
      .replace(/\s+/g, ' ')
      .trim();

    return new Date(normalized).getTime();
  }

  lastModifiedCell(value) {
    return this.courseRow(value).locator('td').nth(12);
  }

  async openActivityLogForCourse(value) {
    const cell = this.lastModifiedCell(value);

    await expect(cell).toBeVisible({ timeout: 15000 });
    await cell.click({ force: true });
    await expect(this.page.locator('body')).toContainText(
      /Course List Activities/i,
      { timeout: 10000 },
    );
  }

  async verifyActivityLogForCourse(courseData, expectedLastModified) {
    const activitySection = this.page
      .locator('body')
      .filter({ hasText: /Course List Activities/i });

    await expect(activitySection).toContainText(
      new RegExp(this.escapeRegExp(courseData.code), 'i'),
      { timeout: 10000 },
    ).catch(async () => {
      await expect(activitySection).toContainText(
        new RegExp(this.escapeRegExp(courseData.name), 'i'),
        { timeout: 10000 },
      );
    });

    await expect(activitySection).toContainText(
      new RegExp(this.escapeRegExp(expectedLastModified.name), 'i'),
    );
    await expect(activitySection).toContainText(
      new RegExp(this.escapeRegExp(expectedLastModified.time), 'i'),
    );
  }

  async latestActivityRow() {
    await expect(this.page.locator('body')).toContainText(/Course List Activities/i, {
      timeout: 10000,
    });

    return expect
      .poll(() => this.readLatestActivityRow(), { timeout: 10000 })
      .not.toBeNull()
      .then(() => this.readLatestActivityRow());
  }

  async readLatestActivityRow() {
    return this.page.locator('table').evaluateAll((tables) => {
      const activityTable = tables.find((table) => {
        const text = table.textContent.replace(/\s+/g, ' ');

        return /Title/i.test(text) && /Date\s*(And|&)?\s*Time/i.test(text)
          && /Operation/i.test(text);
      });

      if (!activityTable) {
        return null;
      }

      const row = [...activityTable.querySelectorAll('tbody tr')]
        .find((item) => item.textContent.trim().length > 0);

      if (!row) {
        return null;
      }

      const cells = [...row.querySelectorAll('td')].map((cell) =>
        cell.textContent.trim().replace(/\s+/g, ' '),
      );

      return {
        text: row.textContent.trim().replace(/\s+/g, ' '),
        cells,
        title: cells[1] ?? cells[2] ?? '',
        dateTime: cells[2] ?? cells[3] ?? '',
        operation: cells[3] ?? cells[4] ?? '',
        faculty: cells[4] ?? cells[5] ?? '',
      };
    });
  }

  async verifyLatestActivityForCourse(courseData, expectedLastModified, options = {}) {
    const latestActivity = await this.latestActivityRow();

    expect(latestActivity).toBeTruthy();
    expect(latestActivity.text).toMatch(
      new RegExp(`${this.escapeRegExp(courseData.code)}|${this.escapeRegExp(courseData.name)}`, 'i'),
    );
    expect(latestActivity.text).toMatch(
      new RegExp(this.escapeRegExp(expectedLastModified.name), 'i'),
    );
    expect(latestActivity.text).toMatch(
      new RegExp(this.escapeRegExp(expectedLastModified.time), 'i'),
    );

    if (options.titlePattern) {
      expect(latestActivity.text).toMatch(options.titlePattern);
    }

    if (options.operationPattern) {
      expect(latestActivity.text).toMatch(options.operationPattern);
    }

    return latestActivity;
  }

  async closeActivityLog() {
    const activityPanel = this.page.locator('body').filter({
      hasText: /Course List Activities|Activities/i,
    });
    const activityClose = this.page
      .locator('xpath=//*[normalize-space()="Activities"]/following::img[1]')
      .first();

    if (await activityClose.isVisible({ timeout: 1000 }).catch(() => false)) {
      await activityClose.evaluate((element) => element.click()).catch(() => {});
      await this.page.waitForTimeout(500);
    } else if (await activityPanel.isVisible({ timeout: 1000 }).catch(() => false)) {
      await this.page.keyboard.press('Escape').catch(() => {});
      await this.page.waitForTimeout(500);
    }

    await this.page.goto(
      'https://preprod.vmedulife.com/moduleversions/academicplanning/V1/#/courseListScreen',
      { waitUntil: 'domcontentloaded' },
    );
    await this.verifyLoaded();
  }

  linkedInstitutesCell(value) {
    return this.courseRow(value).locator('td').nth(8);
  }

  linkedSemesterCell(value) {
    return this.courseRow(value).locator('td').nth(11);
  }

  async openLinkedInstitutesForCourse(value) {
    const cell = this.linkedInstitutesCell(value);

    await expect(cell).toBeVisible({ timeout: 15000 });
    await cell.locator('span, a, button').first().click({ force: true }).catch(async () => {
      await cell.click({ force: true });
    });
    await expect(this.page.locator('body')).toContainText(/Linked Institute/i, {
      timeout: 15000,
    });
    await expect(this.page.locator('body')).toContainText(/Institute Short Name/i, {
      timeout: 15000,
    });
  }

  async verifyLinkedInstituteDialog(expectedInstitute) {
    const linkedInstituteSection = this.page
      .locator('body')
      .filter({ hasText: /Linked Institute/i });

    await expect(linkedInstituteSection).toContainText(new RegExp(this.escapeRegExp(expectedInstitute), 'i'), {
      timeout: 10000,
    });
  }

  async linkedInstituteCount(value) {
    const rowData = await this.courseRowData(value);

    return Number(rowData.linkedInstitutes);
  }

  async openLinkMoreInstitutesForm() {
    if (await this.page.getByText('Select Institute', { exact: true })
      .isVisible({ timeout: 1000 }).catch(() => false)) {
      return;
    }

    const linkMore = this.page.getByText('Link more institutes', { exact: true });

    await linkMore.waitFor({ state: 'visible', timeout: 15000 });
    await linkMore.evaluate((element) => element.click());
    await expect(this.page.locator('body')).toContainText(/Select Institute/i, {
      timeout: 10000,
    });
  }

  async cancelLinkMoreInstitutesForm() {
    await this.page
      .locator('button, a, span, div')
      .filter({ hasText: /^Cancel$/i })
      .last()
      .evaluate((element) => element.click());
    await expect(this.page.locator('body')).not.toContainText(/Select\.\.\./i, {
      timeout: 10000,
    });
  }

  async selectInstituteToLink(instituteName) {
    const combo = this.page.locator('[role="combobox"]').last();

    await combo.click();
    await combo.fill('').catch(() => {});
    await this.page.keyboard.type(instituteName);

    const option = this.page
      .locator('[role="option"], [class*="option"]')
      .filter({ hasText: new RegExp(this.escapeRegExp(instituteName), 'i') })
      .first();

    await option.waitFor({ state: 'visible', timeout: 10000 });
    await option.click();
  }

  async linkSelectedInstitute() {
    await this.page
      .locator('button, a, span, div')
      .filter({ hasText: /^Link$/i })
      .last()
      .evaluate((element) => element.click());
    await this.waitForTableToSettle();
  }

  async verifyLinkMoreWithoutSelectionValidation() {
    await this.linkSelectedInstitute();
    await expect(this.page.locator('body')).toContainText(/Select Institute|Select\.\.\.|required|Please/i, {
      timeout: 10000,
    });
  }

  async isLinkInstituteOptionAvailable(instituteName) {
    await this.openLinkMoreInstitutesForm();
    const combo = this.page.locator('[role="combobox"]').last();

    await combo.click();
    await combo.fill('').catch(() => {});
    await this.page.keyboard.type(instituteName);
    await this.page.waitForTimeout(700);

    const option = this.page
      .locator('[role="option"], [class*="option"]')
      .filter({ hasText: new RegExp(this.escapeRegExp(instituteName), 'i') })
      .first();
    const isAvailable = await option.isVisible({ timeout: 2000 }).catch(() => false);

    await this.page.keyboard.press('Escape').catch(() => {});
    return isAvailable;
  }

  async closeLinkedInstituteDetails() {
    await this.page.goto(
      'https://preprod.vmedulife.com/moduleversions/academicplanning/V1/#/courseListScreen',
      { waitUntil: 'domcontentloaded' },
    );
    await this.verifyLoaded();
  }

  async openLinkedSemesterForCourse(value) {
    const cell = this.linkedSemesterCell(value);

    await expect(cell).toBeVisible({ timeout: 15000 });
    await cell.getByText(/View|\d+/i).first().click();
    await expect(this.page.locator('#modalContainer.show, [role="dialog"]').last())
      .toBeVisible({ timeout: 10000 });
    await expect(this.page.locator('body')).toContainText(/Semester|Course/i);
  }

  async verifyLinkedSemesterDialog(expectedTextPattern) {
    const modal = this.page.locator('#modalContainer.show, [role="dialog"]').last();

    await expect(modal).toContainText(expectedTextPattern, { timeout: 10000 });
  }

  async verifyStatusColumn(expectedStatus) {
    const statuses = await this.visibleColumnValues(13);

    expect(statuses.length).toBeGreaterThan(0);
    for (const status of statuses) {
      expect(status.toLowerCase()).toContain(expectedStatus.toLowerCase());
    }
  }

  async verifyStatusFilterResult(expectedStatus) {
    const rowCount = await this.visibleRowCount();

    if (rowCount === 0) {
      await expect(this.page.locator('body')).toContainText(
        /No\s*Records|No\s*Data|Total Records\s*:\s*0/i,
      );
      return;
    }

    await this.verifyStatusColumn(expectedStatus);
  }

  async verifyPaginationCount(maxRows) {
    const rowCount = await this.visibleRowCount();

    expect(rowCount).toBeGreaterThan(0);
    expect(rowCount).toBeLessThanOrEqual(Number(maxRows));
  }

  async waitForGridRows() {
    await expect
      .poll(() => this.visibleRowCount(), {
        timeout: 30000,
      })
      .toBeGreaterThan(0);
  }

  async verifyPrintUsesCurrentGrid() {
    const printResult = await this.printCurrentGrid();
    const afterPrintCodes = await this.visibleColumnValues(3);

    expect(printResult.printed).toBe(true);
    expect(afterPrintCodes).toEqual(printResult.beforeGrid.map((row) => row.code));
  }

  async printCurrentGrid(options = {}) {
    const timeout = options.timeout ?? 10000;
    const beforeGrid = await this.visibleGridData();

    await this.installPrintCapture();
    await this.printButton.click();

    const printed = await expect
      .poll(() => this.page.evaluate(() => window.__courseListPrintCapture.called), {
        timeout,
      })
      .toBe(true)
      .then(() => true)
      .catch(() => false);

    const capturedRows = await this.page.evaluate(() =>
      window.__courseListPrintCapture.rows,
    );
    const callCount = await this.page.evaluate(() =>
      window.__courseListPrintCapture.callCount,
    );

    await this.clearPrintCapture();

    return {
      printed,
      callCount,
      beforeGrid,
      capturedRows,
    };
  }

  async installPrintCapture() {
    await this.page.evaluate(() => {
      const captureRows = () => {
        const courseTables = [...document.querySelectorAll('table')].filter((table) =>
          /Course Code/i.test(table.textContent),
        );
        const table = courseTables[0];

        if (!table) {
          return [];
        }

        return [...table.querySelectorAll('tbody tr')]
          .filter((row) => row.textContent.trim().length > 0)
          .map((row) => {
            const cells = [...row.querySelectorAll('td')].map((cell) =>
              cell.textContent.trim().replace(/\s+/g, ' '),
            );

            return {
              code: cells[3] || '',
              name: cells[4] || '',
              lastModifiedBy: cells[12] || '',
              status: cells[13] || '',
            };
          });
      };

      window.__courseListPrintCapture = {
        called: false,
        callCount: 0,
        rows: [],
      };

      const markPrinted = () => {
        window.__courseListPrintCapture.called = true;
        window.__courseListPrintCapture.callCount += 1;
        window.__courseListPrintCapture.rows = captureRows();
      };

      window.print = markPrinted;
      window.__courseListPrintPatchTimer = window.setInterval(() => {
        window.print = markPrinted;

        for (const frame of document.querySelectorAll('iframe')) {
          try {
            frame.contentWindow.print = markPrinted;
          } catch {
            // Cross-origin frames cannot be patched; ignore them.
          }
        }
      }, 50);
    });
  }

  async clearPrintCapture() {
    await this.page.evaluate(() => {
      window.clearInterval(window.__courseListPrintPatchTimer);
    });
  }

  async totalRecordsCount() {
    await expect(this.totalRecordsText).toBeVisible({ timeout: 10000 });

    const text = await this.totalRecordsText.textContent();
    const match = text.match(/Total Records\s*:\s*(\d+)/i);

    if (!match) {
      throw new Error(`Could not read total records count from "${text}"`);
    }

    return Number(match[1]);
  }

  async openExportMenu() {
    await this.exportButton.click();
    await expect(this.page.locator('body')).toContainText(/Export All|Export/i, {
      timeout: 10000,
    });
  }

  async downloadExportedEntries() {
    return this.downloadFromExportMenu(/^Export$/i);
  }

  async downloadAllExportedEntries() {
    return this.downloadFromExportMenu(/^Export All$/i);
  }

  async tryDownloadExportedEntries(timeout = 5000) {
    return this.tryDownloadFromExportMenu(/^Export$/i, timeout);
  }

  async downloadFromExportMenu(optionName) {
    await this.openExportMenu();

    const option = this.page
      .locator('p, a, button, [role="menuitem"], li')
      .filter({ hasText: optionName })
      .last();

    await expect(option).toBeVisible({ timeout: 10000 });

    const downloadPromise = this.page.waitForEvent('download');
    await option.click({ force: true });

    return downloadPromise;
  }

  async tryDownloadFromExportMenu(optionName, timeout = 5000) {
    await this.openExportMenu();

    const option = this.page
      .locator('p, a, button, [role="menuitem"], li')
      .filter({ hasText: optionName })
      .last();

    await expect(option).toBeVisible({ timeout: 10000 });

    const downloadPromise = this.page
      .waitForEvent('download', { timeout })
      .catch(() => null);
    await option.click({ force: true });

    return downloadPromise;
  }

  async openImportDialog() {
    await this.importButton.click();
    await expect(
      this.page.locator('input[type="file"], [role="dialog"], #modalContainer.show').first(),
    ).toBeVisible({ timeout: 10000 });
  }

  importModal() {
    return this.page.locator('#modalContainer.show').last();
  }

  async downloadSampleCsv() {
    await this.openImportDialog();

    const downloadPromise = this.page.waitForEvent('download');
    await this.importModal()
      .getByText(/Download Sample CSV File/i)
      .click();

    return downloadPromise;
  }

  async uploadImportCsv(filePath, courses) {
    const modal = this.importModal();
    const fileInput = modal.locator('input[type="file"]').first();
    const courseList = this.toCourseList(courses);

    await expect(fileInput).toBeAttached({ timeout: 10000 });
    await fileInput.setInputFiles(filePath);

    for (const courseData of courseList) {
      await expect(modal).toContainText(courseData.code, { timeout: 10000 });
      await expect(modal).toContainText(courseData.name, { timeout: 10000 });
    }
  }

  async proceedToImportVerification(courses) {
    const modal = this.importModal();
    const courseList = this.toCourseList(courses);

    await modal.getByRole('button', { name: /Proceed/i }).click();
    await expect(modal).toContainText(/Start Import/i, { timeout: 10000 });

    for (const courseData of courseList) {
      await this.expectImportInputValue(courseData.code);
      await this.expectImportInputValue(courseData.name);
    }

    await this.expectImportInputValue(courseList[0].type);
    await this.expectImportInputValue(courseList[0].credits);
    await expect(modal).toContainText(/Pending/i, { timeout: 10000 });
  }

  async expectImportInputValue(expectedValue) {
    const modal = this.importModal();

    await expect
      .poll(() => modal.locator('input').evaluateAll((inputs) =>
        inputs.map((input) => input.value),
      ), {
        timeout: 10000,
      })
      .toContain(expectedValue);
  }

  async verifyAndImportCourse(courses, courseToVerify, options = {}) {
    const modal = this.importModal();
    const courseList = this.toCourseList(courses);
    const importedCourseToVerify = courseToVerify ?? courseList[0];

    await modal.getByRole('button', { name: /^Verify$/i }).click();

    await this.waitForImportProgress('Verification', courseList.length);
    await this.waitForImportStatus('success', courseList.length);

    const importButton = modal
      .locator('button')
      .filter({ hasText: /^Import$/i })
      .last();

    await importButton.waitFor({ state: 'visible', timeout: 30000 });
    await expect(importButton).toBeEnabled({ timeout: 30000 });
    await importButton.click();

    await this.waitForImportProgress('Import', courseList.length);

    await this.closeImportDialog();
    await this.verifyLoaded();

    if (options.verifyGrid !== false) {
      await this.searchCourse(importedCourseToVerify.code);
      await this.verifyCourseVisible(importedCourseToVerify);
    }
  }

  async importCourseFromCsv(filePath, courses, courseToVerify, options = {}) {
    await this.uploadImportCsv(filePath, courses);
    await this.proceedToImportVerification(courses);
    await this.verifyAndImportCourse(courses, courseToVerify, options);
  }

  async verifyImportValidationFailure(filePath, courses, expectedErrorPattern) {
    const modal = this.importModal();
    const courseList = this.toCourseList(courses);

    await this.uploadImportCsv(filePath, courseList);
    await this.proceedToImportVerification(courseList);
    await modal.getByRole('button', { name: /^Verify$/i }).click();
    await expect(modal).toContainText(expectedErrorPattern, { timeout: 30000 });
    await this.expectImportDidNotSucceed(courseList.length);

    const importButton = modal
      .locator('button')
      .filter({ hasText: /^Import$/i })
      .last();

    if (await importButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await expect(importButton).toBeDisabled({ timeout: 10000 });
    }

    await this.closeImportDialog();
    await this.verifyLoaded();
  }

  async expectImportDidNotSucceed(expectedCount) {
    const modal = this.importModal();

    const successCount = await modal.locator('tbody tr').evaluateAll((rows) =>
      rows.filter((row) => row.textContent.toLowerCase().includes('success')).length,
    );

    expect(successCount).toBeLessThan(expectedCount);
  }

  async waitForImportProgress(label, expectedCount) {
    const modal = this.importModal();
    const progressPattern = new RegExp(
      `${label}\\s+Progress\\s*:\\s*${expectedCount}\\/${expectedCount}`,
      'i',
    );
    const timeout = Math.max(30000, expectedCount * 2000);

    await expect(modal).toContainText(progressPattern, { timeout });
  }

  async waitForImportStatus(expectedStatus, expectedCount) {
    const modal = this.importModal();

    await expect
      .poll(() => modal.locator('tbody tr').evaluateAll((rows, status) =>
      rows.filter((row) =>
        row.textContent.toLowerCase().includes(status.toLowerCase()),
      ).length,
      expectedStatus), {
        timeout: Math.max(30000, expectedCount * 2000),
      })
      .toBe(expectedCount);
  }

  toCourseList(courses) {
    return Array.isArray(courses) ? courses : [courses];
  }

  async verifyInvalidImportFile(filePath) {
    await this.openImportDialog();

    const modal = this.importModal();
    const fileInput = modal.locator('input[type="file"]').first();
    await expect(fileInput).toBeAttached({ timeout: 10000 });
    await fileInput.setInputFiles(filePath);

    const submitButton = modal
      .locator('button')
      .filter({ hasText: /Import|Upload|Submit/i })
      .last();

    if (await submitButton.isVisible().catch(() => false)) {
      await submitButton.click({ force: true });
    }

    await expect(this.page.locator('body')).toContainText(
      /invalid|error|failed|required|format|file/i,
      { timeout: 10000 },
    );
  }

  async openCourseGroup() {
    await this.courseGroupButton.click();
    await expect(this.page.locator('body')).toContainText(/Course Group/i);
  }

  courseGroupModal() {
    return this.page.locator('#modalContainer.show').last();
  }

  async openCourseGroupDialog() {
    await this.courseGroupButton.click();

    const modal = this.courseGroupModal();

    await expect(modal).toBeVisible({ timeout: 10000 });
    await expect(modal.locator('.modal-title')).toHaveText(/Course Group/i);
    await expect(modal.getByRole('button', { name: 'Add Course Group' }))
      .toBeVisible({ timeout: 10000 });
    await this.waitForCourseGroupRowsToLoad();
  }

  async waitForCourseGroupRowsToLoad() {
    const modal = this.courseGroupModal();

    await expect(modal.locator('.loading-container-small')).toBeHidden({
      timeout: 15000,
    }).catch(() => {});
  }

  async closeCourseGroupDialog() {
    const modal = this.courseGroupModal();

    if (!(await modal.isVisible({ timeout: 1000 }).catch(() => false))) {
      return;
    }

    await modal.locator('.modal-header span').filter({ hasText: /^x$/i }).click();
    await modal.waitFor({ state: 'hidden', timeout: 10000 });
  }

  async clickAddCourseGroupRow() {
    const modal = this.courseGroupModal();

    await modal.getByRole('button', { name: 'Add Course Group' }).click();
    await expect(modal.getByPlaceholder('Enter Course Group'))
      .toBeVisible({ timeout: 10000 });
  }

  async fillCourseGroupName(groupName) {
    await this.courseGroupModal()
      .getByPlaceholder('Enter Course Group')
      .fill(groupName);
  }

  async saveCourseGroupRow() {
    await this.courseGroupModal().locator('svg[data-icon="check"]').first().click();
  }

  async saveCourseGroupRowExpectingValidation(messagePattern) {
    await this.saveCourseGroupRow();
    await this.expectToast(messagePattern);
    await expect(this.courseGroupModal().getByPlaceholder('Enter Course Group'))
      .toBeVisible({ timeout: 10000 });
  }

  async cancelCourseGroupRow() {
    const modal = this.courseGroupModal();
    const addRow = modal
      .getByPlaceholder('Enter Course Group')
      .locator('xpath=ancestor::tr[1]');

    await addRow.locator('svg[data-icon="times"]').click();
    await expect(modal.getByPlaceholder('Enter Course Group')).toBeHidden({
      timeout: 10000,
    });
  }

  courseGroupRow(groupName) {
    return this.courseGroupModal()
      .locator(`xpath=.//tbody/tr[td[2][normalize-space()=${this.xpathLiteral(groupName)}]]`)
      .first();
  }

  async addCourseGroup(groupName) {
    await this.clickAddCourseGroupRow();
    await this.fillCourseGroupName(groupName);
    await this.saveCourseGroupRow();
    await this.expectToast(/Course group added successfully/i);
    await expect(this.courseGroupRow(groupName)).toBeVisible({ timeout: 15000 });
  }

  async verifyCourseGroupRow(groupName, expectedStatus = 'active') {
    const row = this.courseGroupRow(groupName);

    await expect(row).toBeVisible({ timeout: 15000 });
    await expect(row).toContainText(groupName);
    await expect(row).toContainText(new RegExp(expectedStatus, 'i'));
  }

  async courseGroupRowData(groupName) {
    const row = this.courseGroupRow(groupName);

    await expect(row).toBeVisible({ timeout: 15000 });

    return row.evaluate((element) => {
      const cells = [...element.querySelectorAll('td')];

      return {
        srNo: cells[0]?.textContent.trim().replace(/\s+/g, ' ') ?? '',
        groupName: cells[1]?.textContent.trim().replace(/\s+/g, ' ') ?? '',
        linkedInstituteCount:
          cells[2]?.textContent.trim().replace(/\s+/g, ' ') ?? '',
        linkedInstituteTitle: cells[2]?.getAttribute('title')?.trim() ?? '',
        addedBy: cells[3]?.textContent.trim().replace(/\s+/g, ' ') ?? '',
        status: cells[4]?.textContent.trim().replace(/\s+/g, ' ') ?? '',
      };
    });
  }

  async openCourseGroupForEdit(groupName) {
    const row = this.courseGroupRow(groupName);

    await expect(row).toBeVisible({ timeout: 15000 });
    await row.locator('td').nth(1).click();

    await expect(this.courseGroupEditingRow()).toBeVisible({ timeout: 10000 });
    await expect(this.courseGroupEditingRow().getByPlaceholder('Enter Course Group'))
      .toHaveValue(groupName, { timeout: 10000 });
  }

  courseGroupEditingRow() {
    return this.courseGroupModal()
      .getByPlaceholder('Enter Course Group')
      .locator('xpath=ancestor::tr[1]');
  }

  async fillEditingCourseGroupName(groupName) {
    await this.courseGroupEditingRow()
      .getByPlaceholder('Enter Course Group')
      .fill(groupName);
  }

  async selectEditingCourseGroupStatus(status) {
    await this.selectNativeDropdown(
      this.courseGroupEditingRow().locator('select').first(),
      status,
    );
  }

  async saveEditingCourseGroup() {
    await this.courseGroupEditingRow().locator('svg[data-icon="check"]').click();
    await this.expectToast(/Course group .*success|successfully/i);
  }

  async saveEditingCourseGroupExpectingValidation(messagePattern) {
    await this.courseGroupEditingRow().locator('svg[data-icon="check"]').click();
    await this.expectToast(messagePattern);
    await expect(this.courseGroupEditingRow().getByPlaceholder('Enter Course Group'))
      .toBeVisible({ timeout: 10000 });
  }

  async cancelEditingCourseGroup() {
    await this.courseGroupEditingRow().locator('svg[data-icon="times"]').click();
    await expect(this.courseGroupModal().getByPlaceholder('Enter Course Group'))
      .toBeHidden({ timeout: 10000 });
  }

  async updateCourseGroupName(currentName, updatedName) {
    await this.openCourseGroupForEdit(currentName);
    await this.fillEditingCourseGroupName(updatedName);
    await this.saveEditingCourseGroup();
    await this.verifyCourseGroupRow(updatedName);
  }

  async updateCourseGroupStatus(groupName, status) {
    await this.openCourseGroupForEdit(groupName);
    await this.selectEditingCourseGroupStatus(status);
    await this.saveEditingCourseGroup();
    await this.verifyCourseGroupRow(groupName, status);
  }

  async editingCourseGroupLinkedInstituteText() {
    return this.courseGroupEditingRow().evaluate((row) =>
      row.textContent.trim().replace(/\s+/g, ' '),
    );
  }

  async addEditingCourseGroupLinkedInstitute(optionText) {
    const row = this.courseGroupEditingRow();

    await row.locator('[role="combobox"]').click();
    await this.page.keyboard.type(optionText);

    const option = this.page.locator('[role="option"], [class*="option"]', {
      hasText: optionText,
    }).first();

    await option.waitFor({ state: 'visible', timeout: 10000 });
    await option.click();
  }

  async removeAllEditingCourseGroupLinkedInstitutes() {
    const row = this.courseGroupEditingRow();
    const removeButtons = row.locator('[aria-label^="Remove"]');

    while (await removeButtons.count()) {
      await removeButtons.first().click();
      await this.page.waitForTimeout(200);
    }
  }

  xpathLiteral(value) {
    const text = String(value);

    if (!text.includes("'")) {
      return `'${text}'`;
    }

    if (!text.includes('"')) {
      return `"${text}"`;
    }

    return `concat('${text.split("'").join(`', "\"", '`)}')`;
  }

  escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  async expectToast(messagePattern) {
    await expect(this.page.locator('body')).toContainText(messagePattern, {
      timeout: 10000,
    });
  }

  async verifyCourseGroupAvailableInAddCourse(groupName) {
    await this.closeCourseGroupDialog();
    await this.page.reload({ waitUntil: 'domcontentloaded' });
    await this.verifyLoaded();
    await this.clickAddCourse();

    await expect
      .poll(() =>
        this.courseGroupDropdown.evaluate((select, expectedGroupName) =>
          [...select.options]
            .map((option) => option.text.trim())
            .includes(expectedGroupName),
        groupName),
      {
        timeout: 15000,
      })
      .toBe(true);

    await this.cancelCourseForm();
  }

  async expectCourseGroupUnavailableInAddCourse(groupName) {
    await this.closeCourseGroupDialog();
    await this.page.reload({ waitUntil: 'domcontentloaded' });
    await this.verifyLoaded();
    await this.clickAddCourse();

    await expect
      .poll(() =>
        this.courseGroupDropdown.evaluate((select, expectedGroupName) =>
          [...select.options]
            .map((option) => option.text.trim())
            .includes(expectedGroupName),
        groupName),
      {
        timeout: 15000,
      })
      .toBe(false);

    await this.cancelCourseForm();
  }

  async closeImportDialog() {
    const modal = this.importModal();

    if (!(await modal.isVisible({ timeout: 2000 }).catch(() => false))) {
      return;
    }

    const headerCloseIcon = modal.locator('svg[data-icon="times"]').first();

    if (await headerCloseIcon.isVisible({ timeout: 3000 }).catch(() => false)) {
      const iconBox = await headerCloseIcon.boundingBox();

      if (iconBox) {
        await this.page.mouse.click(
          iconBox.x + iconBox.width / 2,
          iconBox.y + iconBox.height / 2,
        );
      }

      await modal.waitFor({ state: 'hidden', timeout: 10000 });
      return;
    }

    const closeIcon = modal
      .locator('.icon-cross, button, [role="button"], span, div')
      .filter({ hasText: /^(×|x|X)$/ })
      .last();

    if (await closeIcon.isVisible({ timeout: 3000 }).catch(() => false)) {
      await closeIcon.evaluate((element) => element.click());
      await modal.waitFor({ state: 'hidden', timeout: 10000 });
      return;
    }

    const modalBox = await modal.boundingBox();

    if (modalBox) {
      await this.page.mouse.click(modalBox.x + modalBox.width - 24, modalBox.y + 28);
      await modal.waitFor({ state: 'hidden', timeout: 10000 });
    }
  }

  async closeOpenDialog() {
    const modal = this.page.locator('#modalContainer.show').last();

    if (await modal.isVisible({ timeout: 1000 }).catch(() => false)) {
      const modalCloseIcon = modal.locator('.icon-cross').last();

      if (await modalCloseIcon.isVisible({ timeout: 1000 }).catch(() => false)) {
        await modalCloseIcon.evaluate((element) => element.click());
        await this.page.waitForTimeout(500);
        return;
      }

      await this.page.keyboard.press('Escape');
      await this.page.waitForTimeout(500);
      return;
    }

    const closeButton = this.page
      .locator('button, [role="button"], span, div')
      .filter({ hasText: /^(×|x|X|Cancel|Close)$/ })
      .first();

    if (await closeButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await closeButton.evaluate((element) => element.click());
      await this.page.waitForTimeout(500);
      return;
    }

    await this.page.keyboard.press('Escape');
    await this.page.waitForTimeout(500);
  }

  async openAdvancedFilters() {
    await this.advancedFilterButton.click();
    await expect(this.page.locator('body')).toContainText(/filter|course/i);
  }

  async selectDropdown(locator, value, options = {}) {
    await locator.waitFor({ state: 'visible', timeout: 10000 });

    const tagName = await locator.evaluate((element) =>
      element.tagName.toLowerCase(),
    );

    if (tagName === 'select') {
      await this.selectNativeDropdown(locator, value, options);
      return;
    }

    await this.selectReactDropdown(locator, value);
  }

  async selectNativeDropdown(locator, value, options = {}) {
    const timeout = options.timeout ?? 10000;
    const deadline = Date.now() + timeout;
    let selected = { ok: false, options: [] };

    do {
      selected = await locator.evaluate((select, expected) => {
        const normalizedExpected = String(expected).trim().toLowerCase();
        const option = [...select.options].find(
          (item) =>
            item.text.trim().toLowerCase() === normalizedExpected ||
            item.value.trim().toLowerCase() === normalizedExpected,
        );

        if (!option) {
          return {
            ok: false,
            options: [...select.options].map((item) => item.text.trim()),
          };
        }

        select.value = option.value;
        option.selected = true;
        select.dispatchEvent(new Event('input', { bubbles: true }));
        select.dispatchEvent(new Event('change', { bubbles: true }));

        return { ok: true };
      }, value);

      if (selected.ok || options.optional) {
        break;
      }

      await this.page.waitForTimeout(250);
    } while (Date.now() < deadline);

    if (!selected.ok && !options.optional) {
      throw new Error(
        `Option "${value}" was not found. Available options: ${selected.options.join(', ')}`,
      );
    }
  }

  async selectReactDropdown(locator, value) {
    await locator.click();
    await locator.fill(String(value)).catch(async () => {
      await this.page.keyboard.type(String(value));
    });

    const option = this.page.locator('[role="option"], [class*="option"]', {
      hasText: value,
    });

    await option.first().waitFor({ state: 'visible', timeout: 10000 });
    await option.first().click();
  }

  async waitForTableToSettle() {
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(800);
  }
}

module.exports = { CourseListPage };

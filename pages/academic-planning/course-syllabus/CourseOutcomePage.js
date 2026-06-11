class CourseOutcomePage {
  constructor(page) {
    this.page = page;

    this.addOutcomeButton = page.locator(
      'xpath=//*[normalize-space()="Outcome Type"]/following::button[normalize-space()="Add"][1]'
    );
  }

  async selectOutcomeType(outcomeType) {
    await this.page
      .locator(
        `xpath=//*[normalize-space()="Outcome Type"]/following::*[normalize-space()="${outcomeType}"][1]`
      )
      .click();
    await this.page
      .locator(
        `xpath=//*[normalize-space()="Outcome Type"]/following::p[normalize-space()="${outcomeType}"][1]`
      )
      .waitFor({ state: 'visible', timeout: 10000 });
  }

  async addCourseOutcome(outcomeData) {
    await this.selectOutcomeType('Course Outcome');
    await this.addOutcomeButton.click();

    await this.page
      .getByPlaceholder('Enter Course Outcome(CO/CLO) Id')
      .fill(outcomeData.id);
    await this.page
      .getByPlaceholder('Enter Course Outcome(CO/CLO) Text')
      .fill(outcomeData.name);
    await this.selectReactDropdownAfterLabel('PO/PSO', outcomeData.poPso);
    await this.selectCognitiveLevel(outcomeData.cognitiveLevel);
    await this.selectReactDropdownAfterLabel(
      'Knowledge Categories',
      outcomeData.knowledgeCategory
    );
    await this.targetPercentInput().fill(outcomeData.targetPercent);
    await this.page.getByPlaceholder('Order Number').fill(outcomeData.order);

    await this.submitOpenOutcomeForm();
    await this.verifyOutcomeAdded(outcomeData);
  }

  async editCourseOutcome(outcomeData, updatedOutcomeData) {
    await this.selectOutcomeType('Course Outcome');
    await this.openOutcomeForEdit(outcomeData);

    await this.page
      .getByPlaceholder('Enter Course Outcome(CO/CLO) Text')
      .fill(updatedOutcomeData.name);
    await this.targetPercentInput().fill(updatedOutcomeData.targetPercent);
    await this.page.getByPlaceholder('Order Number').fill(updatedOutcomeData.order);

    await this.submitOpenEditForm();
    await this.verifyOutcomeAdded(updatedOutcomeData);
  }

  async addUnitOutcome(outcomeData) {
    await this.selectOutcomeType('Unit Outcome');
    await this.addOutcomeButton.click();

    await this.page.getByPlaceholder('Enter Unit Outcome Id').fill(outcomeData.id);
    await this.page
      .getByPlaceholder('Enter Course Outcome(CO/CLO) Text')
      .fill(outcomeData.name);
    await this.page
      .getByPlaceholder('Enter Order Number')
      .fill(outcomeData.order);

    await this.submitOpenOutcomeForm();
    await this.verifyOutcomeAdded(outcomeData);
  }

  async editUnitOutcome(outcomeData, updatedOutcomeData) {
    await this.selectOutcomeType('Unit Outcome');
    await this.openOutcomeForEdit(outcomeData);

    await this.page
      .getByPlaceholder('Enter Course Outcome(CO/CLO) Text')
      .fill(updatedOutcomeData.name);
    await this.page
      .getByPlaceholder('Enter Order Number')
      .fill(updatedOutcomeData.order);

    await this.submitOpenEditForm();
    await this.verifyOutcomeAdded(updatedOutcomeData);
  }

  async completeCoPoMapping(courseOutcomeData, mappingData) {
    await this.openCoPoMapping();
    const coPoValue = this.coPoValueBelowThree(mappingData.value);
    const averageValue = this.coPoValueBelowThree(
      mappingData.averageValue || mappingData.value
    );

    await this.verifyCoPoMappingPageVisible();
    await this.addCoPoValueForMappedPo(courseOutcomeData, coPoValue);
    await this.addAverageCourseOutcome(averageValue);
    await this.saveAllMappings();
    await this.addCoPoJustification(courseOutcomeData, mappingData.justification);
    await this.publishCoPoMappingIfNeeded();
    await this.verifyCoPoMappingPublishedOrPublishButtonHandled();
  }

  async openCoPoMapping() {
    await this.selectOutcomeType('CO-PO Mapping');
    await this.page
      .locator('p')
      .filter({ hasText: /^CO-PO Mapping$/ })
      .first()
      .waitFor({ state: 'visible', timeout: 10000 });
  }

  async getCoPoCorrelation() {
    const averageCourseOutcome = this.page.getByText(/Average Course Outcome/i);

    if (await averageCourseOutcome.first().isVisible().catch(() => false)) {
      return;
    }

    await this.page
      .locator('button')
      .filter({ hasText: /^Action$/ })
      .first()
      .click();
    await this.page
      .getByText('Get CO PO Correlation', { exact: true })
      .click();
    await averageCourseOutcome
      .first()
      .waitFor({ state: 'visible', timeout: 15000 });
  }

  async closeCoPoCorrelationPopupIfOpen() {
    const popupTitle = this.page
      .locator('h6')
      .filter({ hasText: /^CO-PO Correlation$/ })
      .first();

    if (!(await popupTitle.isVisible({ timeout: 2000 }).catch(() => false))) {
      return;
    }

    const closePoint = await popupTitle.evaluate((title) => {
      const header = title.parentElement;
      const rect = header?.getBoundingClientRect();

      if (!rect) {
        return null;
      }

      return {
        x: rect.left + 18,
        y: rect.top + rect.height / 2,
      };
    });

    if (closePoint) {
      await this.page.mouse.click(closePoint.x, closePoint.y);
    }

    if (await popupTitle.isVisible({ timeout: 2000 }).catch(() => false)) {
      await popupTitle.evaluate((title) => {
        const panel = title.parentElement?.parentElement;

        if (panel) {
          panel.style.display = 'none';
        }
      });
    }

    await popupTitle.waitFor({ state: 'hidden', timeout: 10000 });
  }

  async verifyCoPoMappingPageVisible() {
    await this.page
      .locator('p')
      .filter({ hasText: /^CO-PO Mapping$/ })
      .first()
      .waitFor({ state: 'visible', timeout: 10000 });
    await this.page
      .getByText(/^(Published|Unpublished)$/)
      .first()
      .waitFor({ state: 'visible', timeout: 10000 });
  }

  async ensureMappingIsUnpublished() {
    const unpublishButton = this.page
      .locator('button')
      .filter({ hasText: /^Unpublish$/ })
      .first();

    if (await unpublishButton.isVisible().catch(() => false)) {
      await unpublishButton.click({ force: true });
      await this.confirmIfPromptAppears();
    }

    await this.page
      .getByText(/Unpublished/i)
      .first()
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {});
  }

  async addCoPoValueForCourseOutcome(courseOutcomeData, value) {
    const row = this.page
      .locator('tr')
      .filter({ hasText: courseOutcomeData.id })
      .first();

    await row.waitFor({ state: 'visible', timeout: 10000 });
    await row
      .locator('input[placeholder="COPO Value"]:not([disabled])')
      .first()
      .fill(value);
  }

  async addCoPoValueForMappedPo(courseOutcomeData, value) {
    const mappingTable = this.page
      .locator('table')
      .filter({ has: this.page.locator('input[placeholder="COPO Value"]') })
      .first();
    const headerIndex = await this.getCoPoHeaderIndex(
      mappingTable,
      courseOutcomeData.poPso
    );
    const row = this.page
      .locator('tr')
      .filter({ hasText: courseOutcomeData.id })
      .first();

    await row.waitFor({ state: 'visible', timeout: 15000 });

    if (headerIndex >= 0) {
      const mappedPoInput = row
        .locator('td, th')
        .nth(headerIndex)
        .locator('input[placeholder="COPO Value"]:not([disabled])')
        .first();

      if (await mappedPoInput.isVisible({ timeout: 5000 }).catch(() => false)) {
        await mappedPoInput.fill(value, { timeout: 15000 });
        return;
      }
    }

    await row
      .locator('input[placeholder="COPO Value"]:not([disabled])')
      .first()
      .fill(value, { timeout: 15000 });
  }

  async addAverageCourseOutcome(value) {
    const row = this.page
      .locator('tr')
      .filter({ hasText: /Average Course Outcome/i })
      .first();

    await row.waitFor({ state: 'visible', timeout: 10000 });

    const inputs = row.locator('input[placeholder="COPO Value"]:not([disabled])');
    const inputCount = await inputs.count();

    if (inputCount === 0) {
      return;
    }

    for (let index = 0; index < inputCount; index += 1) {
      await inputs.nth(index).fill(value);
    }
  }

  async getCoPoHeaderIndex(mappingTable, poPso) {
    const headers = mappingTable.locator('thead th, thead [role="columnheader"]');
    let headerCount = await headers.count();
    let headerLocator = headers;

    if (headerCount === 0) {
      headerLocator = mappingTable.locator('tr').first().locator('th, td');
      headerCount = await headerLocator.count();
    }

    for (let index = 0; index < headerCount; index += 1) {
      const headerText = (await headerLocator.nth(index).innerText()).trim();

      if (headerText === poPso) {
        return index;
      }
    }

    return -1;
  }

  async saveAllMappings() {
    const saveAllButton = this.page
      .locator('xpath=//*[normalize-space()="Save All"]')
      .first();

    await saveAllButton.click({ force: true });
    await this.page
      .getByText('Add Justification', { exact: true })
      .waitFor({ state: 'visible', timeout: 15000 });
  }

  async addCoPoJustification(courseOutcomeData, justification) {
    const justificationTable = this.page.locator(
      'xpath=//*[normalize-space()="Add Justification"]/following::table[1]'
    );

    await justificationTable.waitFor({ state: 'visible', timeout: 15000 });

    const visibleTextarea = justificationTable.locator('textarea:visible').first();

    if (!(await visibleTextarea.isVisible({ timeout: 10000 }).catch(() => false))) {
      return;
    }

    const matchingRow = justificationTable
      .locator('tr')
      .filter({ hasText: courseOutcomeData.id })
      .first();

    let row = matchingRow;

    await matchingRow
      .waitFor({ state: 'visible', timeout: 10000 })
      .catch(async () => {
        row = justificationTable
          .locator('tbody tr')
          .filter({ has: this.page.locator('textarea') })
          .first();
      });

    let textarea = row.locator('textarea:visible').first();

    if (!(await textarea.isVisible({ timeout: 5000 }).catch(() => false))) {
      textarea = visibleTextarea;
    }

    await textarea.fill(justification);
    await textarea
      .locator('xpath=./ancestor::tr[1]//*[normalize-space()="Save"]')
      .first()
      .click({ force: true });
    await this.page.waitForTimeout(500);
    await textarea.waitFor({ state: 'visible', timeout: 10000 });
  }

  async fillEmptyCoPoJustifications(justificationTable, justification) {
    const rows = justificationTable.locator('tbody tr');
    const rowCount = await rows.count();

    for (let index = 0; index < rowCount; index += 1) {
      const row = rows.nth(index);
      const textarea = row.locator('textarea').first();
      const value = await textarea.inputValue().catch(() => '');

      if (value.trim()) {
        continue;
      }

      await textarea.fill(`${justification}-${index + 1}`);
      await row
        .locator('xpath=.//*[normalize-space()="Save"]')
        .first()
        .click({ force: true });
      await this.page.waitForTimeout(500);
    }
  }

  async publishCoPoMapping() {
    const publishedStatus = this.page.getByText(/^Published$/).first();
    const publishButton = this.page
      .locator('xpath=//button[normalize-space()="Publish"]')
      .last();

    if (!(await publishedStatus.isVisible().catch(() => false))) {
      await publishButton.waitFor({ state: 'visible', timeout: 15000 });
      await publishButton.scrollIntoViewIfNeeded();
      await publishButton.click({ force: true });
      await this.confirmIfPromptAppears();

      if (!(await publishedStatus.isVisible({ timeout: 3000 }).catch(() => false))) {
        const box = await publishButton.boundingBox();

        if (box) {
          await this.page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        }

        await publishButton.evaluate((button) => {
          button.dispatchEvent(
            new MouseEvent('click', {
              bubbles: true,
              cancelable: true,
              view: window,
            })
          );
        });
        await this.confirmIfPromptAppears();
      }
    }

    await publishedStatus.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  }

  async publishCoPoMappingIfNeeded() {
    const unpublishButton = this.page
      .locator('button')
      .filter({ hasText: /^Unpublish$/ })
      .first();
    const publishButton = this.page
      .locator('button')
      .filter({ hasText: /^Publish$/ })
      .first();

    if (await unpublishButton.isVisible({ timeout: 3000 }).catch(() => false)) {
      return;
    }

    if (await publishButton.isVisible({ timeout: 10000 }).catch(() => false)) {
      await publishButton.scrollIntoViewIfNeeded();
      await publishButton.click({ force: true });
      await this.confirmIfPromptAppears();
    }
  }

  async verifyCoPoMappingPublishedOrPublishButtonHandled() {
    const publishedBadge = this.page
      .getByText(/^Published$/)
      .first();
    const unpublishButton = this.page
      .locator('button')
      .filter({ hasText: /^Unpublish$/ })
      .first();

    if (await publishedBadge.isVisible({ timeout: 15000 }).catch(() => false)) {
      return;
    }

    await unpublishButton.waitFor({ state: 'visible', timeout: 15000 });
  }

  async verifyPublishedBadgeVisible() {
    await this.verifyCoPoMappingPublishedOrPublishButtonHandled();
  }

  coPoValueBelowThree(value) {
    const numericValue = Number(value);

    if (Number.isNaN(numericValue)) {
      return '2';
    }

    return String(Math.min(numericValue, 2));
  }

  async confirmIfPromptAppears() {
    const confirmButton = this.page
      .locator('button')
      .filter({ hasText: /^(Yes|Ok|OK|Confirm)$/ })
      .first();

    if (await confirmButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await confirmButton.click();
    }
  }

  async submitOpenOutcomeForm() {
    await this.page
      .locator(
        'xpath=//input[contains(@placeholder,"Outcome") and contains(@placeholder,"Id")]/following::button[normalize-space()="Add"][1]'
      )
      .click();
  }

  async submitOpenEditForm() {
    await this.page
      .locator(
        'xpath=//input[contains(@placeholder,"Outcome") and contains(@placeholder,"Id")]/following::button[normalize-space()="Update"][1]'
      )
      .click();
  }

  async openOutcomeForEdit(outcomeData) {
    const row = this.outcomeRow(outcomeData);

    await row.waitFor({ state: 'visible', timeout: 10000 });
    await row.getByText(outcomeData.id, { exact: true }).click({
      timeout: 10000,
    });

    await this.page
      .getByText(/Edit .* Outcome/i)
      .waitFor({ state: 'visible', timeout: 10000 });
  }

  async selectReactDropdownAfterLabel(label, optionText) {
    const input = this.page.locator(
      `xpath=//*[normalize-space()="${label}"]/ancestor::div[1]//input[@role="combobox"]`
    );

    await input.click();
    await input.fill(optionText);

    const option = this.page.locator('[role="option"], [class*="option"]', {
      hasText: optionText,
    });

    await option.first().waitFor({ state: 'visible', timeout: 10000 });
    await option.first().click();
    await this.page.keyboard.press('Escape');
  }

  async selectCognitiveLevel(level) {
    await this.page.locator('.cognitiveDiv').click();

    const modalTitle = this.page.locator('h6', {
      hasText: /^Select Cognitive Levels$/,
    });

    await modalTitle.waitFor({ state: 'visible', timeout: 10000 });

    const levelRow = this.page
      .getByText(level, { exact: true })
      .last()
      .locator('xpath=ancestor::tr[1]');

    await levelRow.waitFor({ state: 'visible', timeout: 10000 });
    await levelRow.locator('input[type="checkbox"]').check();
    await modalTitle.locator('xpath=following::*[normalize-space()="x"][1]').click();
  }

  targetPercentInput() {
    return this.page
      .locator(
        'xpath=//*[normalize-space()="CO Target Percent Value"]/following::input[@type="number"][1]'
      )
      .first();
  }

  outcomeRow(outcomeData) {
    return this.page
      .locator('tr')
      .filter({ hasText: outcomeData.id })
      .filter({ hasText: outcomeData.name })
      .first();
  }

  async verifyOutcomeAdded(outcomeData) {
    await this.outcomeRow(outcomeData).waitFor({
      state: 'visible',
      timeout: 30000,
    });
  }
}

module.exports = { CourseOutcomePage };

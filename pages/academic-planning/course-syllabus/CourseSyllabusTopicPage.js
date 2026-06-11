class CourseSyllabusTopicPage {
  constructor(page) {
    this.page = page;
  }

  async completeTopicAndSubtopicFlow(data) {
    await this.addSyllabus(data.topic);
    await this.editSyllabus(data.topic, data.updatedTopic);
    await this.assignSyllabusToFaculty(data.updatedTopic, data.facultyName);
    await this.addSubtopic(data.updatedTopic, data.subtopic);
    await this.editSyllabus(data.subtopic, data.updatedSubtopic);
    await this.assignSyllabusToFaculty(data.updatedSubtopic, data.facultyName);
    await this.closeSyllabusManagement();
  }

  async addSyllabus(topicData) {
    await this.openAddTopicForm();
    await this.fillSyllabusForm(topicData, 'Topic');
    await this.submitSyllabusForm('Add');
    await this.verifySyllabusVisible(topicData);
  }

  async editSyllabus(currentData, updatedData) {
    const row = this.syllabusRow(currentData);

    await row.waitFor({ state: 'visible', timeout: 10000 });
    await row.getByText(currentData.name, { exact: true }).click();
    await this.page
      .locator('h6:visible')
      .filter({ hasText: /Edit .*Topic/i })
      .first()
      .waitFor({
        state: 'visible',
        timeout: 10000,
      });

    await this.verifySyllabusDropdownsSelected();
    await this.fillEditSyllabusForm(updatedData);
    await this.submitSyllabusForm('Update');
    await this.verifySyllabusVisible(updatedData);
  }

  async assignSyllabusToFaculty(syllabusData, facultyName) {
    const row = this.syllabusRow(syllabusData);

    await row.waitFor({ state: 'visible', timeout: 10000 });
    await this.ensureCheckboxChecked(row.locator('input[type="checkbox"]').first());
    await this.page
      .locator('div')
      .filter({ hasText: /^Assign Syllabus$/ })
      .first()
      .click();

    const assignModal = this.visibleModal('Assign Syllabus');
    await assignModal.waitFor({ state: 'visible', timeout: 10000 });

    const facultyRow = assignModal.locator('label, div, p, span', {
      hasText: facultyName,
    });

    if (await facultyRow.first().isVisible().catch(() => false)) {
      const checkbox = facultyRow
        .first()
        .locator('xpath=ancestor-or-self::*[self::label or self::div][1]//input[@type="checkbox"]')
        .first();

      if (await checkbox.isVisible().catch(() => false)) {
        await this.ensureCheckboxChecked(checkbox);
      }
    } else {
      await this.ensureCheckboxChecked(
        assignModal.locator('input[type="checkbox"]').first()
      );
    }

    await assignModal
      .locator('button')
      .filter({ hasText: /^Assign$/ })
      .click();
    await assignModal.waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
    await this.verifySyllabusVisible(syllabusData);
  }

  async addSubtopic(parentTopicData, subtopicData) {
    const parentRow = this.syllabusRow(parentTopicData);

    await parentRow.waitFor({ state: 'visible', timeout: 10000 });
    await parentRow.locator('svg[data-icon="plus"]').click();
    await this.page
      .locator('h6:visible')
      .filter({ hasText: /^Add SubTopic$/ })
      .first()
      .waitFor({
        state: 'visible',
        timeout: 10000,
      });

    await this.fillSyllabusForm(subtopicData, 'SubTopic', {
      skipNumber: true,
    });
    await this.submitSyllabusForm('Add');
    await this.verifySyllabusVisible(subtopicData);
  }

  async openAddTopicForm() {
    await this.page
      .locator('button:visible')
      .filter({ hasText: /^Add$/ })
      .first()
      .click();
    await this.page
      .locator('h6:visible')
      .filter({ hasText: /^Add Topic$/ })
      .first()
      .waitFor({
        state: 'visible',
        timeout: 10000,
      });
  }

  async fillSyllabusForm(data, kind, options = {}) {
    const isSubtopic = kind === 'SubTopic';
    const textPlaceholder = isSubtopic
      ? 'Enter SubTopic Text'
      : 'Enter Topic Text';
    const numberPlaceholder = isSubtopic ? 'SubTopic Number' : 'Topic Number';

    await this.page
      .locator(`input[placeholder="${textPlaceholder}"]:visible`)
      .last()
      .fill(data.name, { timeout: 10000 });
    if (!options.skipNumber) {
      await this.page
        .locator(`input[placeholder="${numberPlaceholder}"]:visible`)
        .last()
        .fill(data.number, { timeout: 10000 });
    }
    await this.selectNativeOptionIfAvailable('Theory Syllabus');
    if (!options.skipDropdowns) {
      await this.fillAddTopicDropdowns(data);
    }
    await this.fillVisibleInputIfAvailable(
      'input[placeholder="Book Reference"]:visible',
      data.book
    );

    if (!options.skipNumbers) {
      await this.fillLastVisibleNumberInputs([
        data.hours,
        data.minutes,
        data.order,
      ]);
    }
  }

  async fillEditSyllabusForm(data) {
    const isSubtopic = data.kind === 'SubTopic';
    const textPlaceholder = isSubtopic
      ? 'Enter SubTopic Text'
      : 'Enter Topic Text';

    await this.page
      .locator(`input[placeholder="${textPlaceholder}"]:visible`)
      .last()
      .fill(data.name, { timeout: 10000 });

    await this.fillVisibleInputIfAvailable(
      'input[placeholder="Book Reference"]:visible',
      data.book
    );
  }

  async submitSyllabusForm(buttonText) {
    await this.page.evaluate(() => {
      const scrollables = [...document.querySelectorAll('body *')].filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);

        return (
          rect.width > 250 &&
          rect.height > 250 &&
          element.scrollHeight > element.clientHeight &&
          style.overflowY !== 'hidden' &&
          style.display !== 'none' &&
          style.visibility !== 'hidden'
        );
      });

      scrollables.forEach((element) => {
        element.scrollTop = element.scrollHeight;
      });
      window.scrollTo(0, document.body.scrollHeight);
    });

    await this.page.waitForTimeout(300);

    const submitButton = this.page
      .locator('button')
      .filter({ hasText: new RegExp(`^${buttonText}$`) })
      .last();

    if (await submitButton.isVisible({ timeout: 3000 }).catch(() => false)) {
      await submitButton.scrollIntoViewIfNeeded();
      await submitButton.click({ force: true, timeout: 10000 });
    } else {
      await this.page.evaluate((expectedText) => {
      const matchingButtons = [...document.querySelectorAll('button')]
        .filter((button) => {
          const rect = button.getBoundingClientRect();
          const style = window.getComputedStyle(button);

          return (
            button.textContent.trim() === expectedText &&
            rect.width > 0 &&
            rect.height > 0 &&
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            !button.disabled
          );
        });

      const button = matchingButtons.at(-1);

      if (!button) {
        throw new Error(`Visible "${expectedText}" button was not found`);
      }

      button.click();
      }, buttonText);
    }

    await this.page
      .waitForLoadState('domcontentloaded', { timeout: 5000 })
      .catch(() => {});
    await this.page.waitForTimeout(3000);
  }

  async selectNativeOptionIfAvailable(optionText) {
    const dropdown = this.page.locator('select:visible').last();

    await dropdown
      .selectOption({ label: optionText })
      .catch(async () => {});
  }

  async fillVisibleInputIfAvailable(selector, value) {
    const input = this.page.locator(selector).last();

    if (await input.isVisible({ timeout: 5000 }).catch(() => false)) {
      await input.fill(value, { timeout: 10000 });
    }
  }

  async ensureCheckboxChecked(checkbox) {
    await checkbox.waitFor({ state: 'visible', timeout: 10000 });

    if (await checkbox.isChecked().catch(() => false)) {
      return;
    }

    await checkbox.check({ force: true, timeout: 5000 }).catch(async () => {
      await checkbox.click({ force: true, timeout: 5000 });
    });

    if (!(await checkbox.isChecked().catch(() => false))) {
      await checkbox.evaluate((input) => {
        input.checked = true;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
    }
  }

  async fillLastVisibleNumberInputs(values) {
    await this.page.evaluate((nextValues) => {
      const visibleInputs = [...document.querySelectorAll('input[type="number"]')]
        .filter((input) => {
          const rect = input.getBoundingClientRect();
          const style = window.getComputedStyle(input);

          return (
            rect.width > 0 &&
            rect.height > 0 &&
            style.visibility !== 'hidden' &&
            style.display !== 'none' &&
            !input.disabled
          );
        })
        .slice(-nextValues.length);

      visibleInputs.forEach((input, index) => {
        input.value = nextValues[index];
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }, values);
  }

  async fillAddTopicDropdowns() {
    const labels = [
      'Course Outcome',
      'Learning Outcome',
      'Intellectual Skill',
      'Motor Skill',
      'Teaching Methodology/ Pedagogy',
    ];

    for (const label of labels) {
      await this.selectFirstComboboxOptionAfterLabel(label, {
        multiSelect: label === 'Teaching Methodology/ Pedagogy',
      });
    }
  }

  async verifySyllabusDropdownsSelected() {
    const labels = [
      'Course Outcome',
      'Learning Outcome',
      'Intellectual Skill',
      'Motor Skill',
      'Teaching Methodology/ Pedagogy',
    ];

    for (const label of labels) {
      const input = this.comboboxInputAfterLabel(label);

      await input.waitFor({ state: 'visible', timeout: 10000 });

      const isSelected = await this.isComboboxSelected(input, '');

      if (!isSelected) {
        throw new Error(`"${label}" was not selected in syllabus form`);
      }
    }
  }

  comboboxInputAfterLabel(label) {
    return this.page
      .locator(
        `xpath=//*[normalize-space()="${label}"]/following::input[@role="combobox" and not(@disabled)][1]`
      )
      .last();
  }

  async selectFirstComboboxOptionAfterLabel(label, options = {}) {
    const input = this.comboboxInputAfterLabel(label);

    await input.waitFor({ state: 'visible', timeout: 10000 });
    await input.scrollIntoViewIfNeeded().catch(() => {});

    for (let attempt = 0; attempt < 3; attempt += 1) {
      await this.page.keyboard.press('Escape');
      await this.clickComboboxControl(input);

      const option = await this.firstLoadedDropdownOption(input);
      const selectedOptionText = await option.textContent({ timeout: 5000 });

      await this.clickDropdownOption(option);
      await this.page.waitForTimeout(600);

      if (await this.isComboboxSelected(input, selectedOptionText, options)) {
        await this.page.keyboard.press('Escape');
        await this.page.waitForTimeout(300);
        return;
      }

      await this.page.keyboard.press('Escape');
      await this.page.waitForTimeout(500);
    }

    throw new Error(`Unable to select a value for "${label}"`);
  }

  async clickComboboxControl(input) {
    const clickPoint = await input.evaluate((element) => {
      let current = element;

      while (current && current !== document.body) {
        const rect = current.getBoundingClientRect();

        if (rect.width > 150 && rect.height > 25) {
          return {
            x: rect.right - 20,
            y: rect.top + rect.height / 2,
          };
        }

        current = current.parentElement;
      }

      const rect = element.getBoundingClientRect();

      return {
        x: rect.right - 5,
        y: rect.top + rect.height / 2,
      };
    });

    await this.page.mouse.click(clickPoint.x, clickPoint.y);
  }

  async firstLoadedDropdownOption(input) {
    const listboxId = await input.getAttribute('aria-controls').catch(() => null);
    const optionSelector = listboxId
      ? `#${listboxId} [role="option"]:visible, #${listboxId} [id*="-option-"]:visible`
      : [
          '[role="listbox"]:visible [role="option"]:visible',
          '[class*="menu"]:visible [role="option"]:visible',
          '[id*="-listbox"]:visible [role="option"]:visible',
          '[role="option"]:visible',
        ].join(',');

    const option = this.page
      .locator(optionSelector)
      .filter({ hasNotText: /^(Select|No options|Loading)/i })
      .first();

    await option.waitFor({ state: 'visible', timeout: 8000 });
    return option;
  }

  async clickDropdownOption(option) {
    await option.scrollIntoViewIfNeeded().catch(() => {});
    await option.dispatchEvent('mousedown').catch(() => {});
    await option.click({ force: true, timeout: 5000 });
  }

  async isComboboxSelected(input, selectedOptionText, options = {}) {
    const selectedText = selectedOptionText.trim();

    return input.evaluate(
      (element, { expectedText, multiSelect }) => {
        let current = element;
        let control = null;

        while (current && current !== document.body) {
          const rect = current.getBoundingClientRect();

          if (rect.width > 150 && rect.height >= 25 && rect.height <= 80) {
            control = current;
            break;
          }

          current = current.parentElement;
        }

        if (!control) {
          return Boolean(element.value?.trim());
        }

        const text = control.textContent.replace(/\s+/g, ' ').trim();

        if (expectedText) {
          if (text.includes(expectedText)) {
            return true;
          }

          if (multiSelect) {
            const expectedParts = expectedText.split(/\s+/).filter(Boolean);
            return expectedParts.some((part) => text.includes(part));
          }

          return false;
        }

        return (
          text.length > 0 &&
          !/Select (Course|Learning|Intellectual|Motor|Teaching)/i.test(text)
        );
      },
      {
        expectedText: selectedText,
        multiSelect: options.multiSelect,
      }
    );
  }

  async selectReactDropdownAfterLabelIfAvailable(label, optionText, options = {}) {
    const input = this.page
      .locator(
        `xpath=//*[normalize-space()="${label}"]/following::input[@role="combobox"][1]`
      )
      .last();

    if (!(await input.isVisible({ timeout: 3000 }).catch(() => false))) {
      return;
    }

    await input.scrollIntoViewIfNeeded().catch(() => {});
    await input.click({ force: true, timeout: 5000 });

    if (!optionText && options.selectFirstIfMissing) {
      await this.selectFirstDropdownOption();
      return;
    }

    if (!optionText) {
      await this.page.keyboard.press('Escape');
      return;
    }

    await input.fill(optionText, { timeout: 5000 }).catch(async () => {
      await this.page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A');
      await this.page.keyboard.type(optionText);
    });

    const option = this.page.locator('[role="option"], [class*="option"]', {
      hasText: optionText,
    });

    if (await option.first().isVisible({ timeout: 3000 }).catch(() => false)) {
      await option.first().click();
      await this.page.keyboard.press('Escape');
    } else {
      await this.selectFirstDropdownOption();
    }
  }

  async selectFirstDropdownOption() {
    const firstOption = this.page
      .locator('[role="option"], [class*="option"]')
      .filter({ hasNotText: /^Select/i })
      .first();

    if (await firstOption.isVisible({ timeout: 3000 }).catch(() => false)) {
      await firstOption.click({ force: true });
      await this.page.keyboard.press('Escape');
      return;
    }

    await this.page.keyboard.press('ArrowDown');
    await this.page.keyboard.press('Enter');
    await this.page.keyboard.press('Escape');
  }

  async closeSyllabusManagement() {
    await this.page
      .locator(
        'xpath=//*[normalize-space()="Syllabus Management"]/following::*[normalize-space()="x"][1]'
      )
      .click();
    await this.page.getByPlaceholder(/Search by Course Code\/ Course Name/i).waitFor({
      state: 'visible',
      timeout: 10000,
    });
  }

  visibleModal(title) {
    return this.page
      .locator('#modalContainer.show, .modal.show, [role="dialog"]')
      .filter({ hasText: title })
      .last();
  }

  syllabusRow(syllabusData) {
    const rowsByName = this.page.locator('tr').filter({
      hasText: syllabusData.name,
    });

    if (syllabusData.kind === 'SubTopic') {
      return rowsByName.first();
    }

    return rowsByName.filter({ hasText: syllabusData.number }).first();
  }

  async verifySyllabusVisible(syllabusData) {
    await this.syllabusRow(syllabusData).waitFor({
      state: 'visible',
      timeout: 60000,
    });
  }
}

module.exports = { CourseSyllabusTopicPage };

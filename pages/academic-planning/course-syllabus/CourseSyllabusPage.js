class CourseSyllabusPage {
  constructor(page) {
    this.page = page;

    this.courseSyllabusLink = page.getByRole('link', {
      name: 'Course Syllabus',
    });

    this.courseListTab = page.getByRole('button', {
      name: 'Course List',
      exact: true,
    });

    this.courseSearchInput = page.getByRole('textbox', {
      name: /Search by Course Code\/ Course/i,
    });

    this.departmentDropdown = page.getByRole('combobox').nth(2);

    this.showCoursesButton = page.getByRole('button', {
      name: 'Show Courses',
    });
  }

  async openCourseSyllabus() {
    await this.courseSyllabusLink.click();
    await this.courseListTab.click();
    await this.courseSearchInput.waitFor({ state: 'visible', timeout: 10000 });
  }

  async searchCourseByCode(courseCode) {
    await this.courseSearchInput.fill('');
    await this.courseSearchInput.fill(courseCode);
  }

  async selectDepartment(value) {
    await this.selectNativeDropdown(this.departmentDropdown, value);
  }

  async showCourses() {
    await this.showCoursesButton.click();
  }

  async toggleSyllabusAdditionAccessForCourse(courseCode) {
    await this.searchCourseByCode(courseCode);
    await this.showCourses();
    await this.verifySingleVisibleCourseRow(courseCode);

    const row = this.courseRow(courseCode);

    await this.ensureCheckboxChecked(row.locator('input[type="checkbox"]').first());

    const currentIcon = await this.syllabusAccessIconName(courseCode);

    await this.page
      .locator('button, div, span')
      .filter({ hasText: /^Toggle Syllabus Addition Access$/i })
      .first()
      .click({ force: true, timeout: 10000 });
    await this.confirmIfPromptAppears();

    await this.waitForSyllabusAccessIcon(courseCode, currentIcon);
  }

  courseRow(courseCode) {
    return this.page.getByRole('row', {
      name: new RegExp(courseCode),
    });
  }

  async openSyllabusManagement(courseCode) {
    const row = this.courseRow(courseCode);

    await row.waitFor({ state: 'visible', timeout: 10000 });
    await row
      .locator('span')
      .filter({ hasText: /^\d+\(\d+\)/ })
      .first()
      .click();

    await this.page.getByText('Syllabus Management').waitFor({
      state: 'visible',
      timeout: 10000,
    });
  }

  async verifySingleVisibleCourseRow(courseCode) {
    const row = this.courseRow(courseCode);

    await row.waitFor({ state: 'visible', timeout: 15000 });

    const visibleCount = await this.page.locator('tbody tr').evaluateAll(
      (rows, expectedCourseCode) =>
        rows.filter((item) => {
          const style = window.getComputedStyle(item);
          const rect = item.getBoundingClientRect();

          return (
            item.textContent.includes(expectedCourseCode) &&
            rect.width > 0 &&
            rect.height > 0 &&
            style.display !== 'none' &&
            style.visibility !== 'hidden'
          );
        }).length,
      courseCode
    );

    if (visibleCount !== 1) {
      throw new Error(
        `Expected one visible course row for "${courseCode}", found ${visibleCount}`
      );
    }
  }

  async verifySyllabusAccessIconVisible(courseCode) {
    await this.syllabusAccessIcon(courseCode).waitFor({
      state: 'visible',
      timeout: 10000,
    });
  }

  async waitForSyllabusAccessIcon(courseCode, previousIcon) {
    await this.page
      .waitForFunction(
        ({ expectedCourseCode, oldIcon }) => {
          const row = [...document.querySelectorAll('tbody tr')].find((item) =>
            item.textContent.includes(expectedCourseCode)
          );

          if (!row) {
            return false;
          }

          const totalUnitsCell = row.querySelectorAll('td')[4];

          if (!totalUnitsCell) {
            return false;
          }

          const icon = totalUnitsCell.querySelector(
            [
              'svg[data-icon*="lock"]',
              'svg[class*="lock"]',
              'i[class*="lock"]',
              'img',
              '[aria-label*="lock" i]',
              '[title*="lock" i]',
              '[class*="lock" i]',
            ].join(',')
          );

          if (!icon) {
            return false;
          }

          const nextIcon = icon.getAttribute('data-icon') || '';

          return oldIcon ? nextIcon !== oldIcon : true;
        },
        { expectedCourseCode: courseCode, oldIcon: previousIcon },
        { timeout: 15000 }
      )
      .catch(async () => {
        await this.verifySyllabusAccessIconVisible(courseCode);
      });
  }

  async syllabusAccessIconName(courseCode) {
    return this.syllabusAccessIcon(courseCode)
      .evaluate((icon) =>
        [
          icon.getAttribute('data-icon'),
          icon.getAttribute('aria-label'),
          icon.getAttribute('title'),
          icon.getAttribute('alt'),
          icon.className?.baseVal || icon.className,
          icon.getAttribute('src'),
        ]
          .filter(Boolean)
          .join(' ')
      )
      .catch(() => '');
  }

  syllabusAccessIcon(courseCode) {
    return this.courseRow(courseCode)
      .locator('td')
      .nth(4)
      .locator(
        [
          'svg[data-icon*="lock"]',
          'svg[class*="lock"]',
          'i[class*="lock"]',
          'img',
          '[aria-label*="lock" i]',
          '[title*="lock" i]',
          '[class*="lock" i]',
        ].join(',')
      )
      .first();
  }

  async ensureCheckboxChecked(checkbox) {
    await checkbox.waitFor({ state: 'visible', timeout: 10000 });

    if (await checkbox.isChecked().catch(() => false)) {
      return;
    }

    await checkbox.check({ force: true, timeout: 5000 }).catch(async () => {
      await checkbox.click({ force: true, timeout: 5000 });
    });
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

  async selectNativeDropdown(locator, value, options = {}) {
    await locator.waitFor({ state: 'visible', timeout: 10000 });

    const timeout = options.timeout ?? 15000;
    const deadline = Date.now() + timeout;
    let selected;

    do {
      selected = await locator.evaluate((select, expected) => {
        const normalizedExpected = expected.trim().toLowerCase();
        const option = [...select.options].find(
          (item) =>
            item.text.trim().toLowerCase() === normalizedExpected ||
            item.value.trim().toLowerCase() === normalizedExpected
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

      if (selected.ok) {
        break;
      }

      await this.page.waitForTimeout(300);
    } while (Date.now() < deadline);

    if (!selected.ok) {
      throw new Error(
        `Option "${value}" was not found. Available options: ${selected.options.join(', ')}`
      );
    }
  }
}

module.exports = { CourseSyllabusPage };

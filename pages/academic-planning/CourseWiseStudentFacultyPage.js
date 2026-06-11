class CourseWisePage {
  constructor(page) {
    this.page = page;

    // ---------- TAB ----------
    this.courseWiseTab = page.getByRole('heading', {
      name: 'Course wise Student & Faculty'
    });

    // ---------- BUTTONS ----------
    this.assignCourseButton = page.getByRole('button', {
      name: 'Assign Course'
    });

    this.submitAssignCourseButton = page.getByText(
      'Assign Courses to Semester/Division',
      { exact: true }
    );

    // ---------- MODAL ----------
    this.assignModal = page.locator('#modalContainer.show').last();

    // ---------- DROPDOWNS ----------
    this.academicYearDropdown = this.dropdownAfterLabel('Academic Year');
    this.programDropdown = this.reactDropdownAfterLabel('Department');
    this.semesterDropdown = this.dropdownAfterLabel('Semester/group No.');
    this.semesterGroupDropdown = this.dropdownAfterLabel('Semester / Group');

    this.batchSourceDropdown = this.dropdownAfterLabel('Batch Source');

    this.studentSourceDropdown = this.dropdownAfterLabel('Student Source');

    this.semesterDivisionDropdown = this.reactDropdownAfterLabel('Semester/Division');

    // ---------- TABLE ----------
    this.tableRows = page.locator('tbody tr');

    // ---------- FACULTY ----------
    this.facultySearchInput = page.getByRole('textbox', {
      name: 'Search Faculty'
    });
  }

  // ---------- COMMON ----------
  courseRow(value) {
    return this.page.locator('tbody tr', {
      hasText: value
    });
  }

  // ---------- ACTIONS ----------

  async openCourseWiseTab() {
    await this.courseWiseTab.click();
    await this.assignCourseButton.waitFor({ state: 'visible', timeout: 10000 });
  }

  async clickAssignCourse() {
    await this.assignCourseButton.click();

    const modalOpened = await this.assignModal
      .waitFor({ state: 'visible', timeout: 1000 })
      .then(() => true)
      .catch(() => false);

    if (!modalOpened) {
      const dropdownOption = this.page.getByText(
        'Assign Courses to Semester/Division',
        { exact: true }
      ).last();
      await dropdownOption.click();
    }

    await this.assignModal.waitFor({
      state: 'visible',
      timeout: 10000
    });
    await this.academicYearDropdown.waitFor({
      state: 'visible',
      timeout: 10000
    });
  }

  async selectAcademicYear(value) {
    await this.selectDropdown(this.academicYearDropdown, value);
  }

  async selectProgram(value) {
    await this.selectDropdown(this.programDropdown, value);
  }

  async selectSemester(value) {
    await this.selectDropdown(this.semesterDropdown, value);
  }

  async applyFilters() {
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(1500);
  }

  // Select specific course, not just the first visible row.
  async selectCourse(courseValue) {
    await this.page.waitForLoadState('networkidle');

    await this.page.waitForTimeout(1500);

    let row = this.courseRow(courseValue);

    if (!(await row.first().isVisible().catch(() => false))) {
      row = this.assignModal.locator('tbody tr', {
        hasText: courseValue
      });
    }

    if (!(await row.first().isVisible().catch(() => false))) {
      await this.page.mouse.wheel(0, 1000);
      await this.page.waitForTimeout(1000);

      row = this.courseRow(courseValue);
    }

    if (!(await row.first().isVisible().catch(() => false))) {
      row = this.assignModal.locator('tbody tr', {
        hasText: courseValue
      });
    }

    if (!(await row.first().isVisible().catch(() => false))) {
      throw new Error(`Course "${courseValue}" not found in Course Wise table`);
    }

    const checkbox = row.locator('input[type="checkbox"]');

    await checkbox.first().scrollIntoViewIfNeeded();
    await checkbox.first().check();
  }

  assignedCourseRow(courseValue) {
    return this.page.locator('tbody tr', {
      hasText: courseValue
    });
  }

  async scrollToBottom() {
    await this.page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });
  }

  async selectBatchSource(value) {
    await this.selectDropdown(this.batchSourceDropdown, value);
  }

  async selectStudentSource(value) {
    await this.selectDropdown(this.studentSourceDropdown, value);
  }

  async selectSemesterDivision(value) {
    await this.selectDropdown(this.semesterDivisionDropdown, value);
  }

  async submitAssignCourse() {
    const submitButton = this.assignModal.locator('button', {
      hasText: 'Assign Course'
    }).last();

    if (!(await submitButton.isVisible().catch(() => false))) {
      await this.assignCourseButton.click();
      await this.assignModal.waitFor({ state: 'visible', timeout: 10000 });
    }

    await submitButton.click();
  }

  // ✅ FIXED: open correct row
  async openAssignedRow(courseValue) {
    const row = this.courseRow(courseValue);

    await row.waitFor({ state: 'visible', timeout: 10000 });

    const openFacultySearch = row.locator('input[placeholder="Search Faculty"]');

    if (await openFacultySearch.isVisible().catch(() => false)) {
      return;
    }

    await row.getByText(/Assign faculty/i).click();

    await openFacultySearch.waitFor({
      state: 'visible',
      timeout: 10000
    });
  }

 async assignFaculty(fullName) {
  await this.facultySearchInput.waitFor({ state: 'visible', timeout: 10000 });

  // 🔥 extract first token for search
  const searchKey = fullName.split(' ')[0]; // "Rushikesh"

  await this.facultySearchInput.click();
  await this.facultySearchInput.fill('');
  await this.facultySearchInput.fill(searchKey);

  await this.page.keyboard.press('Enter');

  // 🔥 now match FULL NAME in results
  const option = this.page.locator('p.listPs').filter({
    hasText: fullName.trim()
  }).first();

  await option.waitFor({ state: 'visible', timeout: 10000 });
  await option.click();
}

  // ---------- HELPERS ----------

  dropdownAfterLabel(label) {
    return this.assignModal.locator(
      `xpath=.//*[normalize-space()="${label}" or normalize-space()="${label} *"]/following::select[1]`
    ).first();
  }

  reactDropdownAfterLabel(label) {
    return this.assignModal.locator(
      `xpath=.//*[normalize-space()="${label}" or normalize-space()="${label} *"]/following::*[@role="combobox"][1]`
    ).first();
  }

  async selectDropdown(locator, value) {
    await locator.waitFor({ state: 'visible', timeout: 10000 });

    const tagName = await locator.evaluate((element) =>
      element.tagName.toLowerCase()
    );

    if (tagName !== 'select') {
      await this.selectReactDropdown(locator, value);
      return;
    }

    await this.waitForDropdownOption(locator, value);

    const option = await locator.evaluate((select, expected) => {
      const normalizedExpected = expected.trim().toLowerCase();

      return [...select.options].find((item) =>
        item.text.trim().toLowerCase() === normalizedExpected ||
        item.value.trim().toLowerCase() === normalizedExpected ||
        item.text.trim().toLowerCase().startsWith(normalizedExpected)
      )?.value;
    }, value);

    if (!option) {
      throw new Error(`Option "${value}" was not found.`);
    }

    await locator.selectOption(option);
  }

  async selectReactDropdown(locator, value) {
    await locator.click();

    await this.page.locator('[role="option"]').filter({
      hasText: new RegExp(`^\\s*${this.escapeRegExp(value)}\\s*$`)
    }).click();
  }

  async waitForDropdownOption(locator, value) {
    await locator.waitFor({ state: 'visible', timeout: 10000 });

    const normalizedExpected = value.trim().toLowerCase();
    const deadline = Date.now() + 10000;

    while (Date.now() < deadline) {
      const hasOption = await locator.evaluate((select, expected) =>
        [...select.options].some((item) =>
          item.text.trim().toLowerCase() === expected ||
          item.value.trim().toLowerCase() === expected ||
          item.text.trim().toLowerCase().startsWith(expected)
        ), normalizedExpected);

      if (hasOption) {
        return;
      }

      await this.page.waitForTimeout(250);
    }

    const availableOptions = await locator.evaluate((select) =>
      [...select.options].map((item) => item.text.trim()).filter(Boolean)
    );

    throw new Error(
      `Option "${value}" was not found. Available options: ${availableOptions.join(', ') || '[none]'}`
    );
  }

  escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

module.exports = { CourseWisePage };

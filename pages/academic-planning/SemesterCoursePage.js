class SemesterCoursePage {
  constructor(page) {
    this.page = page;

    // ---------- TAB ----------
    this.semesterTab = page.getByRole('heading', {
      name: 'Semester Course List'
    });

    // ---------- BUTTONS ----------
    this.assignCourseButton = page.getByRole('button', {
      name: 'Assign Course - Semester'
    });

    this.submitButton = page.getByRole('button', {
      name: 'Assign Courses to Semesters'
    });

    // ---------- MODAL (FIXED) ----------
    this.assignModal = page.locator('#modalContainer.show').last();

    // ---------- SEARCH (SCOPED TO MODAL) ----------
    this.searchCourseInput = this.assignModal.locator(
      'input[placeholder*="Course Name"]'
    );

    this.listSearchInput = page.getByPlaceholder(
      'Search by Course Name, Course Code'
    );

    // ---------- DROPDOWNS ----------
    this.courseTypeDropdown = this.assignModal.locator(
      'select'
    ).first();

    this.programDropdown = this.assignModal.locator(
      '[role="combobox"]'
    ).first();

    this.semesterDropdown = this.assignModal.locator(
      'select'
    ).last();

    // ---------- TABLE ----------
    this.courseCheckbox = this.assignModal.locator(
      '#courseList tbody tr input[type="checkbox"]'
    );
  }

  // ---------- ACTIONS ----------

  async openSemesterTab() {
    await this.semesterTab.click();
    await this.assignCourseButton.waitFor({ state: 'visible', timeout: 10000 });
  }

  async clickAssignCourse() {
    await this.assignCourseButton.click();

    await this.assignModal.waitFor({
      state: 'visible',
      timeout: 10000
    });

    await this.searchCourseInput.waitFor({
      state: 'visible'
    });
  }

  // 🔥 Works for BOTH course name & course code
  async searchCourse(value) {
    await this.searchCourseInput.fill('');
    await this.searchCourseInput.fill(value);

    await this.page.keyboard.press('Enter');

    // wait until at least one row appears
    await this.assignModal.locator('#courseList tbody tr')
      .first()
      .waitFor({ state: 'visible', timeout: 10000 });
  }

  async searchAssignedCourse(value) {
    await this.listSearchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.listSearchInput.fill(value);
  }

  async selectCourseType(value) {
    await this.courseTypeDropdown.selectOption(value);
  }

  async selectFirstCourse() {
    await this.courseCheckbox.first().waitFor({
      state: 'visible'
    });

    // 🔥 FIX: avoid modal intercept issue
    await this.courseCheckbox.first().check({ force: true });
  }

  async selectProgram(programName) {
    await this.programDropdown.click();

    await this.page.locator('[role="option"]').filter({
      hasText: new RegExp(`^\\s*${this.escapeRegExp(programName)}\\s*$`)
    }).click();
  }

  async selectSemester(value) {
    await this.semesterDropdown.selectOption(value);
  }

  async submitAssignment() {
    await this.submitButton.click();

    // wait modal close instead of static wait
    await this.assignModal.waitFor({
      state: 'hidden',
      timeout: 10000
    });
  }

  courseRow(courseName) {
    return this.page.locator('tr', {
      hasText: courseName
    });
  }

  courseSemesterRow(courseName, semester) {
    return this.courseRow(courseName).filter({
      has: this.page.locator('td:nth-child(4)', {
        hasText: new RegExp(`^${semester}$`)
      })
    }).first();
  }

  async openAssignedCourseEdit(courseName) {
    const row = this.courseRow(courseName).first();

    await row.waitFor({ state: 'visible', timeout: 10000 });
    await row.locator('td').nth(3).click();
    await this.assignModal.getByText('Update Course', { exact: true })
      .waitFor({ state: 'visible', timeout: 10000 });
  }

  async filterCourseInEditDialog(courseCode, courseType) {
    const searchInput = this.assignModal.locator(
      'input[placeholder*="Course Name"]'
    );
    const courseTypeDropdown = this.assignModal.locator(
      'xpath=.//label[contains(normalize-space(), "Course Type")]/following::select[1]'
    );

    await searchInput.fill(courseCode);
    await courseTypeDropdown.selectOption(courseType);
    await this.page.keyboard.press('Enter');

    await this.editCourseRow(courseCode)
      .waitFor({ state: 'visible', timeout: 10000 });
  }

  editCourseRow(courseCode) {
    return this.assignModal.locator('#courseList tbody tr', {
      hasText: courseCode
    }).first();
  }

  async selectCourseInEditDialog(courseCode) {
    const row = this.editCourseRow(courseCode);

    await row.locator('input[type="checkbox"]').check({ force: true });
  }

  async updateAssignedCourseSemester(data) {
    const academicYearDropdown = this.assignModal.locator(
      'xpath=.//label[contains(normalize-space(), "Academic Year")]/following::select[1]'
    );
    const departmentDropdown = this.assignModal.locator(
      'xpath=.//label[contains(normalize-space(), "Department")]/following::*[@role="combobox"][1]'
    );
    const semesterDropdown = this.assignModal.locator(
      'xpath=.//label[contains(normalize-space(), "Semester/group No.")]/following::select[1]'
    );

    await academicYearDropdown.selectOption({ label: data.academicYear });
    await departmentDropdown.fill(data.department);
    await this.page.locator('[role="option"]').filter({
      hasText: new RegExp(`^\\s*${this.escapeRegExp(data.department)}\\s*$`)
    }).click();
    await semesterDropdown.selectOption(data.semester);
    await this.assignModal.locator('button', {
      hasText: 'Update Courses to Semesters'
    }).click();
    await this.assignModal.waitFor({ state: 'hidden', timeout: 10000 });
  }

  escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

module.exports = { SemesterCoursePage };

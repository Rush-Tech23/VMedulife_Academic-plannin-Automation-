class AcademicPlanningPage {
  constructor(page) {
    this.page = page;

    this.appLauncher = page.getByText("app_registration").first();

    this.academicPlanningLink = page.getByRole("link", {
      name: "Academic Planning",
      exact: true,
    });

    this.accessV3Button = page.getByRole("button", {
      name: /Access New Version/i,
    });

    this.assignedCoursesLink = page.getByRole("link", {
      name: /Assigned Courses/i,
    });

    this.switchViewButton = page.getByRole("button", {
      name: /Switch to/i,
    });

    this.addCourseButton = page.getByRole("button", { name: "Add Course" });

    this.courseNameInput = page.getByRole("textbox", {
      name: "Enter Course Name",
    });

    this.courseCreditsInput = page.getByPlaceholder("Enter Course Credits");
    this.courseIndexInput = page.getByPlaceholder("Enter Course Index");

    this.courseCodeInput = page.getByRole("textbox", {
      name: "Enter Course Code",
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
    this.linkedInstituteDropdown = page.locator(
      'xpath=//h3[normalize-space()="Add Course"]/following::*[normalize-space()="Linked Institute"][1]/following::*[@role="combobox"][1]',
    );

    this.submitCourseButton = page.locator(
      'xpath=//h3[normalize-space()="Add Course"]/following::button[normalize-space()="Add Course"][1]',
    );

    this.updateCourseButton = page.getByRole("button", {
      name: /Update Course|Update/i,
    });

    this.searchInput = page.getByPlaceholder(
      "Search by Course Name, Course Code",
    );
  }

  

  // ---------------- NAVIGATION ----------------

  async navigateToModule() {
    await this.page.goto("https://preprod.vmedulife.com/modules/myworkspace/#/");

    await this.page.waitForLoadState("domcontentloaded");

    await this.page.goto(
      "https://preprod.vmedulife.com/modules/academicplanning/#/",
    );
    await this.accessV3Button.waitFor({ state: "visible", timeout: 15000 });

    await this.accessV3Button.click();

    await this.page.waitForURL(/newcalender/i);
  }

  async openAssignedCourses() {
    await this.assignedCoursesLink.click();
    await this.page.waitForURL(/assigned/i);
  }

  async switchToAdminView() {
    await this.switchViewButton.click();
  }

  async ensureAdminView() {
    const switchToUserViewButton = this.page.getByRole("button", {
      name: /Switch to user View/i,
    });

    if (await switchToUserViewButton.isVisible({ timeout: 3000 }).catch(() => false)) {
      return;
    }

    await this.switchViewButton.waitFor({ state: "visible", timeout: 10000 });
    await this.switchViewButton.click();
    await switchToUserViewButton.waitFor({ state: "visible", timeout: 10000 });
  }

  // ---------------- ADD COURSE ----------------

  async clickAddCourse() {
    await this.addCourseButton.click();
    await this.courseNameInput.waitFor({ state: "visible" });
  }

  async selectDropdown(locator, value, options = {}) {
    await locator.waitFor({ state: "visible" });

    const tagName = await locator.evaluate((element) =>
      element.tagName.toLowerCase(),
    );

    if (tagName === "select") {
      await this.selectNativeDropdown(locator, value, options);
      return;
    }

    await this.selectReactDropdown(locator, value);
  }

  async selectNativeDropdown(locator, value, options = {}) {
    const timeout = options.timeout ?? 10000;
    const deadline = Date.now() + timeout;
    let selected;

    do {
      selected = await locator.evaluate((select, expected) => {
        const normalizedExpected = expected.trim().toLowerCase();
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
        select.dispatchEvent(new Event("input", { bubbles: true }));
        select.dispatchEvent(new Event("change", { bubbles: true }));

        return { ok: true, selectedText: option.text.trim() };
      }, value);

      if (selected.ok || options.optional) {
        break;
      }

      await this.page.waitForTimeout(250);
    } while (Date.now() < deadline);

    if (!selected.ok) {
      if (options.optional) {
        return;
      }

      throw new Error(
        `Option "${value}" was not found. Available options: ${selected.options.join(", ")}`,
      );
    }
  }

  async selectReactDropdown(locator, value) {
    await locator.click();
    await locator.fill(value).catch(async () => {
      await this.page.keyboard.type(value);
    });

   const option = this.page.locator('[role="option"], [class*="option"]', {
  hasText: value,
});

    await option.first().waitFor({ state: "visible", timeout: 10000 });
    await option.first().click();
  }

  async fillCourseForm(data) {
    await this.courseNameInput.fill(data.name);
    await this.courseCreditsInput.fill(data.credits);

    await this.selectDropdown(this.courseTypeDropdown, data.type);

    await this.selectDropdown(this.customCourseTypeDropdown, data.customType, {
      optional: true,
    });
    await this.selectDropdown(this.courseTypeDropdown, data.type);

    await this.courseIndexInput.fill(data.index);
    await this.courseCodeInput.fill(data.code);

    await this.selectDropdown(this.courseGroupDropdown, data.group);
    await this.selectDropdown(this.learningTypeDropdown, data.learningType);
    await this.selectDropdown(
      this.linkedInstituteDropdown,
      data.linkedInstitute,
    );
  }

  async submitCourse() {
    await this.submitCourseButton.click();

    await this.courseNameInput.waitFor({ state: "hidden", timeout: 10000 });
  }

  async searchCourse(value) {
    await this.searchInput.waitFor({ state: "visible" });
    await this.searchInput.fill(value);
  }

  courseRow(courseName) {
    return this.page.locator("tr", { hasText: courseName });
  }

  async openCourse(courseName) {
    const row = this.courseRow(courseName);

    await row.waitFor({ state: "visible", timeout: 10000 });
    await row.getByText(courseName, { exact: true }).click();
    await this.courseNameInput.waitFor({ state: "visible", timeout: 10000 });
  }

  async updateCourseName(courseName) {
    await this.courseNameInput.fill(courseName);
    await this.updateCourseButton.click();
    await this.courseNameInput.waitFor({ state: "hidden", timeout: 10000 });
  }
}

module.exports = { AcademicPlanningPage };

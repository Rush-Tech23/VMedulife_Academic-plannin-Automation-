class CourseSkillPage {
  constructor(page) {
    this.page = page;

    this.addSkillButton = page.locator(
      'xpath=//*[normalize-space()="Skills Type"]/following::button[normalize-space()="Add"][1]'
    );
  }

  async selectSkillType(skillType) {
    await this.page
      .locator(
        `xpath=//*[normalize-space()="Skills Type"]/following::*[normalize-space()="${skillType}"][1]`
      )
      .click();
    await this.page
      .locator(
        `xpath=//*[normalize-space()="Skills Type"]/following::p[normalize-space()="${skillType}"][1]`
      )
      .waitFor({ state: 'visible', timeout: 10000 });
  }

  async addMotorSkill(skillData) {
    await this.selectSkillType('Motor Skills');
    await this.addSkillButton.click();

    await this.page.getByPlaceholder('Enter Motor Skill Id').fill(skillData.id);
    await this.page
      .getByPlaceholder('Enter Motor Skill', { exact: true })
      .fill(skillData.name);
    await this.page.getByPlaceholder('Enter Order Number').fill(skillData.order);

    await this.submitOpenSkillForm();
    await this.verifySkillAdded(skillData);
  }

  async editMotorSkill(skillData, updatedSkillData) {
    await this.selectSkillType('Motor Skills');
    await this.openSkillForEdit(skillData);

    await this.page
      .getByPlaceholder('Enter Motor Skill', { exact: true })
      .fill(updatedSkillData.name);
    await this.page
      .getByPlaceholder('Enter Order Number')
      .fill(updatedSkillData.order);

    await this.submitOpenEditForm();
    await this.verifySkillAdded(updatedSkillData);
  }

  async addIntellectualSkill(skillData) {
    await this.selectSkillType('Intellectual Skills');
    await this.addSkillButton.click();

    await this.page
      .getByPlaceholder('Enter Intellectual Skill Id')
      .fill(skillData.id);
    await this.page
      .getByPlaceholder('Enter Intellectual Skill', { exact: true })
      .fill(skillData.name);
    await this.page.getByPlaceholder('Enter Order Number').fill(skillData.order);

    await this.submitOpenSkillForm();
    await this.verifySkillAdded(skillData);
  }

  async editIntellectualSkill(skillData, updatedSkillData) {
    await this.selectSkillType('Intellectual Skills');
    await this.openSkillForEdit(skillData);

    await this.page
      .getByPlaceholder('Enter Intellectual Skill', { exact: true })
      .fill(updatedSkillData.name);
    await this.page
      .getByPlaceholder('Enter Order Number')
      .fill(updatedSkillData.order);

    await this.submitOpenEditForm();
    await this.verifySkillAdded(updatedSkillData);
  }

  async submitOpenSkillForm() {
    await this.page
      .locator(
        'xpath=//input[contains(@placeholder,"Skill Id")]/following::button[normalize-space()="Add"][1]'
      )
      .click();
  }

  async submitOpenEditForm() {
    await this.page
      .locator(
        'xpath=//input[contains(@placeholder,"Skill Id")]/following::button[normalize-space()="Update"][1]'
      )
      .click();
  }

  async openSkillForEdit(skillData) {
    const row = this.skillRow(skillData);

    await row.waitFor({ state: 'visible', timeout: 10000 });
    await row.locator('span.editableOc', { hasText: skillData.id }).click();

    await this.page
      .getByText(/Edit .* Skill/i)
      .waitFor({ state: 'visible', timeout: 10000 });
  }

  skillRow(skillData) {
    return this.page
      .locator('tr')
      .filter({ hasText: skillData.id })
      .filter({ hasText: skillData.name });
  }

  async verifySkillAdded(skillData) {
    await this.skillRow(skillData).waitFor({
      state: 'visible',
      timeout: 30000,
    });
  }

  async selectNativeDropdown(locator, value) {
    await locator.waitFor({ state: 'visible', timeout: 10000 });

    const selected = await locator.evaluate((select, expected) => {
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

    if (!selected.ok) {
      throw new Error(
        `Option "${value}" was not found. Available options: ${selected.options.join(', ')}`
      );
    }
  }
}

module.exports = { CourseSkillPage };

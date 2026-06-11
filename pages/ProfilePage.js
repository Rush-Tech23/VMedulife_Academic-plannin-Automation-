const { expect } = require('@playwright/test');

class ProfilePage {
  constructor(page) {
    this.page = page;
    this.profileButton = page.locator(
      '[aria-label*="profile" i], [title*="profile" i], .profile, .user-profile, .userProfile, .header-profile, .dropdown-user',
    ).first();
  }

  async openMyAccount() {
    await this.openProfileMenu();

    const myAccount = this.page
      .locator('a, button, [role="menuitem"], li, div')
      .filter({ hasText: /My Account/i })
      .first();

    await myAccount.waitFor({ state: 'visible', timeout: 10000 });
    await myAccount.click({ force: true });
    await this.page.waitForLoadState('domcontentloaded').catch(() => {});
  }

  async openProfileMenu() {
    if (await this.profileButton.isVisible({ timeout: 3000 }).catch(() => false)) {
      await this.profileButton.click({ force: true });
      return;
    }

    await this.page
      .locator('button, [role="button"], img, span')
      .filter({ hasText: /^[A-Z]$/ })
      .last()
      .click({ force: true });
  }

  async openAccessPersonalize() {
    await this.page.goto('https://preprod.vmedulife.com/modules/personalise/#/');
    await this.page.waitForLoadState('domcontentloaded');

    await expect(this.page.locator('body')).toContainText(
      /Access\s+Personalise|Access\s+Personalize/i,
      { timeout: 15000 },
    );

    const accessPersonalize = this.page
      .getByText(/Access\s+Personalise|Access\s+Personalize/i, { exact: true })
      .last();

    if (await accessPersonalize.isVisible({ timeout: 15000 }).catch(() => false)) {
      await accessPersonalize.click({ force: true });
    }

    await this.page.waitForLoadState('networkidle').catch(() => {});

    if (!(await this.page.locator('body').getByText(/Default Timezone/i)
      .isVisible({ timeout: 5000 }).catch(() => false))) {
      await this.page.goto('https://preprod.vmedulife.com/modules/personalise/#/personalise');
      await this.page.waitForLoadState('domcontentloaded');
      await this.page.waitForTimeout(3000);
    }

    await expect(this.page.locator('body')).toContainText(/Default Timezone/i, {
      timeout: 15000,
    });
  }

  async currentTimeZone() {
    await this.openAccessPersonalize();
    await this.openTimeZoneEdit();
    return this.selectedTimeZone();
  }

  async availableTimeZones() {
    const dropdown = await this.timeZoneDropdown();

    return dropdown.evaluate((select) =>
      [...select.options]
        .map((option) => option.text.trim() || option.value.trim())
        .filter(Boolean),
    );
  }

  async pickAlternateTimeZone(currentTimeZone, preferredTimeZone) {
    const availableTimeZones = await this.availableTimeZones();

    if (preferredTimeZone) {
      const preferred = availableTimeZones.find((timeZone) =>
        timeZone.toLowerCase().includes(preferredTimeZone.toLowerCase()),
      );

      if (preferred && preferred !== currentTimeZone) {
        return preferred;
      }
    }

    return availableTimeZones.find((timeZone) => timeZone !== currentTimeZone);
  }

  async changeTimeZone(timeZoneText) {
    await this.openTimeZoneEdit();
    const dropdown = await this.timeZoneDropdown();

    const selectedText = await dropdown.evaluate((select, expected) => {
      const normalizedExpected = expected.trim().toLowerCase();
      const option = [...select.options].find((item) =>
        item.text.trim().toLowerCase() === normalizedExpected ||
        item.value.trim().toLowerCase() === normalizedExpected ||
        item.text.trim().toLowerCase().includes(normalizedExpected) ||
        item.value.trim().toLowerCase().includes(normalizedExpected),
      );

      if (!option) {
        throw new Error(
          `Time zone "${expected}" was not found. Available options: ${[...select.options]
            .map((item) => item.text.trim())
            .join(', ')}`,
        );
      }

      select.value = option.value;
      option.selected = true;
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));

      return option.text.trim() || option.value.trim();
    }, timeZoneText);

    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(1500);
    await expect
      .poll(() => this.selectedTimeZone(), { timeout: 10000 })
      .toBe(selectedText);

    return selectedText;
  }

  async openTimeZoneEdit() {
    const card = this.page.locator('.card', { hasText: 'Default Timezone' }).last();
    const dropdown = card.locator('select').first();

    if (await dropdown.isVisible({ timeout: 1000 }).catch(() => false)) {
      return;
    }

    const editIcon = card.locator('svg[data-icon="pencil-alt"]').first();

    await editIcon.evaluate((element) =>
      element.dispatchEvent(
        new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          view: window,
        }),
      ),
    );
    await dropdown.waitFor({ state: 'visible', timeout: 10000 });
  }

  async timeZoneDropdown() {
    const dropdown = this.page.locator('.card', { hasText: 'Default Timezone' })
      .last()
      .locator('select')
      .first();

    await dropdown.scrollIntoViewIfNeeded();
    await dropdown.waitFor({ state: 'visible', timeout: 15000 });

    return dropdown;
  }

  async selectedTimeZone() {
    const dropdown = await this.timeZoneDropdown();

    return dropdown.evaluate((select) => {
      const option = select.options[select.selectedIndex];
      return option?.text.trim() || option?.value.trim() || '';
    });
  }

  async savePersonalizeSettings() {
    const saveButton = this.page
      .getByRole('button', { name: /Save|Update|Submit/i })
      .last();

    await saveButton.click({ force: true });
    await this.page.waitForLoadState('networkidle').catch(() => {});
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { ProfilePage };

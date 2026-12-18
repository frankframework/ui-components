import { expect, test, type Page, type TestInfo } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const apps = {
  react: 'http://localhost:5174',
  angular: 'http://localhost:4300',
};

async function open(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.locator('#buttons').waitFor();
  await page.evaluate(() => document.fonts.ready);
}

/** The element that opens a select. React puts the id on the trigger itself, Angular on the <ff-select> host. */
function selectTrigger(page: Page, id: string) {
  return page.locator(`#${id}[aria-haspopup], #${id} [aria-haspopup]`);
}

/**
 * Makes the window as tall as the page, so nothing scrolls. On a scrollable page the CDK overlay (fixed) and
 * React Aria's popover (absolute) are composited differently, which changes the anti-aliasing of a few pixels.
 */
async function fitWindowToPage(page: Page): Promise<void> {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  // Some room to spare: alignToWholePixel may push the page down by up to a pixel.
  await page.setViewportSize({ width: page.viewportSize()!.width, height: height + 16 });
}

/**
 * Moves the page down by a fraction of a pixel so the element starts on a whole pixel.
 * React Aria rounds popover positions and the CDK does not, so on a sub-pixel trigger the open popups
 * would differ by less than a pixel: invisible, but enough to change anti-aliasing.
 */
async function alignToWholePixel(page: Page, selector: string): Promise<void> {
  await page.evaluate((selector) => {
    const y = document.querySelector(selector)!.getBoundingClientRect().y;
    const fraction = y - Math.floor(y);
    if (fraction > 0) document.querySelector('main')!.style.marginTop = `${1 - fraction}px`;
  }, selector);
}

/** Compares two screenshots; attaches both and a diff image to the report when they differ. */
async function expectIdentical(testInfo: TestInfo, name: string, react: Buffer, angular: Buffer): Promise<void> {
  const a = PNG.sync.read(react);
  const b = PNG.sync.read(angular);
  await testInfo.attach(`${name}-react.png`, { body: react, contentType: 'image/png' });
  await testInfo.attach(`${name}-angular.png`, { body: angular, contentType: 'image/png' });
  expect({ width: b.width, height: b.height }, `${name}: size`).toEqual({ width: a.width, height: a.height });

  const diff = new PNG({ width: a.width, height: a.height });
  const differentPixels = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 });
  if (differentPixels > 0) {
    const diffPng = PNG.sync.write(diff);
    await testInfo.attach(`${name}-diff.png`, { body: diffPng, contentType: 'image/png' });
    // Also as plain files, easy to open: test-results/<test>/<name>-{react,angular,diff}.png
    writeFileSync(testInfo.outputPath(`${name}-react.png`), react);
    writeFileSync(testInfo.outputPath(`${name}-angular.png`), angular);
    writeFileSync(testInfo.outputPath(`${name}-diff.png`), diffPng);
  }
  expect(differentPixels, `${name}: different pixels`).toBe(0);
}

const themes = ['light', 'dark'];
const densities = ['compact', 'comfortable'];

for (const theme of themes) {
  for (const density of densities) {
    const query = `?theme=${theme}&density=${density}`;
    const label = `${theme}-${density}`;
    test.describe(`${theme} theme, ${density}`, () => {
      test('buttons look identical', async ({ browser }, testInfo) => {
        const shots: Record<string, Buffer> = {};
        for (const [name, url] of Object.entries(apps)) {
          const page = await browser.newPage();
          await open(page, `${url}${query}`);
          shots[name] = await page.locator('#buttons').screenshot({ animations: 'disabled' });
          await page.close();
        }
        await expectIdentical(testInfo, `buttons-${label}`, shots['react']!, shots['angular']!);
      });

      test('closed selects look identical', async ({ browser }, testInfo) => {
        const shots: Record<string, Buffer> = {};
        for (const [name, url] of Object.entries(apps)) {
          const page = await browser.newPage();
          await open(page, `${url}${query}`);
          shots[name] = await page.locator('#selects').screenshot({ animations: 'disabled' });
          await page.close();
        }
        await expectIdentical(testInfo, `selects-${label}`, shots['react']!, shots['angular']!);
      });

      test('text fields look identical', async ({ browser }, testInfo) => {
        const shots: Record<string, Buffer> = {};
        for (const [name, url] of Object.entries(apps)) {
          const page = await browser.newPage();
          await open(page, `${url}${query}`);
          shots[name] = await page.locator('#fields').screenshot({ animations: 'disabled' });
          await page.close();
        }
        await expectIdentical(testInfo, `fields-${label}`, shots['react']!, shots['angular']!);
      });

      test('focused text input looks identical', async ({ browser }, testInfo) => {
        const shots: Record<string, Buffer> = {};
        for (const [name, url] of Object.entries(apps)) {
          const page = await browser.newPage();
          await open(page, `${url}${query}`);
          await page.locator('#fields input').first().focus();
          shots[name] = await page.locator('#fields').screenshot({ animations: 'disabled', caret: 'hide' });
          await page.close();
        }
        await expectIdentical(testInfo, `fields-focus-${label}`, shots['react']!, shots['angular']!);
      });

      for (const section of [
        'icon-buttons',
        'search',
        'choices',
        'segments',
        'button-extras',
        'status',
        'banners',
        'toasts',
        'meters',
        'empty',
        'files',
        'cards',
        'table',
        'tabs',
        'environments',
        'comboboxes',
        'page-headers',
      ]) {
        test(`${section} look identical`, async ({ browser }, testInfo) => {
          const shots: Record<string, Buffer> = {};
          for (const [name, url] of Object.entries(apps)) {
            const page = await browser.newPage();
            await open(page, `${url}${query}`);
            shots[name] = await page.locator(`#${section}`).screenshot({ animations: 'disabled' });
            await page.close();
          }
          await expectIdentical(testInfo, `${section}-${label}`, shots['react']!, shots['angular']!);
        });
      }

      test('app shell looks identical, with a tooltip on the rail', async ({ browser }, testInfo) => {
        const shots: Record<string, Buffer> = {};
        for (const [name, url] of Object.entries(apps)) {
          // Wide enough for the sidebar to sit next to the page.
          const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });
          await open(page, `${url}${query}`);
          const shell = page.locator('#app-shell');
          await alignToWholePixel(page, '#app-shell');
          // Keyboard focus shows the tooltip at once (hover waits half a second).
          await shell.getByRole('link', { name: 'Home' }).focus();
          await page.keyboard.press('Tab');
          await page.getByRole('tooltip').waitFor();
          shots[name] = await shell.screenshot({ animations: 'disabled' });
          await page.close();
        }
        await expectIdentical(testInfo, `app-shell-${label}`, shots['react']!, shots['angular']!);
      });

      test('narrow app shell with the sidebar open looks identical', async ({ browser }, testInfo) => {
        const shots: Record<string, Buffer> = {};
        for (const [name, url] of Object.entries(apps)) {
          const page = await browser.newPage({ viewport: { width: 1000, height: 1200 } });
          await open(page, `${url}${query}`);
          const shell = page.locator('#app-shell');
          await alignToWholePixel(page, '#app-shell');
          await shell.getByRole('button', { name: 'Show sidebar' }).click();
          await page.mouse.move(0, 0);
          await expect(shell.getByRole('navigation', { name: 'Application' })).toBeVisible();
          shots[name] = await shell.screenshot({ animations: 'disabled' });
          await page.close();
        }
        await expectIdentical(testInfo, `app-shell-narrow-${label}`, shots['react']!, shots['angular']!);
      });

      test('keyboard focus on checkbox, radio, toggle and segment looks identical', async ({ browser }, testInfo) => {
        const shots: Record<string, Buffer> = {};
        for (const [name, url] of Object.entries(apps)) {
          const page = await browser.newPage();
          await open(page, `${url}${query}`);
          // Tab from just before, so the browser shows keyboard focus (:focus-visible).
          for (const control of [
            '#choices input[type=checkbox]:not([role])',
            '#choices input[type=radio]:checked',
            '#choices [role=switch]',
            '#segments input:checked',
          ]) {
            await page
              .locator(control)
              .first()
              .evaluate((input) => input.focus());
            await page.keyboard.press('Shift+Tab');
            await page.keyboard.press('Tab');
            shots[`${name}-${control}`] = await page
              .locator(control.split(' ')[0]!)
              .screenshot({ animations: 'disabled' });
          }
          await page.close();
        }
        for (const control of Object.keys(shots).filter((key) => key.startsWith('react-'))) {
          const key = control.slice('react-'.length);
          await expectIdentical(
            testInfo,
            `focus-${key.replace(/\W+/g, '-')}-${label}`,
            shots[control]!,
            shots[`angular-${key}`]!,
          );
        }
      });

      test('table and tabs look identical when sorted, expanded, paged and focused', async ({ browser }, testInfo) => {
        const shots: Record<string, Buffer> = {};
        for (const [name, url] of Object.entries(apps)) {
          const page = await browser.newPage();
          await open(page, `${url}${query}`);
          await page.getByRole('button', { name: 'Name' }).click();
          await page.getByRole('button', { name: 'Values of api-key' }).click();
          await page.getByRole('button', { name: 'Next page' }).click();
          // Keyboard focus on the details button of the next row (Tab from the one before).
          await page.getByRole('button', { name: 'Values of api-key' }).focus();
          await page.getByRole('button', { name: 'Values of db-password' }).focus();
          await page.keyboard.press('Shift+Tab');
          await page.keyboard.press('Tab');
          await page.mouse.move(0, 0);
          shots[`${name}-table`] = await page.locator('#table').screenshot({ animations: 'disabled' });
          await page.getByRole('tab', { name: 'Overview' }).focus();
          await page.keyboard.press('ArrowRight');
          await expect(page.getByRole('tab', { name: 'Secrets' })).toBeFocused();
          shots[`${name}-tabs`] = await page.locator('#tabs').screenshot({ animations: 'disabled' });
          await page.close();
        }
        for (const key of ['table', 'tabs']) {
          await expectIdentical(
            testInfo,
            `${key}-interactive-${label}`,
            shots[`react-${key}`]!,
            shots[`angular-${key}`]!,
          );
        }
      });

      test('keyboard focus on the env switcher and an env summary looks identical', async ({ browser }, testInfo) => {
        const shots: Record<string, Buffer> = {};
        for (const [name, url] of Object.entries(apps)) {
          const page = await browser.newPage();
          await open(page, `${url}${query}`);
          const radio = page
            .locator('#environments')
            .getByRole('radiogroup', { name: 'Environment', exact: true })
            .getByRole('radio')
            .first();
          await radio.focus();
          await page.keyboard.press('ArrowRight');
          await page.keyboard.press('ArrowRight');
          await page.keyboard.press('Tab');
          await expect(
            page
              .locator('#environments')
              .getByRole('radiogroup', { name: 'Environment of the copy' })
              .getByRole('radio', { checked: true }),
          ).toBeFocused();
          await page.keyboard.press('Tab');
          shots[name] = await page.locator('#environments').screenshot({ animations: 'disabled' });
          await page.close();
        }
        await expectIdentical(testInfo, `environments-focus-${label}`, shots['react']!, shots['angular']!);
      });

      test('overlays look identical: menu, modal, popover, tooltip', async ({ browser }, testInfo) => {
        const shots: Record<string, Buffer> = {};
        for (const [name, url] of Object.entries(apps)) {
          const page = await browser.newPage();
          await open(page, `${url}${query}`);
          await fitWindowToPage(page);
          // CDK overlays keep half pixels, React Aria rounds: start the triggers on a whole pixel.
          await alignToWholePixel(page, '#overlays');

          await page.locator('#menu-trigger').click();
          shots[`${name}-menu`] = await page.getByRole('menu').screenshot({ animations: 'disabled' });
          await page.keyboard.press('ArrowDown');
          shots[`${name}-menu-keyboard`] = await page.getByRole('menu').screenshot({ animations: 'disabled' });
          await page.keyboard.press('Escape');

          await page.getByRole('button', { name: 'Add certificate' }).click();
          shots[`${name}-modal-form`] = await page.getByRole('dialog').screenshot({ animations: 'disabled' });
          await page.keyboard.press('Escape');
          await expect(page.getByRole('dialog')).toHaveCount(0);
          await page.getByRole('button', { name: 'Restart Test' }).click();
          shots[`${name}-modal-confirm`] = await page.getByRole('dialog').screenshot({ animations: 'disabled' });
          await page.keyboard.press('Escape');
          await expect(page.getByRole('dialog')).toHaveCount(0);

          await page.locator('#popover-trigger').click();
          shots[`${name}-popover`] = await page.getByRole('dialog').screenshot({ animations: 'disabled' });
          await page.keyboard.press('Escape');
          // Wait until the popover has closed and given focus back, or Tab may still land inside it (slow CI).
          await expect(page.getByRole('dialog')).toHaveCount(0);
          await expect(page.locator('#popover-trigger')).toBeFocused();
          await page.keyboard.press('Tab');
          await expect(page.locator('#tooltip-trigger')).toBeFocused();
          shots[`${name}-tooltip`] = await page.getByRole('tooltip').screenshot({ animations: 'disabled' });
          await page.close();
        }
        for (const key of ['menu', 'menu-keyboard', 'modal-form', 'modal-confirm', 'popover', 'tooltip']) {
          await expectIdentical(testInfo, `${key}-${label}`, shots[`react-${key}`]!, shots[`angular-${key}`]!);
        }
      });

      test('open select looks identical', async ({ browser }, testInfo) => {
        const shots: Record<string, Buffer> = {};
        for (const [name, url] of Object.entries(apps)) {
          const page = await browser.newPage();
          await open(page, `${url}${query}`);
          await fitWindowToPage(page);
          await alignToWholePixel(page, '#select-filled');
          await selectTrigger(page, 'select-filled').click();
          await page.getByRole('listbox').waitFor();
          await page.mouse.move(0, 0); // no hover on an option
          // Trigger + popup together, with some room for the popup's shadow.
          const trigger = (await page.locator('#select-filled').boundingBox())!;
          const popup = (await page.getByRole('listbox').boundingBox())!;
          shots[name] = await page.screenshot({
            animations: 'disabled',
            clip: {
              x: Math.floor(trigger.x - 8),
              y: Math.floor(trigger.y - 8),
              width: Math.ceil(trigger.width + 16),
              height: Math.ceil(popup.y + popup.height - trigger.y + 32),
            },
          });
          await page.close();
        }
        await expectIdentical(testInfo, `select-open-${label}`, shots['react']!, shots['angular']!);
      });

      test('open combobox looks identical', async ({ browser }, testInfo) => {
        const shots: Record<string, Buffer> = {};
        for (const [name, url] of Object.entries(apps)) {
          const page = await browser.newPage();
          await open(page, `${url}${query}`);
          await fitWindowToPage(page);
          // The field itself: it sits below a label with a fractional line height.
          await alignToWholePixel(page, '#comboboxes input');
          const input = page.locator('#comboboxes').getByRole('combobox').first();
          await input.click();
          await page.keyboard.type('fr');
          await page.keyboard.press('ArrowDown');
          await page.getByRole('listbox').waitFor();
          await page.mouse.move(0, 0);
          const field = (await input.locator('..').boundingBox())!;
          const popup = (await page.getByRole('listbox').boundingBox())!;
          shots[name] = await page.screenshot({
            animations: 'disabled',
            caret: 'hide',
            clip: {
              x: Math.floor(field.x - 8),
              y: Math.floor(field.y - 8),
              width: Math.ceil(field.width + 16),
              height: Math.ceil(popup.y + popup.height - field.y + 32),
            },
          });
          await page.close();
        }
        await expectIdentical(testInfo, `combobox-open-${label}`, shots['react']!, shots['angular']!);
      });
    });
  }
}

/**
 * Density must really change the sizes. Parity alone can't see this: if density broke in the shared
 * styles, both frameworks would still look the same.
 */
for (const [name, url] of Object.entries(apps)) {
  test(`${name}: comfortable density makes controls larger`, async ({ page }) => {
    const heights: Record<string, { button: number; select: number }> = {};
    for (const density of densities) {
      await open(page, `${url}?density=${density}`);
      heights[density] = {
        button: (await page.locator('#buttons button').nth(1).boundingBox())!.height,
        select: (await selectTrigger(page, 'select-filled').boundingBox())!.height,
      };
    }
    expect(heights).toEqual({ compact: { button: 32, select: 32 }, comfortable: { button: 44, select: 44 } });
  });

  test(`${name}: body text and code render in the design fonts`, async ({ page }) => {
    await open(page, url);
    const fonts = await page.evaluate(() => {
      // The font named first in the CSS, but only if the browser actually loaded it.
      const rendered = (selector: string): string => {
        const family = getComputedStyle(document.querySelector(selector)!)
          .fontFamily.split(',')[0]!
          .replaceAll('"', '');
        const loaded = [...document.fonts].some(
          (font) => font.family.replaceAll('"', '') === family && font.status === 'loaded',
        );
        return loaded ? family : `${family} (not loaded)`;
      };
      return { body: rendered('main p'), code: rendered('main code') };
    });
    expect(fonts).toEqual({ body: 'Inter', code: 'JetBrains Mono' });
  });

  test(`${name}: comfortable density uses the heading font and, in light only, the surface tint`, async ({ page }) => {
    const looks: Record<string, { heading: string; surface: string }> = {};
    for (const query of ['?density=compact', '?density=comfortable', '?density=comfortable&theme=dark']) {
      await open(page, `${url}${query}`);
      looks[query] = await page.evaluate(() => ({
        // The font that actually rendered: named first in the CSS *and* loaded.
        heading: (() => {
          const family = getComputedStyle(document.querySelector('h1')!).fontFamily.split(',')[0]!.replaceAll('"', '');
          const loaded = [...document.fonts].some(
            (font) => font.family.replaceAll('"', '') === family && font.status === 'loaded',
          );
          return loaded ? family : `${family} (not loaded)`;
        })(),
        surface: getComputedStyle(
          document.querySelector('#select-filled[aria-haspopup], #select-filled [aria-haspopup]')!,
        ).backgroundColor,
      }));
    }
    expect(looks['?density=compact']).toEqual({ heading: 'Inter', surface: 'rgb(255, 255, 255)' });
    expect(looks['?density=comfortable']).toEqual({ heading: 'Poppins', surface: 'rgb(255, 253, 245)' });
    expect(looks['?density=comfortable&theme=dark']!.heading).toBe('Poppins');
    expect(looks['?density=comfortable&theme=dark']!.surface).not.toBe('rgb(255, 253, 245)');
  });
}

/** Behaviour that must be the same in both frameworks. */
for (const [name, url] of Object.entries(apps)) {
  test.describe(`${name}: select keyboard behaviour`, () => {
    test('opens with Enter, moves with arrows, selects with Enter, closes with Escape', async ({ page }) => {
      await open(page, url);
      const trigger = selectTrigger(page, 'select-placeholder');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('listbox')).toBeVisible();

      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await expect(page.getByRole('listbox')).toBeHidden();
      await expect(trigger).toContainText('Last hour');

      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('listbox')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('listbox')).toBeHidden();
      await expect(trigger).toBeFocused();
    });

    test('skips disabled options', async ({ page }) => {
      await open(page, url);
      const trigger = selectTrigger(page, 'select-placeholder');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('End');
      await page.keyboard.press('Enter');
      await expect(trigger).not.toContainText('Last 7 days');
    });

    test('disabled select cannot be opened', async ({ page }) => {
      await open(page, url);
      await selectTrigger(page, 'select-disabled').click({ force: true });
      await expect(page.getByRole('listbox')).toBeHidden();
    });
  });
}

/** A form field connects its label and message to the control, the same way in both frameworks. */
for (const [name, url] of Object.entries(apps)) {
  test.describe(`${name}: form field`, () => {
    test('clicking the label focuses the control', async ({ page }) => {
      await open(page, url);
      await page.locator('#fields label').first().click();
      await expect(page.locator('#fields input').first()).toBeFocused();
    });

    test('screen readers get the label, help text, error and required state', async ({ page }) => {
      await open(page, url);
      const name = page.locator('#fields input').first();
      await expect(name).toHaveAccessibleName('Name');
      await expect(name).toHaveAccessibleDescription('Lowercase letters, numbers and dashes.');
      await expect(name).toHaveAttribute('aria-required', 'true');
      await expect(name).not.toHaveAttribute('aria-invalid');

      const invalid = page.locator('#fields input').nth(1);
      await expect(invalid).toHaveAttribute('aria-invalid', 'true');
      await expect(invalid).toHaveAccessibleDescription('Use only lowercase letters, numbers and dashes.');
    });

    test('textareas keep their initial text', async ({ page }) => {
      await open(page, url);
      await expect(page.locator('#fields textarea').nth(1)).toHaveValue('abc');
      await expect(page.locator('#fields textarea').nth(2)).toHaveValue('Read-only note');
    });

    test('a disabled control mutes its label', async ({ page }) => {
      await open(page, url);
      const labels = page.locator('#fields label');
      const enabled = await labels.first().evaluate((label) => getComputedStyle(label).color);
      const disabled = await labels.nth(2).evaluate((label) => getComputedStyle(label).color);
      await expect(page.locator('#fields input').nth(2)).toBeDisabled();
      expect(disabled).not.toBe(enabled);
    });
  });
}

/** Checkbox, radio, toggle, segmented control, search and icon button behave the same in both frameworks. */
for (const [name, url] of Object.entries(apps)) {
  test.describe(`${name}: choice controls`, () => {
    test('clicking a label toggles its checkbox, Space toggles it back', async ({ page }) => {
      await open(page, url);
      const checkbox = page.getByRole('checkbox', { name: 'Unchecked' });
      await page.getByText('Unchecked', { exact: true }).click();
      await expect(checkbox).toBeChecked();
      await page.keyboard.press('Space');
      await expect(checkbox).not.toBeChecked();
    });

    test('indeterminate and disabled checkboxes', async ({ page }) => {
      await open(page, url);
      await expect(page.getByRole('checkbox', { name: 'Indeterminate' })).toHaveJSProperty('indeterminate', true);
      await expect(page.getByRole('checkbox', { name: 'Disabled checked' })).toBeDisabled();
      await expect(page.getByRole('checkbox', { name: 'Disabled checked' })).toBeChecked();
    });

    test('a toggle is a switch', async ({ page }) => {
      await open(page, url);
      const toggle = page.getByRole('switch', { name: 'Notifications' });
      await expect(toggle).not.toBeChecked();
      await page.getByText('Notifications', { exact: true }).click();
      await expect(toggle).toBeChecked();
    });

    test('arrow keys move the selection in a radio group, skipping disabled radios', async ({ page }) => {
      await open(page, url);
      const group = page.getByRole('radiogroup', { name: 'Environment' }).first();
      await group.getByRole('radio', { name: 'Test' }).focus();
      await page.keyboard.press('ArrowDown');
      await expect(group.getByRole('radio', { name: 'Acceptance' })).toBeChecked();
      await expect(group.getByRole('radio', { name: 'Acceptance' })).toBeFocused();
      await expect(group.getByRole('radio', { name: 'Test' })).not.toBeChecked();

      const disabled = page.getByRole('radiogroup', { name: 'Environment' }).nth(1);
      await expect(disabled.getByRole('radio', { name: 'Test' })).toBeDisabled();
    });

    test('a segmented control is a radio group', async ({ page }) => {
      await open(page, url);
      const period = page.getByRole('radiogroup', { name: 'Period' });
      await expect(period.getByRole('radio', { name: 'Day' })).toBeChecked();
      await period.getByText('Week').click();
      await expect(period.getByRole('radio', { name: 'Week' })).toBeChecked();
      await page.keyboard.press('ArrowRight');
      await expect(period.getByRole('radio', { name: 'Month' })).toBeChecked();
    });
  });

  test.describe(`${name}: search and icon button`, () => {
    test('typing shows the clear button; it clears and keeps focus', async ({ page }) => {
      await open(page, url);
      const search = page.locator('#search input').first();
      await expect(page.locator('#search').getByRole('button', { name: 'Clear search' })).toHaveCount(1);
      await search.fill('frank');
      await expect(page.locator('#search').getByRole('button', { name: 'Clear search' })).toHaveCount(2);
      await page.locator('#search').getByRole('button', { name: 'Clear search' }).first().click();
      await expect(search).toHaveValue('');
      await expect(search).toBeFocused();
    });

    test('Escape clears the search', async ({ page }) => {
      await open(page, url);
      const search = page.locator('#search input').nth(1);
      await expect(search).toHaveValue('frank');
      await search.focus();
      await page.keyboard.press('Escape');
      await expect(search).toHaveValue('');
      await expect(search).toHaveAccessibleName('Search');
    });

    test('icon buttons have a name', async ({ page }) => {
      await open(page, url);
      await expect(page.locator('#icon-buttons').getByRole('button', { name: 'Settings' })).toHaveCount(12);
    });
  });

  test.describe(`${name}: app shell`, () => {
    test('has landmarks, a heading and marks the current page', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 1200 });
      await open(page, url);
      const shell = page.locator('#app-shell');
      await expect(shell.getByRole('navigation', { name: 'Main' }).getByRole('link')).toHaveCount(3);
      await expect(shell.getByRole('link', { name: 'Applications', exact: true }).first()).toHaveAttribute(
        'aria-current',
        'page',
      );
      const sidebarNav = shell.getByRole('navigation', { name: 'Application' });
      await expect(sidebarNav.getByRole('link')).toHaveCount(6);
      await expect(sidebarNav.getByRole('link', { name: 'Environments' })).toHaveAttribute('aria-current', 'page');
      await expect(sidebarNav.getByRole('link', { name: 'Certificates' })).not.toHaveAttribute('aria-current');
      const crumbs = shell.getByRole('navigation', { name: 'Breadcrumb' });
      await expect(crumbs.getByRole('listitem')).toHaveCount(3);
      await expect(crumbs.locator('[aria-current=page]')).toHaveText('Test');
      await expect(shell.getByRole('heading', { level: 1, name: 'Test' })).toBeVisible();
      await expect(shell.getByRole('main')).toBeVisible();
    });

    test('a rail item shows its name as a tooltip, without repeating it as a description', async ({ page }) => {
      await open(page, url);
      const shell = page.locator('#app-shell');
      const item = shell.getByRole('link', { name: 'Monitoring' });
      await item.hover();
      await expect(page.getByRole('tooltip')).toHaveText('Monitoring');
      await expect(item).not.toHaveAttribute('aria-describedby');
      await page.mouse.move(0, 0);
      await expect(page.getByRole('tooltip')).toHaveCount(0);
    });

    test('the toggle hides and shows the sidebar next to the page', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 1200 });
      await open(page, url);
      const shell = page.locator('#app-shell');
      const sidebarNav = shell.getByRole('navigation', { name: 'Application' });
      await expect(sidebarNav).toBeVisible();
      await shell.getByRole('button', { name: 'Hide sidebar' }).click();
      await expect(sidebarNav).toBeHidden();
      const toggle = shell.getByRole('button', { name: 'Show sidebar' });
      await expect(toggle).toHaveAttribute('aria-controls', /.+/);
      await toggle.click();
      await expect(sidebarNav).toBeVisible();
      // Next to the page, a click on the page leaves it open.
      await shell.getByRole('main').click({ position: { x: 300, y: 400 } });
      await expect(sidebarNav).toBeVisible();
    });

    test('on a narrow screen the sidebar opens over the page and closes again', async ({ page }) => {
      await page.setViewportSize({ width: 1000, height: 1200 });
      await open(page, url);
      const shell = page.locator('#app-shell');
      const sidebarNav = shell.getByRole('navigation', { name: 'Application' });
      await expect(sidebarNav).toBeHidden();
      const show = shell.getByRole('button', { name: 'Show sidebar' });
      await show.click();
      await expect(sidebarNav).toBeVisible();
      // Escape closes it and gives focus back to the toggle.
      await sidebarNav.getByRole('link', { name: 'Properties' }).focus();
      await page.keyboard.press('Escape');
      await expect(sidebarNav).toBeHidden();
      await expect(show).toBeFocused();
      // A link in it closes it.
      await show.click();
      await sidebarNav.getByRole('link', { name: 'Certificates' }).click();
      await expect(sidebarNav).toBeHidden();
      // So does a click on the page.
      await show.click();
      await expect(sidebarNav).toBeVisible();
      await shell.getByRole('main').click({ position: { x: 600, y: 400 } });
      await expect(sidebarNav).toBeHidden();
    });
  });

  test.describe(`${name}: combobox`, () => {
    test('typing filters and highlights the first match; Enter picks it', async ({ page }) => {
      await open(page, url);
      const input = page.locator('#comboboxes').getByRole('combobox', { name: 'Application' }).first();
      await input.click();
      await page.keyboard.type('fr');
      await expect(page.getByRole('option')).toHaveText(['Frank!Console', 'Frank!Flow']);
      await expect(input).toHaveAttribute('aria-expanded', 'true');
      const option = (name: string) => page.getByRole('option', { name });
      await expect(input).toHaveAttribute('aria-activedescendant', (await option('Frank!Console').getAttribute('id'))!);
      await page.keyboard.press('ArrowDown');
      await expect(input).toHaveAttribute('aria-activedescendant', (await option('Frank!Flow').getAttribute('id'))!);
      await page.keyboard.press('Enter');
      await expect(input).toHaveValue('Frank!Flow');
      await expect(input).toHaveAttribute('aria-expanded', 'false');
      await expect(input).toBeFocused();
    });

    test('the arrow keys and the chevron open the whole list on the chosen option', async ({ page }) => {
      await open(page, url);
      // CSS, not role: React Aria hides the other comboboxes from screen readers while a list is open.
      const input = page.locator('#comboboxes input').nth(1);
      await expect(input).toHaveValue('Ladybug');
      await input.focus();
      // React Aria opens the list only once it has built its collection, a moment after the first render.
      await expect(async () => {
        await page.keyboard.press('ArrowDown');
        await expect(page.getByRole('option')).toHaveCount(8, { timeout: 500 });
      }).toPass();
      await expect(input).toHaveAttribute(
        'aria-activedescendant',
        (await page.getByRole('option', { name: 'Ladybug' }).getAttribute('id'))!,
      );
      await page.keyboard.press('Escape');
      await expect(page.getByRole('option')).toHaveCount(0);
      await input.locator('..').locator('button').click();
      await expect(page.getByRole('option')).toHaveCount(8);
      await expect(input).toBeFocused();
    });

    test('Escape and leaving put back the chosen label; emptying clears the choice', async ({ page }) => {
      await open(page, url);
      // CSS, not role: React Aria hides the other comboboxes from screen readers while a list is open.
      const input = page.locator('#comboboxes input').nth(1);
      await input.click();
      await page.keyboard.press('End');
      await page.keyboard.type('xyz');
      await expect(input).toHaveAttribute('aria-expanded', 'false');
      await page.keyboard.press('Escape');
      await expect(input).toHaveValue('Ladybug');
      await page.keyboard.type('zz');
      await page.keyboard.press('Tab');
      await expect(input).toHaveValue('Ladybug');
      await input.fill('');
      await expect(input).toHaveAttribute('aria-expanded', 'false');
      await page.keyboard.press('Tab');
      await expect(input).toHaveValue('');
      await input.focus();
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('option', { selected: true })).toHaveCount(0);
    });

    test('Tab picks the highlighted option', async ({ page }) => {
      await open(page, url);
      const input = page.locator('#comboboxes input').first();
      await input.click();
      await page.keyboard.type('brug');
      await expect(page.getByRole('option')).toHaveText(['Bewaarbrug', 'ZaakBrug']);
      await page.keyboard.press('Tab');
      await expect(input).toHaveValue('Bewaarbrug');
      await expect(input).not.toBeFocused();
    });

    test('a disabled option cannot be picked', async ({ page }) => {
      await open(page, url);
      const input = page.locator('#comboboxes').getByRole('combobox').first();
      await input.click();
      await page.keyboard.type('legacy');
      await expect(page.getByRole('option', { name: 'Legacy app' })).toHaveAttribute('aria-disabled', 'true');
      await page.keyboard.press('Enter');
      await expect(input).toHaveValue('');
      await expect(input).toHaveAttribute('aria-expanded', 'false');
    });

    test('a disabled combobox cannot be changed', async ({ page }) => {
      await open(page, url);
      await expect(page.locator('#comboboxes').getByRole('combobox').nth(2)).toBeDisabled();
    });
  });

  test.describe(`${name}: select in a form field`, () => {
    test('is named by its label and described by the message', async ({ page }) => {
      await open(page, url);
      const trigger = page.locator('#fields [aria-haspopup]').nth(1);
      await expect(trigger).toHaveAccessibleName('Choose an environment Environment');
      await expect(trigger).toHaveAccessibleDescription('Choose an environment.');
    });

    test('clicking the label focuses the select without opening it', async ({ page }) => {
      await open(page, url);
      await page.locator('#fields label', { hasText: 'Environment' }).first().click();
      await expect(page.locator('#fields [aria-haspopup]').first()).toBeFocused();
      await expect(page.getByRole('listbox')).toHaveCount(0);
    });
  });
}

/** Feedback, status and file upload behave the same in both frameworks. */
for (const [name, url] of Object.entries(apps)) {
  test.describe(`${name}: feedback and status`, () => {
    test('a status badge reads as its label; the glyph is decoration', async ({ page }) => {
      await open(page, url);
      await expect(page.locator('#status').getByText('Needs attention').first()).toBeVisible();
      await expect(page.locator('#status [aria-hidden="true"]', { hasText: '▲' }).first()).toBeAttached();
    });

    test('error and warning banners are alerts, info and success are status', async ({ page }) => {
      await open(page, url);
      const banners = page.locator('#banners');
      await expect(banners.getByRole('alert')).toHaveCount(3);
      await expect(banners.getByRole('status')).toHaveCount(2);
      await expect(banners.getByRole('alert').last()).toContainText('Error: Certificate expired');
    });

    test('toasts appear in the notifications region and close', async ({ page }) => {
      await open(page, url);
      const region = page.getByRole('region', { name: 'Notifications' });
      await page.getByRole('button', { name: 'Show a success toast' }).click();
      await page.getByRole('button', { name: 'Show an error toast' }).click();
      await expect(region.getByText('Configuration applied')).toBeVisible();
      await expect(region.getByRole('alert')).toContainText('Deployment failed');
      await region.getByRole('alert').getByRole('button', { name: 'Close' }).click();
      await expect(region.getByRole('alert')).toHaveCount(0);
    });

    test('a progress meter tells its value and level', async ({ page }) => {
      await open(page, url);
      const meter = page.getByRole('meter', { name: 'Processor (CPU)' });
      await expect(meter).toHaveAttribute('aria-valuenow', '45');
      await expect(meter).toHaveAttribute('aria-valuetext', '45% of 500m, Comfortable');
      await expect(page.getByRole('meter', { name: 'Storage' })).toHaveAttribute(
        'aria-valuetext',
        '10 of 10 GiB, At limit',
      );
    });

    test('a loading button is busy and stays focusable', async ({ page }) => {
      await open(page, url);
      const saving = page.locator('#button-extras').getByRole('button', { name: 'Saving' });
      await expect(saving).toHaveAttribute('aria-busy', 'true');
      await expect(saving).toHaveAttribute('aria-disabled', 'true');
      await saving.focus();
      await expect(saving).toBeFocused();
    });

    test('a spinner is announced as loading', async ({ page }) => {
      await open(page, url);
      await expect(page.locator('#button-extras').getByRole('status').first()).toHaveText('Loading');
    });
  });

  test.describe(`${name}: file upload`, () => {
    test('browsing for a file passes it on', async ({ page }) => {
      await open(page, url);
      const chooser = page.waitForEvent('filechooser');
      await page.locator('#files').getByRole('button', { name: 'browse files' }).first().click();
      await (await chooser).setFiles({ name: 'server.pem', mimeType: 'text/plain', buffer: Buffer.from('x') });
      await expect(page.getByRole('region', { name: 'Notifications' })).toContainText('Received server.pem');
    });

    test('dropping a file highlights the area and passes the file on', async ({ page }) => {
      await open(page, url);
      const area = page.locator('#files > *').first();
      const before = await area.evaluate((element) => getComputedStyle(element).borderColor);
      const transfer = await page.evaluateHandle(() => {
        const data = new DataTransfer();
        data.items.add(new File(['x'], 'app.jar'));
        return data;
      });
      await area.dispatchEvent('dragenter', { dataTransfer: transfer });
      await expect.poll(() => area.evaluate((element) => getComputedStyle(element).borderColor)).not.toBe(before);
      await area.dispatchEvent('drop', { dataTransfer: transfer });
      await expect(page.getByRole('region', { name: 'Notifications' })).toContainText('Received app.jar');
      await expect.poll(() => area.evaluate((element) => getComputedStyle(element).borderColor)).toBe(before);
    });

    test('file rows show the type, the check result and the action', async ({ page }) => {
      await open(page, url);
      const rows = page.locator('#files').getByText('documenten2archief', { exact: false });
      await expect(rows).toHaveCount(3);
      await expect(page.locator('#files')).toContainText('Format valid');
      await expect(page.locator('#files')).toContainText('Invalid format');
      await expect(page.locator('#files').getByRole('button', { name: 'Replace' })).toHaveCount(1);
    });
  });
}

/** Menus, dialogs and hints: the same keyboard and focus behaviour in both frameworks. */
for (const [name, url] of Object.entries(apps)) {
  test.describe(`${name}: overlays`, () => {
    test('menu: Enter opens on the first item, arrows skip disabled items, Enter chooses', async ({ page }) => {
      await open(page, url);
      const trigger = page.locator('#menu-trigger');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menuitem', { name: 'Restore to Test' })).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('menuitem', { name: 'Download configuration' })).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menu')).toHaveCount(0);
      await expect(trigger).toBeFocused();
      await expect(page.getByRole('region', { name: 'Notifications' })).toContainText('Chose: Download configuration');
    });

    test('menu: Escape closes and returns focus; disabled items are marked', async ({ page }) => {
      await open(page, url);
      await page.locator('#menu-trigger').click();
      await expect(page.getByRole('menuitem', { name: 'Restore to Production' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      await page.keyboard.press('Escape');
      await expect(page.getByRole('menu')).toHaveCount(0);
      await expect(page.locator('#menu-trigger')).toBeFocused();
    });

    test('modal: named and described, keeps focus inside, Escape closes and returns focus', async ({ page }) => {
      await open(page, url);
      const opener = page.getByRole('button', { name: 'Add certificate' });
      await opener.click();
      const dialog = page.getByRole('dialog', { name: 'Add certificate' });
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAccessibleDescription(/Upload a certificate for one environment/);
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press('Tab');
        expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
      }
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect(opener).toBeFocused();
    });

    test('modal: the close button and footer buttons close it; a delete confirmation is an alertdialog', async ({
      page,
    }) => {
      await open(page, url);
      await page.getByRole('button', { name: 'Restart Test' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await page.locator('#overlays').getByRole('button', { name: 'Delete version' }).click();
      await expect(page.getByRole('alertdialog', { name: 'Delete version 1.1.0?' })).toBeVisible();
      await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
      await expect(page.getByRole('alertdialog')).toHaveCount(0);
    });

    test('popover: opens as a named dialog, Escape closes and returns focus', async ({ page }) => {
      await open(page, url);
      await page.locator('#popover-trigger').click();
      await expect(page.getByRole('dialog', { name: 'Deployment details' })).toContainText('Version 1.2.0');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.locator('#popover-trigger')).toBeFocused();
    });

    test('tooltip: shows on keyboard focus as a description, not as the name', async ({ page }) => {
      await open(page, url);
      await page.locator('#popover-trigger').focus();
      await page.keyboard.press('Tab');
      const button = page.locator('#tooltip-trigger');
      await expect(page.getByRole('tooltip')).toHaveText('Open the settings');
      await expect(button).toHaveAccessibleName('Settings');
      await expect(button).toHaveAccessibleDescription('Open the settings');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('tooltip')).toHaveCount(0);
    });

    test('tooltip: shows on hover', async ({ page }) => {
      await open(page, url);
      await page.locator('#tooltip-trigger').hover();
      await expect(page.getByRole('tooltip')).toHaveText('Open the settings');
    });
  });

  test.describe(`${name}: environments`, () => {
    test('a chip reads as the full name; the stripe is decoration', async ({ page }) => {
      await open(page, url);
      const chips = page.locator('#environments > div').first();
      await expect(chips).toContainText('Acceptance');
      await expect(chips.getByText('ACC', { exact: true })).toHaveAttribute('aria-hidden', 'true');
      await expect(page.locator('#environments [aria-hidden="true"].w-full')).toHaveCount(4);
    });

    test('the switcher is a radio group: arrow keys move the selection', async ({ page }) => {
      await open(page, url);
      const group = page.locator('#environments').getByRole('radiogroup', { name: 'Environment', exact: true });
      await expect(group.getByRole('radio', { name: 'TEST' })).toBeChecked();
      await group.getByRole('radio', { name: 'TEST' }).focus();
      await page.keyboard.press('ArrowRight');
      await expect(group.getByRole('radio', { name: 'ACC' })).toBeChecked();
      await expect(group.getByRole('radio', { name: 'ACC' })).toBeFocused();
      await group.getByText('DEV').click();
      await expect(group.getByRole('radio', { name: 'DEV' })).toBeChecked();
    });

    test('a summary with a link is a link with its heading, status and versions', async ({ page }) => {
      await open(page, url);
      const link = page.getByRole('link', { name: /^Test Healthy/ });
      await expect(link.getByRole('heading', { name: 'Test', level: 3 })).toBeVisible();
      await expect(link.getByRole('term')).toHaveText(['Configuration', 'Framework']);
      await expect(link.getByRole('definition')).toHaveText(['1.1.0', '10.3']);
      await expect(page.getByRole('link', { name: /^Production/ })).toHaveCount(0);
    });
  });

  test.describe(`${name}: data display`, () => {
    test('a card has a heading; a key-value list is a description list', async ({ page }) => {
      await open(page, url);
      await expect(page.getByRole('heading', { name: 'Versions', level: 3 })).toBeVisible();
      const list = page.locator('#cards dl');
      await expect(list.getByRole('term').first()).toHaveText('Framework');
      await expect(list.getByRole('definition').first()).toContainText('10.3');
      await expect(list.getByRole('definition').first()).toContainText('Latest');
    });

    test('table: check marks read as words, the details button opens a row below', async ({ page }) => {
      await open(page, url);
      const table = page.locator('#table table').first();
      await expect(table.getByRole('columnheader', { name: 'Acceptance' })).toBeVisible();
      const row = table.getByRole('row', { name: /legacy-token/ });
      await expect(row).toContainText('Yes');
      await expect(row).toContainText('No');
      await expect(row).toContainText('Not used');

      const button = page.getByRole('button', { name: 'Values of db-password' });
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await button.press('Enter');
      await expect(button).toHaveAttribute('aria-expanded', 'true');
      const details = page.locator(`#${await button.getAttribute('aria-controls')}`);
      await expect(details).toContainText('No value set');
      await expect(details.getByRole('button', { name: 'Add' })).toHaveCount(2);
      await button.press('Space');
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(page.getByText('No value set')).toHaveCount(0);
      await expect(button).toBeFocused();
    });

    test('table: a sortable header is a button and tells the order', async ({ page }) => {
      await open(page, url);
      const header = page.locator('#table th').filter({ hasText: 'Name' });
      const names = page.locator('#table tbody td:nth-child(2) >> visible=true');
      await expect(header).toHaveAttribute('aria-sort', 'ascending');
      await expect(names.first()).toHaveText('api-key');
      await header.getByRole('button', { name: 'Name' }).press('Enter');
      await expect(header).toHaveAttribute('aria-sort', 'descending');
      await expect(names.first()).toHaveText('smtp-user');
    });

    test('filters: the search and the selects narrow the table', async ({ page }) => {
      await open(page, url);
      await expect(page.getByRole('group', { name: 'Filters' })).toBeVisible();
      await page.getByRole('searchbox', { name: 'Search secrets' }).fill('db');
      await expect(
        page
          .locator('#table tbody')
          .first()
          .getByRole('button', { name: /^Values of/ }),
      ).toHaveCount(1);
      await page.getByRole('searchbox', { name: 'Search secrets' }).fill('');
      // React Aria's trigger is a button, Angular Aria's a combobox: both have aria-haspopup.
      await page.getByRole('group', { name: 'Filters' }).locator('[aria-haspopup]').first().click();
      await page.getByRole('option', { name: 'Production' }).click();
      await expect(page.getByRole('button', { name: /^Values of/ })).toHaveCount(1);
      await expect(page.getByRole('button', { name: 'Values of smtp-user' })).toBeVisible();
    });

    test('pagination: tells the rows shown; the buttons stay focusable at the ends', async ({ page }) => {
      await open(page, url);
      const nav = page.getByRole('navigation', { name: 'Pagination' });
      await expect(nav).toContainText('1–25 of 312');
      const previous = nav.getByRole('button', { name: 'Previous page' });
      await expect(previous).toHaveAttribute('aria-disabled', 'true');
      await nav.getByRole('button', { name: 'Next page' }).click();
      await expect(nav).toContainText('26–50 of 312');
      await expect(nav).toContainText('Page 2 of 13');
      await expect(previous).not.toHaveAttribute('aria-disabled');
      await previous.click();
      await expect(previous).toBeFocused();
      await expect(previous).toHaveAttribute('aria-disabled', 'true');
    });

    test('tabs: arrows select and skip disabled tabs, Home and End, Tab goes to the panel', async ({ page }) => {
      await open(page, url);
      const list = page.getByRole('tablist', { name: 'Application' });
      await expect(list.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
      await expect(list.getByRole('tab', { name: 'Logs' })).toHaveAttribute('aria-disabled', 'true');
      await list.getByRole('tab', { name: 'Overview' }).focus();
      await page.keyboard.press('ArrowRight');
      await expect(list.getByRole('tab', { name: 'Secrets' })).toBeFocused();
      await expect(list.getByRole('tab', { name: 'Secrets' })).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByRole('tabpanel')).toHaveText('Secrets and their values per environment.');
      await page.keyboard.press('End');
      await expect(list.getByRole('tab', { name: 'Certificates' })).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(list.getByRole('tab', { name: 'Overview' })).toBeFocused();
      await page.keyboard.press('ArrowLeft');
      await expect(list.getByRole('tab', { name: 'Certificates' })).toBeFocused();
      await page.keyboard.press('Home');
      await expect(list.getByRole('tab', { name: 'Overview' })).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.getByRole('tabpanel', { name: 'Overview' })).toBeFocused();
      await list.getByRole('tab', { name: 'Logs' }).click({ force: true });
      await expect(page.getByRole('tabpanel')).toHaveText('Health and versions of the application.');
    });
  });
}

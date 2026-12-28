import { test, expect } from '@playwright/test';

test('enabling a primary action switches its label and fill together', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/themes/showcase/buttons.html');

  for (const attribute of ['disabled', 'aria-disabled']) {
    const state = await page.evaluate((attr) => {
      const button = document.createElement('button');
      button.className = 'juno-btn';
      button.textContent = 'Apply';
      button.setAttribute(attr, 'true');
      document.body.append(button);
      const colors = () => {
        const style = getComputedStyle(button);
        return [style.color, style.backgroundColor];
      };

      // Flush the disabled style first. Capture the same frame in which
      // the button becomes usable, even on a slow test machine.
      const disabled = colors();
      button.removeAttribute(attr);
      const enabled = colors();
      for (const animation of button.getAnimations()) animation.finish();
      const settled = colors();
      button.remove();
      return { disabled, enabled, settled };
    }, attribute);
    expect(state.disabled, attribute).not.toEqual(state.settled);
    expect(state.enabled, attribute).toEqual(state.settled);
  }
});

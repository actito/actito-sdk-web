import { getInboxApplicationOptions } from '../fixtures/applications';
import { expect, test } from '../fixtures/test';

test('when un-launching, it deletes the device and the next launch creates a new one', async ({
  openTabs,
  getCreatedDevices,
}) => {
  const options = getInboxApplicationOptions();
  const [tab] = await openTabs(1);

  await tab.evaluate((options) => window.e2e.core.configure(options), options);
  await tab.evaluate(() => window.e2e.core.launch());

  const [oldDeviceId] = await getCreatedDevices();
  const deletion = tab.waitForResponse(
    (response) =>
      response.request().method() === 'DELETE' &&
      response.url().endsWith(`/api/push/${oldDeviceId}`),
  );

  await tab.evaluate(() => window.e2e.core.unlaunch());

  expect((await deletion).ok()).toBe(true);
  expect(await tab.evaluate(() => window.e2e.core.isReady())).toBe(false);
  expect(await tab.evaluate(() => window.e2e.core.getCurrentDevice())).toBeUndefined();

  await tab.evaluate(() => window.e2e.core.launch());

  const devices = await getCreatedDevices();
  expect(devices).toHaveLength(2);
  expect(await tab.evaluate(() => window.e2e.core.getCurrentDevice()?.id)).toBe(devices[1]);
});

test('when un-launching while do not disturb is being updated, it does not store the device again', async ({
  openTabs,
}) => {
  const options = getInboxApplicationOptions();
  const [tab] = await openTabs(1);

  await tab.evaluate((options) => window.e2e.core.configure(options), options);
  await tab.evaluate(() => window.e2e.core.launch());

  // The answer to the do not disturb update only arrives after the device was deleted.
  await tab.route('**/api/push/*', async (route) => {
    if (!route.request().postData()?.includes('dnd')) return route.continue();

    const response = await route.fetch();
    await tab.waitForFunction(() => !window.e2e.core.getCurrentDevice());
    return route.fulfill({ response });
  });

  await tab.evaluate(async () => {
    const update = window.e2e.core.updateDoNotDisturb({ start: '22:00', end: '08:00' });
    await window.e2e.core.unlaunch();
    await update;
  });

  expect(await tab.evaluate(() => window.e2e.core.getCurrentDevice())).toBeUndefined();
});

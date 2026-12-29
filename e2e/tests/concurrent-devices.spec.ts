import { setTimeout } from 'node:timers/promises';
import { getInboxApplicationOptions } from '../fixtures/applications';
import { expect, test } from '../fixtures/test';

// Gives every tab the time to try to create a device before the first one exists. Otherwise, the
// tests could pass without the locks, when a tab happens to be faster than the others.
test.beforeEach(async ({ context }) => {
  await context.route('**/api/push', async (route) => {
    await setTimeout(1000);
    await route.continue();
  });
});

test.describe('with temporary devices', () => {
  test.use({ ignoreTemporaryDevices: false });

  test('when many tabs launch at once, it creates a single device', async ({
    openTabs,
    getCreatedDevices,
  }) => {
    const options = getInboxApplicationOptions();
    const tabs = await openTabs(3);

    await Promise.all(
      tabs.map((tab) => tab.evaluate((options) => window.e2e.core.configure(options), options)),
    );
    await Promise.all(tabs.map((tab) => tab.evaluate(() => window.e2e.core.launch())));

    const devices = await getCreatedDevices();
    expect(devices).toHaveLength(1);

    const currentDevices = await Promise.all(
      tabs.map((tab) => tab.evaluate(() => window.e2e.core.getCurrentDevice()?.id)),
    );
    expect(currentDevices).toEqual(tabs.map(() => devices[0]));
  });

  test('when many tabs launch with a deleted device, it creates a single new device', async ({
    openTabs,
    getCreatedDevices,
    deleteDevice,
  }) => {
    const options = getInboxApplicationOptions();

    const [firstTab] = await openTabs(1);
    await firstTab.evaluate((options) => window.e2e.core.configure(options), options);
    await firstTab.evaluate(() => window.e2e.core.launch());

    const [oldDeviceId] = await getCreatedDevices();
    await deleteDevice(oldDeviceId);

    const tabs = await openTabs(3);
    await Promise.all(
      tabs.map((tab) => tab.evaluate((options) => window.e2e.core.configure(options), options)),
    );

    // One tab only finds out that the device was deleted after another tab created the new one.
    const [slowTab, otherTab] = tabs;
    await slowTab.route(`**/api/push/${oldDeviceId}`, async (route) => {
      await otherTab.waitForFunction((oldDeviceId) => {
        const device = window.e2e.core.getCurrentDevice();
        return device && device.id !== oldDeviceId;
      }, oldDeviceId);

      await route.continue();
    });

    await Promise.all(tabs.map((tab) => tab.evaluate(() => window.e2e.core.launch())));

    const newDevices = (await getCreatedDevices()).filter((id) => id !== oldDeviceId);
    expect(newDevices).toHaveLength(1);

    const currentDevices = await Promise.all(
      tabs.map((tab) => tab.evaluate(() => window.e2e.core.getCurrentDevice()?.id)),
    );
    expect(currentDevices).toEqual(tabs.map(() => newDevices[0]));
  });

  test('when many tabs launch with a deleted device of the old SDK, it creates a single new device', async ({
    openTabs,
    getCreatedDevices,
  }) => {
    const options = getInboxApplicationOptions();

    // The old SDK saved the device in another format, which the first launch upgrades.
    const [firstTab] = await openTabs(1);
    await firstTab.evaluate(() => {
      const oldDevice = {
        deviceID: crypto.randomUUID(),
        transport: 'Notificare',
        sdkVersion: '2.0.0',
        appVersion: '1.0.0',
        userAgent: navigator.userAgent,
        language: 'en',
        region: 'US',
        timeZoneOffset: 0,
      };

      localStorage.setItem('notificareDevice', JSON.stringify(oldDevice));
    });

    const tabs = await openTabs(3);
    await Promise.all(
      tabs.map((tab) => tab.evaluate((options) => window.e2e.core.configure(options), options)),
    );
    await Promise.all(tabs.map((tab) => tab.evaluate(() => window.e2e.core.launch())));

    const devices = await getCreatedDevices();
    expect(devices).toHaveLength(1);

    const currentDevices = await Promise.all(
      tabs.map((tab) => tab.evaluate(() => window.e2e.core.getCurrentDevice()?.id)),
    );
    expect(currentDevices).toEqual(tabs.map(() => devices[0]));
  });
});

test.describe('without temporary devices', () => {
  test.use({ ignoreTemporaryDevices: true });
  test.skip(({ browserName }) => browserName === 'webkit', 'Push needs the real Safari.');

  test('when many tabs enable notifications at once, it creates a single device', async ({
    context,
    openTabs,
    getCreatedDevices,
  }) => {
    const options = getInboxApplicationOptions();
    const tabs = await openTabs(3);

    await Promise.all(
      tabs.map((tab) => tab.evaluate((options) => window.e2e.core.configure(options), options)),
    );
    await Promise.all(tabs.map((tab) => tab.evaluate(() => window.e2e.core.launch())));
    expect(await getCreatedDevices()).toHaveLength(0);

    await context.grantPermissions(['notifications']);
    await Promise.all(
      tabs.map((tab) => tab.evaluate(() => window.e2e.push.enableRemoteNotifications())),
    );

    const devices = await getCreatedDevices();
    expect(devices).toHaveLength(1);

    const currentDevices = await Promise.all(
      tabs.map((tab) => tab.evaluate(() => window.e2e.core.getCurrentDevice()?.id)),
    );
    expect(currentDevices).toEqual(tabs.map(() => devices[0]));
  });
});

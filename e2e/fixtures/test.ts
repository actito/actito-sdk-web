import { test as base, type Page, type Request } from '@playwright/test';

export { expect } from '@playwright/test';

interface Fixtures {
  /** Replaces the value configured in the Actito application. */
  ignoreTemporaryDevices: boolean;
  /** Opens tabs of the same browser, with the SDK loaded but not configured. */
  openTabs: (tabCount: number) => Promise<Page[]>;
  /** The ids of the devices the API created during the test. */
  getCreatedDevices: () => Promise<string[]>;
  /** Deletes a device through the API. */
  deleteDevice: (id: string) => Promise<void>;
  /** Deletes the devices created during the test, when it ends. Tests don't need to use it. */
  deleteCreatedDevices: void;
}

export const test = base.extend<Fixtures>({
  ignoreTemporaryDevices: [false, { option: true }],

  context: async ({ playwright, browserName }, use) => {
    const context = await playwright[browserName].launchPersistentContext('');
    await use(context);
    await context.close();
  },

  openTabs: async ({ context, ignoreTemporaryDevices }, use) => {
    await context.route('**/api/application/info*', async (route) => {
      const response = await route.fetch();
      if (!response.ok()) return route.fulfill({ response });

      const json = await response.json();
      Object.assign(json.application.websitePushConfig ?? {}, { ignoreTemporaryDevices });
      return route.fulfill({ response, json });
    });

    await use((tabCount) =>
      Promise.all(
        Array.from({ length: tabCount }, async () => {
          const tab = await context.newPage();
          await tab.goto('/');
          return tab;
        }),
      ),
    );
  },

  getCreatedDevices: async ({ context }, use) => {
    const creations: Request[] = [];

    context.on('request', (request) => {
      if (isDeviceCreation(request)) creations.push(request);
    });

    await use(async () => {
      const responses = await Promise.all(creations.map((request) => request.response()));
      const created = responses.filter((response) => response?.ok());
      const bodies = await Promise.all(created.map((response) => response!.json()));
      return bodies.map((body) => body.device.deviceID as string);
    });
  },

  deleteDevice: async ({ context, request: api }, use) => {
    const deletedDevices = new Set<string>();

    // The request of the SDK has the address of the API and the credentials.
    let creation: Request | undefined;
    context.on('request', (request) => {
      if (isDeviceCreation(request)) creation = request;
    });

    await use(async (id) => {
      if (deletedDevices.has(id)) return;
      if (!creation) throw new Error(`Could not delete device '${id}': no device was created.`);

      const { authorization } = creation.headers();
      const response = await api.delete(`${creation.url()}/${id}`, { headers: { authorization } });

      // The SDK may have already deleted it, by un-launching.
      if (!response.ok() && response.status() !== 404) {
        throw new Error(`Could not delete device '${id}': ${response.status()}`);
      }

      deletedDevices.add(id);
    });
  },

  deleteCreatedDevices: [
    async ({ getCreatedDevices, deleteDevice }, use) => {
      await use();

      for (const id of await getCreatedDevices()) await deleteDevice(id);
    },
    { auto: true },
  ],
});

function isDeviceCreation(request: Request): boolean {
  return request.method() === 'POST' && new URL(request.url()).pathname === '/api/push';
}

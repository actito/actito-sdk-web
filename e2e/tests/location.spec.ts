import { setTimeout } from 'node:timers/promises';
import type { Request } from '@playwright/test';
import { getInboxApplicationOptions } from '../fixtures/applications';
import { expect, test } from '../fixtures/test';

test('when a tab disables location updates, the other tabs stop sending the location', async ({
  context,
  openTabs,
}) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 38, longitude: -9 });

  const options = getInboxApplicationOptions();
  const tabs = await openTabs(2);

  await Promise.all(
    tabs.map((tab) => tab.evaluate((options) => window.e2e.core.configure(options), options)),
  );
  await Promise.all(tabs.map((tab) => tab.evaluate(() => window.e2e.core.launch())));

  const [firstTab, otherTab] = tabs;
  const firstLocation = firstTab.waitForRequest(isLocationUpdate);
  await firstTab.evaluate(() => window.e2e.geo.enableLocationUpdates());
  await firstLocation;

  await otherTab.evaluate(() => window.e2e.geo.enableLocationUpdates());
  await otherTab.evaluate(() => window.e2e.geo.disableLocationUpdates());

  const locationUpdates: Request[] = [];
  firstTab.on('request', (request) => {
    if (isLocationUpdate(request)) locationUpdates.push(request);
  });

  // Shows the position in the title, to know when the first tab gets the new one.
  await firstTab.evaluate(() => {
    navigator.geolocation.watchPosition(({ coords }) => {
      document.title = `Latitude: ${coords.latitude}`;
    });
  });

  await context.setGeolocation({ latitude: 41, longitude: -8 });
  await expect(firstTab).toHaveTitle('Latitude: 41');

  // The SDK gets it at the same time. Then, it has a second to send it.
  await setTimeout(1000);

  expect(locationUpdates).toHaveLength(0);
});

function isLocationUpdate(request: Request): boolean {
  return request.method() === 'PUT' && !!request.postData()?.includes('latitude');
}

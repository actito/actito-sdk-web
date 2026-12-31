import { afterAll, afterEach, beforeEach, describe, expect, jest, test } from '@jest/globals';
import { ActitoNotReadyError } from '~/errors/actito-not-ready-error';
import { createDevice, updateStoredDevice } from '~/internal/internal-api-device';
import { LaunchState, setLaunchState } from '~/internal/launch-state';
import { setOptions } from '~/internal/options';
import type { StoredDevice } from '~/internal/storage/entities/stored-device';
import {
  getStoredDevice,
  setStoredApplication,
  setStoredDevice,
} from '~/internal/storage/local-storage';

describe('test updateStoredDevice', () => {
  const DEVICE: StoredDevice = {
    id: 'device-1',
    timeZoneOffset: 0,
    sdkVersion: '1.0.0',
    appVersion: '1.0.0',
    userAgent: 'jest',
    language: 'en',
    region: 'US',
    userData: {},
  };

  afterEach(() => {
    setLaunchState(LaunchState.NONE);
    setStoredDevice(undefined);
  });

  test('when the device is still stored, it saves the change', () => {
    setLaunchState(LaunchState.LAUNCHED);
    setStoredDevice(DEVICE);

    updateStoredDevice(DEVICE.id, (current) => ({ ...current, userId: 'user-1' }));

    expect(getStoredDevice()).toEqual({ ...DEVICE, userId: 'user-1' });
  });

  test('when the device was removed, it does not store it again', () => {
    setLaunchState(LaunchState.LAUNCHED);

    updateStoredDevice(DEVICE.id, (current) => ({ ...current, userId: 'user-1' }));

    expect(getStoredDevice()).toBeUndefined();
  });

  test('when the device was replaced by another one, it keeps the new device', () => {
    const newDevice = { ...DEVICE, id: 'device-2' };
    setLaunchState(LaunchState.LAUNCHED);
    setStoredDevice(newDevice);

    updateStoredDevice(DEVICE.id, (current) => ({ ...current, userId: 'user-1' }));

    expect(getStoredDevice()).toEqual(newDevice);
  });

  test('when Actito is un-launching, it does not save the change', () => {
    setLaunchState(LaunchState.UNLAUNCHING);
    setStoredDevice(DEVICE);

    updateStoredDevice(DEVICE.id, (current) => ({ ...current, userId: 'user-1' }));

    expect(getStoredDevice()).toEqual(DEVICE);
  });

  test('when another tab changed the device, it keeps those changes', () => {
    setLaunchState(LaunchState.LAUNCHED);
    setStoredDevice({ ...DEVICE, userData: { plan: 'pro' } });

    updateStoredDevice(DEVICE.id, (current) => ({ ...current, userId: 'user-1' }));

    expect(getStoredDevice()).toEqual({ ...DEVICE, userData: { plan: 'pro' }, userId: 'user-1' });
  });
});

describe('test createDevice', () => {
  const originalFetch = globalThis.fetch;
  const mockFetch = jest.fn<typeof fetch>();

  // Answers the requests, running the callback while the device is being created.
  function mockRequests(whileCreating?: () => void) {
    mockFetch.mockImplementation(async (_, init) => {
      if (init?.method === 'POST') whileCreating?.();

      return {
        ok: true,
        status: 200,
        json: async () => ({ device: { deviceID: 'device-1' } }),
      } as Response;
    });
  }

  function getRequests() {
    return mockFetch.mock.calls.map(
      ([url, init]) => `${init?.method} ${new URL(`${url}`).pathname}`,
    );
  }

  beforeEach(() => {
    globalThis.fetch = mockFetch;

    setOptions({
      hosts: { cloudApi: 'https://cloud.notifica.re', restApi: 'https://push.notifica.re' },
      applicationHost: 'https://localhost',
      applicationVersion: '1.0.0',
      applicationKey: 'key-123',
      applicationSecret: 'secret-123',
    });

    setLaunchState(LaunchState.LAUNCHED);
    setStoredApplication({
      id: '123',
      name: 'My App',
      category: 'Other',
      services: {},
      userDataFields: [],
      actionCategories: [],
    });
  });

  afterEach(() => {
    mockFetch.mockReset();
    setLaunchState(LaunchState.NONE);
    setStoredApplication(undefined);
    setStoredDevice(undefined);
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
  });

  test.each(['LAUNCHING', 'LAUNCHED'] as const)(
    "when the launch state is '%s', it creates and stores the device",
    async (state) => {
      setLaunchState(LaunchState[state]);
      mockRequests();

      await createDevice();

      expect(getStoredDevice()?.id).toBe('device-1');
      expect(getRequests()).toEqual(['POST /api/push']);
    },
  );

  test('when Actito is un-launching, it should throw an error without creating the device', async () => {
    setLaunchState(LaunchState.UNLAUNCHING);

    await expect(createDevice()).rejects.toBeInstanceOf(ActitoNotReadyError);

    expect(getRequests()).toEqual([]);
  });

  test('when Actito starts un-launching while the device is being created, it should delete the device and throw an error', async () => {
    mockRequests(() => setLaunchState(LaunchState.UNLAUNCHING));

    await expect(createDevice()).rejects.toBeInstanceOf(ActitoNotReadyError);

    expect(getStoredDevice()).toBeUndefined();
    expect(getRequests()).toEqual(['POST /api/push', 'DELETE /api/push/device-1']);
  });

  test('when Actito finishes un-launching while the device is being created, it should delete the device and throw an error', async () => {
    mockRequests(() => {
      setStoredApplication(undefined);
      setLaunchState(LaunchState.CONFIGURED);
    });

    await expect(createDevice()).rejects.toBeInstanceOf(ActitoNotReadyError);

    expect(getStoredDevice()).toBeUndefined();
    expect(getRequests()).toEqual(['POST /api/push', 'DELETE /api/push/device-1']);
  });
});

import {
  type CloudCreateDevicePayload,
  type CloudCreateDeviceResponse,
  type CloudDeviceUpdateBaseAttributesPayload,
  type CloudUpgradeToLongLivedDevicePayload,
  createCloudDevice,
  deleteCloudDevice,
  registerCloudTestDevice,
  updateCloudDevice,
  upgradeToLongLivedCloudDevice,
} from '@actito/web-cloud-api';
import { getCloudApiEnvironment } from './cloud-api/environment';
import { isReady, isUnlaunching } from './launch-state';
import { logger } from './logger';
import type { StoredDevice } from './storage/entities/stored-device';
import {
  getStoredApplication,
  getStoredDevice,
  isLongLivedDevice,
  setStoredDevice,
} from './storage/local-storage';
import {
  getApplicationVersion,
  getBrowserLanguage,
  getBrowserRegion,
  getTimeZoneOffset,
  sleep,
} from './utils';
import { SDK_VERSION } from './version';
import { ActitoDeviceUnavailableError } from '~/errors/actito-device-unavailable-error';
import { ActitoNotReadyError } from '~/errors/actito-not-ready-error';
import type { CreateDeviceCommandData } from '~/internal/components/device-component';

export async function createDevice(data?: CreateDeviceCommandData) {
  if (isUnlaunching()) {
    logger.warning('Cannot create a device while Actito is un-launching.');
    throw new ActitoNotReadyError();
  }

  const environment = getCloudApiEnvironment();

  const payload: CloudCreateDevicePayload = {
    ...data,
    language: getDeviceLanguage(),
    region: getDeviceRegion(),
    platform: 'Web',
    sdkVersion: SDK_VERSION,
    appVersion: getApplicationVersion(),
    userAgent: navigator.userAgent,
    timeZoneOffset: getTimeZoneOffset(),
  };

  const response = await createCloudDevice({ environment, payload });

  // Actito may have un-launched while the device was being created.
  if (isUnlaunching() || !getStoredApplication()) {
    logger.debug('Actito un-launched while the device was being created. Deleting the device.');
    await deleteCloudDevice({ environment, deviceId: response.device.deviceID });

    throw new ActitoNotReadyError();
  }

  setStoredDevice({
    id: response.device.deviceID,
    userId: undefined,
    userName: undefined,
    timeZoneOffset: payload.timeZoneOffset,
    sdkVersion: payload.sdkVersion,
    appVersion: payload.appVersion,
    userAgent: payload.userAgent,
    language: payload.language,
    region: payload.region,
    dnd: undefined,
    userData: {},
  });
}

export async function updateDevice() {
  const device = getStoredDevice();
  if (!device) throw new ActitoDeviceUnavailableError();

  const payload: CloudDeviceUpdateBaseAttributesPayload = {
    language: getDeviceLanguage(),
    region: getDeviceRegion(),
    platform: 'Web',
    sdkVersion: SDK_VERSION,
    appVersion: getApplicationVersion(),
    userAgent: navigator.userAgent,
    timeZoneOffset: getTimeZoneOffset(),
  };

  await updateCloudDevice({
    environment: getCloudApiEnvironment(),
    deviceId: device.id,
    payload,
  });

  updateStoredDevice(device.id, (current) => ({
    ...current,
    language: payload.language,
    region: payload.region,
    sdkVersion: payload.sdkVersion,
    appVersion: payload.appVersion,
    userAgent: payload.userAgent,
    timeZoneOffset: payload.timeZoneOffset,
  }));
}

export async function upgradeToLongLivedDeviceWhenNeeded() {
  const currentDevice = getStoredDevice();
  if (!currentDevice) return;

  if (isLongLivedDevice(currentDevice) || !currentDevice.transport) return;

  logger.info('Upgrading current device from legacy format.');

  const payload: CloudUpgradeToLongLivedDevicePayload = {
    deviceID: currentDevice.id,
    transport: currentDevice.transport,
    subscriptionId: currentDevice.transport !== 'Notificare' ? currentDevice.id : undefined,
    keys: currentDevice.keys ?? undefined,
    language: currentDevice.language,
    region: currentDevice.region,
    platform: 'Web',
    sdkVersion: currentDevice.sdkVersion,
    appVersion: currentDevice.appVersion,
    userAgent: currentDevice.userAgent,
    timeZoneOffset: currentDevice.timeZoneOffset,
  };

  const response = await upgradeToLongLivedCloudDevice({
    environment: getCloudApiEnvironment(),
    payload,
  });

  const createDeviceResponse: CloudCreateDeviceResponse | undefined =
    response.status === 201 ? await response.json() : undefined;

  if (createDeviceResponse) {
    logger.debug('New device identifier created.');
  }

  setStoredDevice({
    id: createDeviceResponse?.device?.deviceID ?? currentDevice.id,
    userId: currentDevice.userId,
    userName: currentDevice.userName,
    timeZoneOffset: currentDevice.timeZoneOffset,
    sdkVersion: currentDevice.sdkVersion,
    appVersion: currentDevice.appVersion,
    userAgent: currentDevice.userAgent,
    language: currentDevice.language,
    region: currentDevice.region,
    dnd: currentDevice.dnd,
    userData: currentDevice.userData,
  });

  // Other tabs take a few milliseconds to see the saved device. Wait before releasing the lock.
  await sleep(100);
}

export async function registerTestDevice(nonce: string) {
  const device = getStoredDevice();
  if (!device) throw new ActitoDeviceUnavailableError();

  await registerCloudTestDevice({
    environment: getCloudApiEnvironment(),
    deviceId: device.id,
    nonce,
  });
}

export async function deleteDevice(): Promise<void> {
  const device = getStoredDevice();
  if (!device) throw new ActitoDeviceUnavailableError();

  await deleteCloudDevice({
    environment: getCloudApiEnvironment(),
    deviceId: device.id,
  });

  setStoredDevice(undefined);
}

export function checkPrerequisites() {
  if (!isReady()) {
    logger.warning('Actito is not ready yet.');
    throw new ActitoNotReadyError();
  }
}

export function updateStoredDevice(
  deviceId: string,
  transform: (device: StoredDevice) => StoredDevice,
) {
  const current = getStoredDevice();

  if (isUnlaunching() || current?.id !== deviceId) {
    logger.debug(
      `Discarding the local update of device '${deviceId}': it was removed or replaced meanwhile.`,
    );
    return;
  }

  setStoredDevice(transform(current));
}

export function getDeviceLanguage(): string {
  const preferredLanguage = localStorage.getItem('re.notifica.preferred_language');
  if (!preferredLanguage) return getBrowserLanguage();

  return preferredLanguage;
}

export function getDeviceRegion(): string {
  const preferredRegion = localStorage.getItem('re.notifica.preferred_region');
  if (!preferredRegion) return getBrowserRegion();

  return preferredRegion;
}

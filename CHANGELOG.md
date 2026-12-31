# CHANGELOG

## Upcoming release

- Add `trackerId` property to `ActitoNotification` and include it in notification event logs.
- Add `trackerId` property to `ActitoInAppMessage` and include it in in-app message event logs.
- Fix a bug where a notification was presented with an attachment when its URI was null or empty.
- Prevent multiple tabs from creating more than one device or push subscription at the same time.
- Fix device updates racing with `unlaunch()`.
- Fix a bug where the other open tabs kept sending the location after disabling location updates.
- Fix a bug where a device update could overwrite the changes made in another tab.

## 5.0.1

- Fix device creation when `ignoreTemporaryDevices` is set to `true`.
- Fix a bug where a new Service Worker was always registered even when there was already one with the same configuration.

## 5.0.0

Prior to upgrading to v5.x, consult the [Migration Guide](./MIGRATION.md), which outlines all necessary changes and procedures to ensure a smooth migration.

**Important changes since v4.x:**

- Prioritize the `launchConfig.applicationName` over the `application.name` for the Push Onboarding dialog and other Notification UI dialogs.
- Ensure the camera is properly switched off after closing the modal or taking a picture.
- Fixed the position of the launch floating button tooltip when the horizontal alignment was set to right and the vertical alignment to top.
- Allow multiple lines in the launch floating button tooltip.
- Improve how long content overflows in the push onboarding and in-app messages.
- Wait for the in-app message action event before executing the presenter
- Remove `branding` property the `ActitoApplication`.

## 5.0.0-beta.3

- Improve how long content overflows in the push onboarding and in-app messages.
- Wait for the in-app message action event before executing the presenter

## 5.0.0-beta.2

- Prioritize the `launchConfig.applicationName` over the `application.name` for the Push Onboarding dialog and other Notification UI dialogs.
- Fixed an issue in the main package where the exports for the user-inbox module in `package.json` incorrectly referenced another path.
- Ensure the camera is properly switched off after closing the modal or taking a picture.
- Fixed the position of the launch floating button tooltip when the horizontal alignment was set to right and the vertical alignment to top.
- Allow multiple lines in the launch floating button tooltip.

## 5.0.0-beta.1

Prior to upgrading to v5.x, consult the [Migration Guide](./MIGRATION.md), which outlines all necessary changes and procedures to ensure a smooth migration.

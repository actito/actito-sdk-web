# Development guide

### Configuring auto registration

You have the option to set up a static user for automatic registration on your device. This feature helps the process of targeting your devices during development across various app installations. Configure the following variable in `/apps/sample-next/.env.local`.

```
NEXT_PUBLIC_SAMPLE_USER_ID=
NEXT_PUBLIC_SAMPLE_USER_NAME=
```


### Google Maps API

To enable Google Maps for the sample app, configure the following variable in `/apps/sample-next/.env.local`.

```
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
```

### End-to-end tests

To run the end-to-end tests, configure the following variables in `/e2e/.env`, with the keys of two test applications: one using the device inbox and the other the user inbox.

```
CLOUD_API_HOST=
REST_API_HOST=

INBOX_APPLICATION_KEY=
INBOX_APPLICATION_SECRET=

USER_INBOX_APPLICATION_KEY=
USER_INBOX_APPLICATION_SECRET=
```

Both applications must have website push configured, with `http://localhost:3100` as an allowed domain, and location services enabled.

The browsers have to be installed once, with `yarn workspace e2e playwright install`.

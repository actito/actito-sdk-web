import type * as assets from 'actito-web/assets';
import type * as core from 'actito-web/core';
import type * as geo from 'actito-web/geo';
import type * as inAppMessaging from 'actito-web/in-app-messaging';
import type * as inbox from 'actito-web/inbox';
import type * as push from 'actito-web/push';
import type * as pushUI from 'actito-web/push-ui';
import type * as userInbox from 'actito-web/user-inbox';

declare global {
  interface Window {
    e2e: {
      core: typeof core;
      assets: typeof assets;
      geo: typeof geo;
      inAppMessaging: typeof inAppMessaging;
      inbox: typeof inbox;
      push: typeof push;
      pushUI: typeof pushUI;
      userInbox: typeof userInbox;
    };
  }
}

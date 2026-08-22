/**
 * Local notification plumbing for the MVP demo.
 *
 * In production these become server-sent pushes (Expo Push / FCM / APNs)
 * triggered by order events, the weekly menu drop, and subscription cutoffs.
 * For the demo we request permission and schedule local notifications that
 * mirror those same events so the full experience is visible on device.
 */
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: true,
  }),
});

let responseListener: Notifications.EventSubscription | null = null;

export async function initNotifications(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Ideal Nutrition',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    // Tapping an OS notification deep-links into the screen it references.
    if (!responseListener) {
      responseListener = Notifications.addNotificationResponseReceivedListener(
        (response) => {
          const href = response.notification.request.content.data?.href;
          if (typeof href === 'string' && href.startsWith('/')) {
            router.push(href as never);
          }
        },
      );
    }
    if (!Device.isDevice) return false;
    const settings = await Notifications.getPermissionsAsync();
    if (settings.granted) return true;
    const req = await Notifications.requestPermissionsAsync();
    return req.granted;
  } catch {
    return false;
  }
}

/** Fires when the mock order flips to ready/out-for-delivery (demo pacing). */
export async function scheduleOrderReadyNotification(
  orderId: string,
  method: 'pickup' | 'delivery',
): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title:
          method === 'pickup'
            ? 'Your order is ready for pickup 🛍️'
            : 'Your order is out for delivery 🚚',
        body:
          method === 'pickup'
            ? `Order ${orderId} is packed and waiting. See you soon!`
            : `Order ${orderId} — fresh meals headed your way.`,
        data: { href: `/order/${orderId}` },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 6 * 60,
        channelId: 'default',
      },
    });
  } catch {
    // Notifications are a progressive enhancement in the demo.
  }
}

/** Weekly “new menu” reminder — mirrors the site’s weekly rotation drop. */
export async function scheduleMenuDropReminder(): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'New menu just dropped 🍽️',
        body: 'This week’s fresh rotation is live. Reserve your favorites early.',
        data: { href: '/(tabs)/menu' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: 6, // Friday
        hour: 10,
        minute: 0,
        channelId: 'default',
      },
    });
  } catch {
    // best-effort
  }
}

import { Alert, Platform } from 'react-native';

/**
 * Cross-platform confirm dialog: Alert.alert is a no-op on react-native-web,
 * so the web build falls back to window.confirm. Resolves true when the user
 * accepts the destructive/confirm action.
 */
export function confirmAsync(
  title: string,
  message: string,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
): Promise<boolean> {
  if (Platform.OS === 'web') {
    const ok =
      typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`);
    return Promise.resolve(Boolean(ok));
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: cancelLabel, style: 'cancel', onPress: () => resolve(false) },
      {
        text: confirmLabel,
        style: destructive ? 'destructive' : 'default',
        onPress: () => resolve(true),
      },
    ]);
  });
}

/** Cross-platform info alert (window.alert on web). */
export function notify(title: string, message: string): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

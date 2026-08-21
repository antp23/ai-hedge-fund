import { router } from 'expo-router';
import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, EmptyState } from '@/src/components/ui';
import { useSession } from '@/src/store/sessionStore';
import { theme } from '@/src/theme/theme';
import type { AppNotification } from '@/src/types';

const KIND_EMOJI: Record<AppNotification['kind'], string> = {
  order: '📦',
  'menu-drop': '🍽️',
  subscription: '🔄',
  rewards: '⭐',
  promo: '🏷️',
};

function timeAgo(iso: string): string {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function NotificationsScreen() {
  const notifications = useSession((s) => s.notifications);
  const markRead = useSession((s) => s.markNotificationRead);
  const markAllRead = useSession((s) => s.markAllRead);

  return (
    <View style={styles.safe}>
      <FlatList
        data={notifications}
        keyExtractor={(n) => n.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          notifications.some((n) => !n.read) ? (
            <Button
              label="Mark all as read"
              variant="ghost"
              onPress={markAllRead}
              style={{ alignSelf: 'flex-end', minHeight: 36, paddingVertical: 6 }}
            />
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            emoji="🔕"
            title="No notifications"
            body="Order updates, menu drops, and reward events show up here."
          />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              markRead(item.id);
              if (item.href) router.push(item.href as never);
            }}
            style={[styles.item, !item.read && styles.itemUnread]}
          >
            <Text style={{ fontSize: 22 }}>{KIND_EMOJI[item.kind]}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[theme.text.heading, { color: theme.colors.text }]}>
                {item.title}
              </Text>
              <Text style={styles.body}>{item.body}</Text>
              <Text style={styles.time}>{timeAgo(item.at)}</Text>
            </View>
            {!item.read ? <View style={styles.dot} /> : null}
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  list: { padding: theme.spacing(4), gap: theme.spacing(2) },
  item: {
    flexDirection: 'row',
    gap: theme.spacing(3),
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing(3.5),
    alignItems: 'flex-start',
    ...theme.shadow.card,
  },
  itemUnread: { backgroundColor: theme.colors.accentSoft },
  body: { ...theme.text.body, color: theme.colors.textMuted, marginTop: 2 },
  time: { ...theme.text.caption, color: theme.colors.textFaint, marginTop: 4 },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
    marginTop: 6,
  },
});

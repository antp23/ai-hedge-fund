/** Small shared UI kit — all visual primitives draw from the brand theme. */
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { theme } from '../theme/theme';

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const variantStyle: ViewStyle =
    variant === 'primary'
      ? { backgroundColor: theme.colors.primary }
      : variant === 'secondary'
        ? { backgroundColor: theme.colors.primarySoft }
        : variant === 'danger'
          ? { backgroundColor: '#faeae6' }
          : { backgroundColor: 'transparent' };
  const labelColor: TextStyle =
    variant === 'primary'
      ? { color: theme.colors.onPrimary }
      : variant === 'danger'
        ? { color: theme.colors.danger }
        : { color: theme.colors.primary };
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        variantStyle,
        (disabled || loading) && { opacity: 0.5 },
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' ? theme.colors.onPrimary : theme.colors.primary}
        />
      ) : (
        <Text style={[styles.buttonLabel, labelColor]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  small,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  small?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        small && styles.chipSmall,
        selected && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
      ]}
    >
      <Text
        style={[
          styles.chipLabel,
          small && { fontSize: 11 },
          selected && { color: theme.colors.onPrimary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Badge({
  label,
  tone = 'green',
}: {
  label: string;
  tone?: 'green' | 'mint' | 'gold' | 'neutral';
}) {
  const tones = {
    green: { bg: theme.colors.primarySoft, fg: theme.colors.primary },
    mint: { bg: theme.colors.accentSoft, fg: '#1d7a68' },
    gold: { bg: '#f7efd4', fg: '#8a6d14' },
    neutral: { bg: '#efefec', fg: theme.colors.textMuted },
  } as const;
  const t = tones[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }]}>
      <Text style={[styles.badgeLabel, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 99,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable
        hitSlop={8}
        onPress={() => onChange(Math.max(min, value - 1))}
        style={styles.stepperButton}
      >
        <Text style={styles.stepperSign}>−</Text>
      </Pressable>
      <Text style={styles.stepperValue}>{value}</Text>
      <Pressable
        hitSlop={8}
        onPress={() => onChange(Math.min(max, value + 1))}
        style={styles.stepperButton}
      >
        <Text style={styles.stepperSign}>+</Text>
      </Pressable>
    </View>
  );
}

export function EmptyState({
  emoji,
  title,
  body,
}: {
  emoji: string;
  title: string;
  body?: string;
}) {
  return (
    <View style={styles.empty}>
      <Text style={{ fontSize: 40 }}>{emoji}</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyBody}>{body}</Text> : null}
    </View>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

export function Row({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.row, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing(4),
    ...theme.shadow.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: theme.spacing(6),
    marginBottom: theme.spacing(3),
  },
  sectionTitle: { ...theme.text.title, color: theme.colors.text },
  sectionAction: { ...theme.text.label, color: theme.colors.primary },
  button: {
    borderRadius: theme.radius.pill,
    paddingVertical: theme.spacing(3.5),
    paddingHorizontal: theme.spacing(5),
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  buttonLabel: { ...theme.text.heading },
  chip: {
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    paddingVertical: theme.spacing(2),
    paddingHorizontal: theme.spacing(3.5),
  },
  chipSmall: { paddingVertical: theme.spacing(1), paddingHorizontal: theme.spacing(2.5) },
  chipLabel: { ...theme.text.label, color: theme.colors.text },
  badge: {
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing(2),
    paddingVertical: theme.spacing(0.75),
  },
  badgeLabel: { fontSize: 11, fontWeight: '700' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.pill,
  },
  stepperButton: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperSign: { fontSize: 18, fontWeight: '700', color: theme.colors.primary },
  stepperValue: {
    minWidth: 24,
    textAlign: 'center',
    ...theme.text.heading,
    color: theme.colors.text,
  },
  empty: {
    alignItems: 'center',
    padding: theme.spacing(10),
    gap: theme.spacing(2),
  },
  emptyTitle: { ...theme.text.title, color: theme.colors.text, textAlign: 'center' },
  emptyBody: {
    ...theme.text.body,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing(3),
  },
  row: { flexDirection: 'row', alignItems: 'center' },
});

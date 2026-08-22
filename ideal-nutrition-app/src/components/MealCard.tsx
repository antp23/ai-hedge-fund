import { Image } from 'expo-image';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useCart } from '../store/cartStore';
import { theme } from '../theme/theme';
import type { Meal } from '../types';
import { Badge, Stepper } from './ui';

export function MacroStrip({ meal, compact }: { meal: Meal; compact?: boolean }) {
  const { calories, proteinG, carbsG, fatG } = meal.macros;
  if (calories == null && proteinG == null) return null;
  const items = [
    calories != null ? `${calories} cal` : null,
    proteinG != null ? `${proteinG}g protein` : null,
    carbsG != null ? `${carbsG}g carbs` : null,
    fatG != null ? `${fatG}g fat` : null,
  ].filter(Boolean);
  return (
    <Text style={[styles.macros, compact && { fontSize: 11 }]} numberOfLines={1}>
      {items.join('  ·  ')}
    </Text>
  );
}

export function MealBadges({ meal, max = 3 }: { meal: Meal; max?: number }) {
  const badges: { label: string; tone: 'green' | 'mint' | 'gold' | 'neutral' }[] = [];
  if (meal.bestSeller) badges.push({ label: 'Best Seller', tone: 'gold' });
  if (meal.newAsOf) badges.push({ label: 'New', tone: 'mint' });
  if (meal.glutenFree) badges.push({ label: 'GF', tone: 'green' });
  if (meal.nonGmo) badges.push({ label: 'Non-GMO', tone: 'neutral' });
  return (
    <View style={styles.badgeRow}>
      {badges.slice(0, max).map((b) => (
        <Badge key={b.label} label={b.label} tone={b.tone} />
      ))}
    </View>
  );
}

export function MealCard({ meal }: { meal: Meal }) {
  const lines = useCart((s) => s.lines);
  const add = useCart((s) => s.add);
  const setQuantity = useCart((s) => s.setQuantity);
  const inCart = lines.find((l) => l.mealId === meal.id)?.quantity ?? 0;

  // The navigate area and the add/stepper controls are siblings, never nested
  // Pressables: react-native-web fires BOTH handlers on nested presses
  // (stopPropagation doesn't cross its press system), which made "+ Add"
  // also open the meal page on web.
  return (
    <View style={styles.card}>
      <Pressable
        style={({ pressed }) => pressed && { opacity: 0.92 }}
        onPress={() => router.push(`/meal/${meal.handle}`)}
      >
        <View style={styles.imageWrap}>
          {meal.heroImage ? (
            <Image
              source={{ uri: meal.heroImage }}
              style={styles.image}
              contentFit="cover"
              transition={150}
            />
          ) : (
            <View style={[styles.image, styles.imageFallback]}>
              <Text style={{ fontSize: 32 }}>🥗</Text>
            </View>
          )}
          {meal.menuNumber ? (
            <View style={styles.numberTag}>
              <Text style={styles.numberTagText}>{meal.menuNumber}</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.body}>
          <MealBadges meal={meal} />
          <Text style={styles.title} numberOfLines={2}>
            {meal.displayTitle}
          </Text>
          <MacroStrip meal={meal} compact />
        </View>
      </Pressable>
      <View style={[styles.body, styles.footer]}>
        <Text style={styles.price}>${meal.price.toFixed(2)}</Text>
        {inCart === 0 ? (
          <Pressable hitSlop={6} onPress={() => add(meal.id)} style={styles.addButton}>
            <Text style={styles.addButtonText}>+ Add</Text>
          </Pressable>
        ) : (
          <Stepper value={inCart} onChange={(v) => setQuantity(meal.id, v)} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    flex: 1,
    ...theme.shadow.card,
  },
  imageWrap: { position: 'relative' },
  image: { width: '100%', aspectRatio: 1.15, backgroundColor: theme.colors.accentSoft },
  imageFallback: { alignItems: 'center', justifyContent: 'center' },
  numberTag: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  numberTagText: { color: theme.colors.onPrimary, fontSize: 12, fontWeight: '800' },
  body: { padding: theme.spacing(3), gap: theme.spacing(1.5) },
  badgeRow: { flexDirection: 'row', gap: 4, flexWrap: 'wrap', minHeight: 18 },
  title: {
    ...theme.text.label,
    fontSize: 14,
    color: theme.colors.text,
    minHeight: 36,
  },
  macros: { ...theme.text.caption, color: theme.colors.textMuted },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 0,
  },
  price: { ...theme.text.heading, color: theme.colors.text },
  addButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing(3.5),
    paddingVertical: theme.spacing(2),
  },
  addButtonText: { color: theme.colors.onPrimary, fontWeight: '700', fontSize: 13 },
});

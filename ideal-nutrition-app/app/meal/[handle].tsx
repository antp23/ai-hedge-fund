import { Image } from 'expo-image';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '@/src/api/client';
import { MealBadges } from '@/src/components/MealCard';
import { Badge, Button, Card, Divider, Row, Stepper } from '@/src/components/ui';
import { useCart } from '@/src/store/cartStore';
import { useSession } from '@/src/store/sessionStore';
import { categoryMeta, theme } from '@/src/theme/theme';
import type { Meal } from '@/src/types';

function MacroTile({ label, value, unit }: { label: string; value: number | null; unit: string }) {
  return (
    <View style={styles.macroTile}>
      <Text style={styles.macroValue}>
        {value != null ? `${value}${unit}` : '—'}
      </Text>
      <Text style={styles.macroLabel}>{label}</Text>
    </View>
  );
}

export default function MealDetailScreen() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const [meal, setMeal] = useState<Meal | null>(null);
  const lines = useCart((s) => s.lines);
  const add = useCart((s) => s.add);
  const setQuantity = useCart((s) => s.setQuantity);
  const account = useSession((s) => s.account);
  const toggleFavorite = useSession((s) => s.toggleFavorite);

  useEffect(() => {
    if (handle) api().getMeal(handle).then(setMeal);
  }, [handle]);

  if (!meal) return <View style={styles.safe} />;

  const inCart = lines.find((l) => l.mealId === meal.id)?.quantity ?? 0;
  const isFavorite = account?.favoriteMealIds.includes(meal.id) ?? false;
  const catMeta = categoryMeta[meal.category];

  return (
    <View style={styles.safe}>
      <Stack.Screen
        options={{
          title: meal.menuNumber ? `Meal #${meal.menuNumber}` : meal.displayTitle,
        }}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        {meal.heroImage ? (
          <Image
            source={{ uri: meal.heroImage }}
            style={styles.hero}
            contentFit="cover"
            transition={200}
          />
        ) : null}
        <View style={styles.body}>
          <MealBadges meal={meal} max={4} />
          <Text style={styles.title}>{meal.displayTitle}</Text>
          <Row style={{ gap: 8, marginTop: 4 }}>
            <Text style={styles.price}>${meal.price.toFixed(2)}</Text>
            {catMeta ? <Badge label={catMeta.label} tone="green" /> : null}
          </Row>

          <View style={styles.macroRow}>
            <MacroTile label="Calories" value={meal.macros.calories} unit="" />
            <MacroTile label="Protein" value={meal.macros.proteinG} unit="g" />
            <MacroTile label="Carbs" value={meal.macros.carbsG} unit="g" />
            <MacroTile label="Fat" value={meal.macros.fatG} unit="g" />
          </View>

          {meal.description ? (
            <Text style={styles.description}>{meal.description}</Text>
          ) : null}

          {meal.ingredients ? (
            <Card style={{ marginTop: theme.spacing(4) }}>
              <Text style={styles.cardHeading}>Ingredients</Text>
              <Text style={styles.cardBody}>{meal.ingredients}</Text>
              {meal.allergens.length > 0 ? (
                <>
                  <Divider />
                  <Text style={styles.cardHeading}>Contains</Text>
                  <Row style={{ gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                    {meal.allergens.map((a) => (
                      <Badge key={a} label={a} tone="neutral" />
                    ))}
                  </Row>
                </>
              ) : null}
            </Card>
          ) : null}

          <Button
            label={isFavorite ? '♥ Saved to favorites' : '♡ Save to favorites'}
            variant="ghost"
            onPress={() => toggleFavorite(meal.id)}
            style={{ marginTop: theme.spacing(2) }}
          />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {inCart === 0 ? (
          <Button
            label={`Add to order · $${meal.price.toFixed(2)}`}
            onPress={() => add(meal.id)}
            style={{ flex: 1 }}
          />
        ) : (
          <>
            <Stepper value={inCart} onChange={(v) => setQuantity(meal.id, v)} />
            <Button
              label="View order"
              onPress={() => router.push('/(tabs)/cart')}
              style={{ flex: 1 }}
            />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  hero: { width: '100%', aspectRatio: 1.3, backgroundColor: theme.colors.accentSoft },
  body: { padding: theme.spacing(4) },
  title: { ...theme.text.hero, fontSize: 24, color: theme.colors.text, marginTop: 6 },
  price: { ...theme.text.title, color: theme.colors.primary },
  macroRow: {
    flexDirection: 'row',
    gap: theme.spacing(2),
    marginTop: theme.spacing(4),
  },
  macroTile: {
    flex: 1,
    backgroundColor: theme.colors.primarySoft,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    paddingVertical: theme.spacing(3),
  },
  macroValue: { ...theme.text.title, color: theme.colors.primary },
  macroLabel: { ...theme.text.caption, color: theme.colors.textMuted },
  description: {
    ...theme.text.body,
    color: theme.colors.text,
    lineHeight: 22,
    marginTop: theme.spacing(4),
  },
  cardHeading: { ...theme.text.heading, color: theme.colors.text },
  cardBody: { ...theme.text.body, color: theme.colors.textMuted, marginTop: 6, lineHeight: 20 },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: theme.spacing(3),
    alignItems: 'center',
    padding: theme.spacing(4),
    paddingBottom: theme.spacing(8),
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
});

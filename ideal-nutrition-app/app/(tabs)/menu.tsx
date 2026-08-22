import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '@/src/api/client';
import { MealCard } from '@/src/components/MealCard';
import { Chip, EmptyState } from '@/src/components/ui';
import { categoryMeta, theme } from '@/src/theme/theme';
import type { Meal, MealCategory } from '@/src/types';

const FILTERS: { key: string; label: string }[] = [
  { key: 'all', label: 'All' },
  ...Object.entries(categoryMeta).map(([key, meta]) => ({
    key,
    label: meta.short,
  })),
  { key: 'gluten-free', label: 'Gluten-Free' },
  { key: 'new', label: 'New' },
];

export default function MenuScreen() {
  const params = useLocalSearchParams<{ category?: string }>();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    api().getMeals().then(setMeals);
  }, []);

  useEffect(() => {
    if (params.category) setFilter(params.category);
  }, [params.category]);

  const filtered = useMemo(() => {
    let list = meals;
    if (filter === 'gluten-free') list = list.filter((m) => m.glutenFree);
    else if (filter === 'new') list = list.filter((m) => m.newAsOf);
    else if (filter !== 'all')
      list = list.filter((m) => m.category === (filter as MealCategory));
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          (m.ingredients ?? '').toLowerCase().includes(q) ||
          m.menuNumber === q,
      );
    }
    return list;
  }, [meals, filter, query]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>This Week’s Menu</Text>
        <Text style={styles.subtitle}>
          Rotates weekly · {meals.length} chef-crafted items
        </Text>
        <TextInput
          style={styles.search}
          placeholder="Search meals, ingredients, or #"
          placeholderTextColor={theme.colors.textFaint}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
        />
      </View>
      <View>
        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={(f) => f.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
          renderItem={({ item }) => (
            <Chip
              label={item.label}
              selected={filter === item.key}
              onPress={() => setFilter(item.key)}
            />
          )}
        />
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(m) => m.id}
        numColumns={2}
        columnWrapperStyle={{ gap: theme.spacing(3) }}
        contentContainerStyle={styles.grid}
        renderItem={({ item }) => <MealCard meal={item} />}
        ListEmptyComponent={
          <EmptyState
            emoji="🔍"
            title="No meals match"
            body="Try a different filter or search term."
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.colors.background },
  header: { paddingHorizontal: theme.spacing(4), paddingTop: theme.spacing(2) },
  title: { ...theme.text.hero, color: theme.colors.text },
  subtitle: { ...theme.text.caption, color: theme.colors.textMuted, marginTop: 2 },
  search: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing(3.5),
    paddingVertical: theme.spacing(2.5),
    marginTop: theme.spacing(3),
    ...theme.text.body,
    color: theme.colors.text,
  },
  filters: {
    gap: theme.spacing(2),
    paddingHorizontal: theme.spacing(4),
    paddingVertical: theme.spacing(3),
  },
  grid: {
    paddingHorizontal: theme.spacing(4),
    paddingBottom: theme.spacing(8),
    gap: theme.spacing(3),
  },
});

import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const CARD_BG = '#1C1C1E';
const TEXT_MUTED = '#8E8E93';

const CATEGORY_MAP: Record<string, { icon: React.ComponentProps<typeof Ionicons>['name']; color: string }> = {
    'General':     { icon: 'earth-outline',    color: '#8E8E93' },
    'Cafe':        { icon: 'cafe-outline',     color: '#A0522D' },
    'Restaurant':  { icon: 'restaurant-outline', color: '#FF9500' },
    'Museum':      { icon: 'library-outline',   color: '#5AC8FA' },
    'Park':        { icon: 'leaf-outline',     color: '#34C759' },
    'Hotel':       { icon: 'bed-outline',      color: '#AF52DE' },
    'Attraction':  { icon: 'flame-outline',    color: '#FF2D55' },
    'Shop':        { icon: 'cart-outline',     color: '#FFD60A' },
    'Transport':   { icon: 'bus-outline',      color: '#007AFF' },
    'Nature':      { icon: 'flower-outline',   color: '#30D158' },
    'Nightlife':   { icon: 'wine-outline',     color: '#FF375F' },
    'Sports':      { icon: 'fitness-outline',  color: '#64D2FF' },
    'Shopping':    { icon: 'shirt-outline',    color: '#FF9500' },
    'Accommodation': { icon: 'home-outline',   color: '#30B0C7' },
    'Landmark':    { icon: 'compass-outline',  color: '#FFD60A' },
};

interface CategoryPickerProps {
    categories: string[];
    selected: string;
    onSelect: (category: string) => void;
}

export default function CategoryPicker({ categories, selected, onSelect }: CategoryPickerProps) {
    const items = useMemo(
        () =>
            categories.map((name) => ({
                name,
                icon: CATEGORY_MAP[name]?.icon || ('pricetag-outline' as const),
                color: CATEGORY_MAP[name]?.color || '#8E8E93',
            })),
        [categories]
    );

    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesScrollView}>
            {items.map((cat) => {
                const isSelected = selected === cat.name;
                return (
                    <TouchableOpacity
                        key={cat.name}
                        style={[styles.categoryChip, isSelected && styles.activeCategoryChip, isSelected && { borderColor: cat.color }]}
                        onPress={() => onSelect(cat.name)}
                    >
                        <Ionicons name={cat.icon} size={18} color={isSelected ? cat.color : TEXT_MUTED} />
                        <Text style={[styles.categoryChipText, isSelected && { color: cat.color }]}>
                            {cat.name}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    categoriesScrollView: { flexDirection: 'row', marginVertical: 4 },
    categoryChip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 20,
        backgroundColor: CARD_BG,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.08)',
        marginRight: 10,
        gap: 6,
    },
    activeCategoryChip: {
        backgroundColor: 'rgba(255,255,255,0.05)',
    },
    categoryChipText: { fontSize: 13, color: '#FFFFFF' },
});

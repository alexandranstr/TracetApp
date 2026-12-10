import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const PINK_ACCENT = '#FF2D55';
const CARD_BG = '#1C1C1E';

interface TagPickerProps {
    tags: { id: number; name: string }[];
    selectedIds: number[];
    onToggle: (id: number) => void;
}

export default function TagPicker({ tags, selectedIds, onToggle }: TagPickerProps) {
    return (
        <View style={styles.tagsContainer}>
            {tags.map((tag) => {
                const isSelected = selectedIds.includes(tag.id);
                return (
                    <TouchableOpacity
                        key={tag.id}
                        style={[styles.tagChip, isSelected && styles.activeTagChip]}
                        onPress={() => onToggle(tag.id)}
                    >
                        <Text style={[styles.tagChipText, isSelected && styles.activeTagChipText]}>
                            {tag.name}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    tagChip: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 18,
        backgroundColor: CARD_BG,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    activeTagChip: { backgroundColor: PINK_ACCENT, borderColor: PINK_ACCENT },
    tagChipText: { fontSize: 13, color: '#FFFFFF' },
    activeTagChipText: { fontWeight: '600', color: '#FFFFFF' },
});

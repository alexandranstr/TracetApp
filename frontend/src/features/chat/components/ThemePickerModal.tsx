import React, { useEffect, useState } from 'react';
import { Dimensions, Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BACKGROUND_THEMES, MESSAGE_COLORS } from './chatThemes';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PINK_ACCENT = '#FF2D55';

interface ThemePickerModalProps {
    visible: boolean;
    backgroundTheme: string;
    messageColor: string;
    onCancel: () => void;
    onSave: (choice: { backgroundTheme: string; messageColor: string }) => void;
}

export default function ThemePickerModal({ visible, backgroundTheme, messageColor, onCancel, onSave }: ThemePickerModalProps) {
    const [selectedTheme, setSelectedTheme] = useState('default');
    const [selectedColor, setSelectedColor] = useState('#FF2D55');

    useEffect(() => {
        if (visible) {
            setSelectedTheme(backgroundTheme);
            setSelectedColor(messageColor);
        }
    }, [visible, backgroundTheme, messageColor]);

    return (
        <Modal visible={visible} transparent={true} animationType="slide" onRequestClose={onCancel}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <Text style={styles.modalTitle}>Choose Chat Theme</Text>

                    <ScrollView contentContainerStyle={styles.themesGrid}>
                        {BACKGROUND_THEMES.map((theme) => {
                            const isSelected = selectedTheme === theme.id;
                            return (
                                <TouchableOpacity
                                    key={theme.id}
                                    style={[styles.themeCard, isSelected && styles.themeCardSelected]}
                                    onPress={() => setSelectedTheme(theme.id)}
                                    activeOpacity={0.8}
                                >
                                    {theme.source ? (
                                        <Image source={theme.source} style={styles.themeThumbnail} />
                                    ) : (
                                        <View style={[styles.themeThumbnail, { backgroundColor: '#1C1C1E', justifyContent: 'center', alignItems: 'center' }]}>
                                            <Ionicons name="moon" size={24} color="#8E8E93" />
                                        </View>
                                    )}
                                    <Text style={styles.themeName}>{theme.name}</Text>
                                    {isSelected && (
                                        <View style={styles.selectedBadge}>
                                            <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                                        </View>
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>

                    <Text style={styles.modalSectionTitle}>Message Bubble Color</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.colorPickerRow}>
                        {MESSAGE_COLORS.map((color) => {
                            const isSelected = selectedColor === color.value;
                            return (
                                <TouchableOpacity
                                    key={color.value}
                                    style={[styles.colorSwatch, isSelected && styles.colorSwatchSelected, isSelected && { borderColor: color.value }]}
                                    onPress={() => setSelectedColor(color.value)}
                                    activeOpacity={0.7}
                                >
                                    <View style={[styles.colorCircle, { backgroundColor: color.value }]}>
                                        {isSelected && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                                    </View>
                                    <Text style={styles.colorName}>{color.name}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>

                    <View style={styles.modalActions}>
                        <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.setButton}
                            onPress={() => onSave({ backgroundTheme: selectedTheme, messageColor: selectedColor })}
                        >
                            <Text style={styles.setButtonText}>Set Theme</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#1C1C1E', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '75%' },
    modalTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '700', textAlign: 'center', marginBottom: 20 },
    themesGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
    themeCard: { width: (SCREEN_WIDTH - 52) / 2, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, padding: 8, borderWidth: 2, borderColor: 'transparent', position: 'relative' },
    themeCardSelected: { borderColor: PINK_ACCENT, backgroundColor: 'rgba(255, 45, 85, 0.1)' },
    themeThumbnail: { width: '100%', height: 110, borderRadius: 10, marginBottom: 8 },
    themeName: { color: '#FFFFFF', fontSize: 13, fontWeight: '600', textAlign: 'center' },
    selectedBadge: { position: 'absolute', top: 14, right: 14, backgroundColor: PINK_ACCENT, width: 22, height: 22, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
    modalActions: { flexDirection: 'row', gap: 12, marginTop: 24 },
    cancelButton: { flex: 1, paddingVertical: 14, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 16, alignItems: 'center' },
    cancelButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
    setButton: { flex: 1, paddingVertical: 14, backgroundColor: PINK_ACCENT, borderRadius: 16, alignItems: 'center' },
    setButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
    modalSectionTitle: { color: '#A1A1AA', fontSize: 13, fontWeight: '600', marginTop: 18, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
    colorPickerRow: { paddingHorizontal: 4, paddingBottom: 4 },
    colorSwatch: { width: 54, marginRight: 12, alignItems: 'center', paddingVertical: 6, borderRadius: 12, borderWidth: 2, borderColor: 'transparent' },
    colorSwatchSelected: { backgroundColor: 'rgba(255,255,255,0.08)' },
    colorCircle: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
    colorName: { color: '#D4D4D8', fontSize: 10, fontWeight: '500', textAlign: 'center' },
});

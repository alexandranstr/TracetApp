import React from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export const PINK_ACCENT = '#FF2D55';
export const DARK_BG = '#1C1C1E';
export const CARD_BG = '#2C2C2E';

interface ProfileSheetProps {
    visible: boolean;
    title: string;
    children: React.ReactNode;
}

export default function ProfileSheet({ visible, title, children }: ProfileSheetProps) {
    return (
        <Modal visible={visible} animationType="slide" transparent={true}>
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <Text style={styles.modalTitle}>{title}</Text>
                    {children}
                </View>
            </View>
        </Modal>
    );
}

interface SheetButtonProps {
    label: string;
    onPress: () => void;
    disabled?: boolean;
    busy?: boolean;
}

export function PrimaryButton({ label, onPress, disabled, busy }: SheetButtonProps) {
    return (
        <TouchableOpacity style={styles.primaryBtn} onPress={onPress} disabled={disabled}>
            {busy ? <ActivityIndicator size="small" color="#FFF" /> : <Text style={styles.primaryBtnText}>{label}</Text>}
        </TouchableOpacity>
    );
}

export function CancelButton({ label = 'Cancel', onPress }: { label?: string; onPress: () => void }) {
    return (
        <TouchableOpacity style={styles.cancelBtn} onPress={onPress}>
            <Text style={styles.cancelBtnText}>{label}</Text>
        </TouchableOpacity>
    );
}

export const sheetStyles = StyleSheet.create({
    inputLabel: { color: '#8E8E93', fontSize: 12, marginBottom: 6 },
    modalInput: { backgroundColor: DARK_BG, color: '#FFFFFF', padding: 12, borderRadius: 10, fontSize: 15, marginBottom: 16 },
});

const styles = StyleSheet.create({
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    modalContent: { width: '100%', backgroundColor: CARD_BG, borderRadius: 16, padding: 20 },
    modalTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', textAlign: 'center', marginBottom: 16 },
    primaryBtn: { backgroundColor: PINK_ACCENT, height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
    primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
    cancelBtn: { height: 44, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
    cancelBtnText: { color: '#8E8E93', fontSize: 15 },
});

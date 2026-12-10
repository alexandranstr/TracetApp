import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

const PINK_ACCENT = '#FF2D55';
const CARD_BG = '#1C1C1E';

interface VisitDatePickerProps {
    value: Date;
    onChange: (date: Date) => void;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export default function VisitDatePicker({ value, onChange, open, onOpenChange }: VisitDatePickerProps) {
    return (
        <>
            <TouchableOpacity
                style={styles.datePickerButton}
                onPress={() => onOpenChange(!open)}
                activeOpacity={0.8}
            >
                <Ionicons name="calendar-outline" size={20} color={PINK_ACCENT} />
                <Text style={styles.datePickerText}>{value.toLocaleDateString()}</Text>
            </TouchableOpacity>

            {open && (
                <View style={styles.datePickerContainer}>
                    <DateTimePicker
                        value={value}
                        mode="date"
                        display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                        textColor="#FFFFFF"
                        themeVariant="dark"
                        onChange={(event, date) => {
                            if (Platform.OS === 'android') {
                                onOpenChange(false);
                            }
                            if (date) onChange(date);
                        }}
                    />
                    {Platform.OS === 'ios' && (
                        <TouchableOpacity
                            style={styles.datePickerDoneButton}
                            onPress={() => onOpenChange(false)}
                        >
                            <Text style={styles.datePickerDoneText}>Done</Text>
                        </TouchableOpacity>
                    )}
                </View>
            )}
        </>
    );
}

const styles = StyleSheet.create({
    datePickerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: CARD_BG,
        padding: 12,
        borderRadius: 12,
        gap: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    datePickerText: { color: '#FFFFFF', fontSize: 15 },
    datePickerContainer: {
        backgroundColor: CARD_BG,
        borderRadius: 12,
        marginTop: 8,
        padding: 12,
    },
    datePickerDoneButton: {
        alignSelf: 'flex-end',
        paddingVertical: 8,
        paddingHorizontal: 16,
    },
    datePickerDoneText: {
        color: PINK_ACCENT,
        fontWeight: '700',
        fontSize: 15,
    },
});

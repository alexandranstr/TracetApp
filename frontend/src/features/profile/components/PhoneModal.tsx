import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import CountryPicker, { Country, CountryCode } from 'react-native-country-picker-modal';
import { errorMessage } from '../../../shared/errors';
import { formatPhoneNumber, splitPhoneNumber } from '../phone';
import ProfileSheet, { CancelButton, DARK_BG, PrimaryButton, sheetStyles } from './ProfileSheet';

interface PhoneModalProps {
    visible: boolean;
    currentPhone?: string | null;
    onSave: (phoneNumber: string) => Promise<void>;
    onClose: () => void;
}

export default function PhoneModal({ visible, currentPhone, onSave, onClose }: PhoneModalProps) {
    const [countryCode, setCountryCode] = useState<CountryCode>('RO');
    const [callingCode, setCallingCode] = useState('40');
    const [rawPhoneNumber, setRawPhoneNumber] = useState('');
    const [saving, setSaving] = useState(false);
    const hasPhone = !!currentPhone && currentPhone.trim().length > 0;

    useEffect(() => {
        if (visible) setRawPhoneNumber(splitPhoneNumber(currentPhone || ''));
    }, [visible, currentPhone]);

    const onSelectCountry = (country: Country) => {
        setCountryCode(country.cca2);
        if (country.callingCode && country.callingCode.length > 0) {
            setCallingCode(country.callingCode[0]);
        }
    };

    const handleSave = async () => {
        const phoneNumber = formatPhoneNumber(rawPhoneNumber, callingCode);
        if (!phoneNumber) {
            Alert.alert('Invalid Input', 'Please enter a valid phone number.');
            return;
        }
        try {
            setSaving(true);
            await onSave(phoneNumber);
            onClose();
        } catch (error: unknown) {
            Alert.alert('Error', errorMessage(error, 'Could not save the phone number.'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <ProfileSheet visible={visible} title={hasPhone ? 'Change Phone Number' : 'Add Phone Number'}>
            <Text style={sheetStyles.inputLabel}>Phone Number</Text>

            <View style={styles.phoneInputRow}>
                <View style={styles.countryPickerBadge}>
                    <CountryPicker
                        countryCode={countryCode}
                        withFilter
                        withFlag
                        withCallingCode
                        withCallingCodeButton
                        onSelect={onSelectCountry}
                        theme={{
                            backgroundColor: DARK_BG,
                            onBackgroundTextColor: '#FFFFFF',
                            fontSize: 16,
                            filterPlaceholderTextColor: '#8E8E93',
                            activeOpacity: 0.7,
                            itemHeight: 50,
                        }}
                    />
                </View>

                <TextInput
                    style={styles.phoneTextInput}
                    placeholder="745 764 399"
                    placeholderTextColor="#8E8E93"
                    keyboardType="phone-pad"
                    value={rawPhoneNumber}
                    onChangeText={setRawPhoneNumber}
                />
            </View>

            <PrimaryButton label="Save" onPress={handleSave} disabled={saving} busy={saving} />
            <CancelButton onPress={onClose} />
        </ProfileSheet>
    );
}

const styles = StyleSheet.create({
    phoneInputRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
    countryPickerBadge: { backgroundColor: DARK_BG, borderRadius: 10, paddingHorizontal: 10, height: 48, justifyContent: 'center', marginRight: 8 },
    phoneTextInput: { flex: 1, backgroundColor: DARK_BG, color: '#FFFFFF', height: 48, borderRadius: 10, paddingHorizontal: 12, fontSize: 15 },
});

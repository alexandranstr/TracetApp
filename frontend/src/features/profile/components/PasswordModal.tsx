import React, { useState } from 'react';
import { Alert, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { errorMessage } from '../../../shared/errors';
import { passwordProblem } from '../password';
import ProfileSheet, { CancelButton, DARK_BG, PrimaryButton } from './ProfileSheet';

interface PasswordModalProps {
    visible: boolean;
    onSave: (password: string) => Promise<void>;
    onClose: () => void;
}

function PasswordField({ placeholder, value, onChange }: { placeholder: string; value: string; onChange: (text: string) => void }) {
    const [visible, setVisible] = useState(false);
    return (
        <View style={styles.passwordContainer}>
            <TextInput
                style={styles.passwordInput}
                placeholder={placeholder}
                placeholderTextColor="#8E8E93"
                secureTextEntry={!visible}
                value={value}
                onChangeText={onChange}
            />
            <TouchableOpacity onPress={() => setVisible(!visible)}>
                <Ionicons name={visible ? 'eye-off' : 'eye'} size={20} color="#8E8E93" />
            </TouchableOpacity>
        </View>
    );
}

export default function PasswordModal({ visible, onSave, onClose }: PasswordModalProps) {
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [saving, setSaving] = useState(false);

    const handleSave = async () => {
        const problem = passwordProblem(newPassword);
        if (problem) {
            Alert.alert('Weak Password', problem);
            return;
        }

        if (newPassword !== confirmPassword) {
            Alert.alert('Error', 'Passwords do not match.');
            return;
        }

        try {
            setSaving(true);
            await onSave(newPassword);
            Alert.alert('Success', 'Password updated successfully!');
            onClose();
            setNewPassword('');
            setConfirmPassword('');
        } catch (error: unknown) {
            Alert.alert('Error', errorMessage(error, 'Failed to update password.'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <ProfileSheet visible={visible} title="Change Password">
            <PasswordField placeholder="New Password" value={newPassword} onChange={setNewPassword} />
            <PasswordField placeholder="Confirm New Password" value={confirmPassword} onChange={setConfirmPassword} />

            <PrimaryButton label={saving ? 'Updating...' : 'Update Password'} onPress={handleSave} disabled={saving} />
            <CancelButton onPress={onClose} />
        </ProfileSheet>
    );
}

const styles = StyleSheet.create({
    passwordContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: DARK_BG, borderRadius: 10, paddingHorizontal: 12, marginBottom: 12 },
    passwordInput: { flex: 1, color: '#FFFFFF', height: 48, fontSize: 15 },
});

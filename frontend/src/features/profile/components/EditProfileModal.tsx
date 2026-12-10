import React, { useEffect, useState } from 'react';
import { Alert, Text, TextInput } from 'react-native';
import ProfileSheet, { CancelButton, PrimaryButton, sheetStyles } from './ProfileSheet';

interface EditProfileModalProps {
    visible: boolean;
    displayName: string;
    username: string;
    onSave: (displayName: string, username: string) => Promise<void>;
    onClose: () => void;
}

export default function EditProfileModal({ visible, displayName, username, onSave, onClose }: EditProfileModalProps) {
    const [editDisplayName, setEditDisplayName] = useState('');
    const [editUsername, setEditUsername] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (visible) {
            setEditDisplayName(displayName);
            setEditUsername(username);
        }
    }, [visible, displayName, username]);

    const handleSave = async () => {
        if (!editDisplayName.trim() || !editUsername.trim()) {
            Alert.alert('Error', 'Display Name and Username cannot be empty.');
            return;
        }

        try {
            setSaving(true);
            await onSave(editDisplayName.trim(), editUsername.trim());
            onClose();
            Alert.alert('Success', 'Profile updated successfully!');
        } catch (error) {
            Alert.alert('Error', error instanceof Error ? error.message : 'Could not update profile info.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <ProfileSheet visible={visible} title="Edit Profile Info">
            <Text style={sheetStyles.inputLabel}>Display Name</Text>
            <TextInput
                style={sheetStyles.modalInput}
                placeholder="Display Name"
                placeholderTextColor="#8E8E93"
                value={editDisplayName}
                onChangeText={setEditDisplayName}
            />

            <Text style={sheetStyles.inputLabel}>Username</Text>
            <TextInput
                style={sheetStyles.modalInput}
                placeholder="Username"
                placeholderTextColor="#8E8E93"
                autoCapitalize="none"
                value={editUsername}
                onChangeText={setEditUsername}
            />

            <PrimaryButton label={saving ? 'Saving...' : 'Save Changes'} onPress={handleSave} disabled={saving} />
            <CancelButton onPress={onClose} />
        </ProfileSheet>
    );
}

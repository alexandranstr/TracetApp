import React from 'react';
import { Text } from 'react-native';
import ProfileSheet, { CancelButton, PrimaryButton } from './ProfileSheet';

interface SupportModalProps {
    visible: boolean;
    email: string;
    onCopy: () => void;
    onClose: () => void;
}

export default function SupportModal({ visible, email, onCopy, onClose }: SupportModalProps) {
    return (
        <ProfileSheet visible={visible} title="Contact Support">
            <Text style={{ color: '#8E8E93', textAlign: 'center', marginBottom: 16 }}>
                For assistance, send an email to: {email}
            </Text>
            <PrimaryButton label="Copy Email Address" onPress={onCopy} />
            <CancelButton label="Close" onPress={onClose} />
        </ProfileSheet>
    );
}

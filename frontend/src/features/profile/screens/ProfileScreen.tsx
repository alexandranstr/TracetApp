import React, { useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    SafeAreaView,
    ScrollView,
    Alert,
    ActivityIndicator,
    Linking,
    Clipboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Photo from '../../../shared/components/Photo';
import * as ImagePicker from 'expo-image-picker';
import { useProfile } from '../useProfile';
import { imagePickerOptions, resolveImageUri } from '../../../shared/imageUpload';
import type { RootNavigation } from '../../../navigation/types';
import { errorMessage } from '../../../shared/errors';
import EditProfileModal from '../components/EditProfileModal';
import PasswordModal from '../components/PasswordModal';
import PhoneModal from '../components/PhoneModal';
import { CARD_BG, DARK_BG, PINK_ACCENT } from '../components/ProfileSheet';
import SupportModal from '../components/SupportModal';

const SUPPORT_EMAIL = 'alexandranistor735@yahoo.com';

interface ProfileScreenProps {
    currentUserId: string | null;
    navigation: RootNavigation;
}

export default function ProfileScreen({ currentUserId, navigation }: ProfileScreenProps) {
    const {
        profile: userData,
        loading,
        updateNames,
        changePhoto,
        savePhone,
        changePassword,
        signOut,
        deleteAccount,
    } = useProfile(currentUserId);
    const [isPhoneModalVisible, setIsPhoneModalVisible] = useState(false);
    const [isEditProfileVisible, setIsEditProfileVisible] = useState(false);
    const [isPasswordModalVisible, setIsPasswordModalVisible] = useState(false);
    const [isSupportModalVisible, setIsSupportModalVisible] = useState(false);

    const handlePickImage = async () => {
        const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permissionResult.granted) {
            Alert.alert('Permission Required', 'You need to grant permission to access your photo library.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync(
            imagePickerOptions({ allowsEditing: true, aspect: [1, 1] })
        );

        if (!result.canceled && result.assets[0]?.uri) {
            try {
                await changePhoto(result.assets[0].uri);
                Alert.alert('Success', 'Profile photo updated!');
            } catch (err) {
                Alert.alert('Upload Failed', err instanceof Error ? err.message : 'Could not upload photo.');
            }
        }
    };

    const handleContactSupport = async () => {
        const email = SUPPORT_EMAIL;
        const subject = 'Support Request - Tracet App';
        const url = `mailto:${email}?subject=${encodeURIComponent(subject)}`;

        try {
            const supported = await Linking.canOpenURL(url);
            if (supported) {
                await Linking.openURL(url);
            } else {
                setIsSupportModalVisible(true);
            }
        } catch {
            setIsSupportModalVisible(true);
        }
    };

    const handleCopyEmail = () => {
        Clipboard.setString(SUPPORT_EMAIL);
        Alert.alert('Copied!', 'Support email address copied to clipboard.');
        setIsSupportModalVisible(false);
    };

    const handleSignOut = async () => {
        Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Sign Out',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await signOut();
                    } catch {
                        Alert.alert('Error', 'Failed to sign out. Please try again.');
                    }
                },
            },
        ]);
    };

    const handleDeleteAccount = async () => {
        Alert.alert(
            'Delete Account',
            'Are you sure you want to permanently delete your account? This action cannot be undone.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deleteAccount();

                            navigation.reset({
                                index: 0,
                                routes: [{ name: 'Welcome' }],
                            });

                            Alert.alert('Account Deleted', 'Your account has been deleted.');
                        } catch (error: unknown) {
                            Alert.alert('Error', errorMessage(error, 'Requires recent login. Please log out and back in before deleting your account.'));
                        }
                    },
                },
            ]
        );
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={PINK_ACCENT} />
            </SafeAreaView>
        );
    }

    const resolvedPhotoUri = resolveImageUri(userData.photoUrl);

    return (
        <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                <View style={styles.profileHeader}>
                    <TouchableOpacity style={styles.avatarWrapper} onPress={handlePickImage} activeOpacity={0.8}>
                        {resolvedPhotoUri ? (
                            <Photo uri={resolvedPhotoUri} style={styles.avatar} />
                        ) : (
                            <View style={styles.avatarPlaceholder}>
                                <Ionicons name="person" size={44} color="#8E8E93" />
                            </View>
                        )}
                        <View style={styles.editBadge}>
                            <Ionicons name="camera" size={14} color="#FFFFFF" />
                        </View>
                    </TouchableOpacity>
                    <Text style={styles.displayName}>{userData.displayName}</Text>
                    <Text style={styles.username}>@{userData.username || 'username'}</Text>

                    <TouchableOpacity style={styles.editProfileBtn} onPress={() => setIsEditProfileVisible(true)}>
                        <Text style={styles.editProfileBtnText}>Edit Profile</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>ACCOUNT INFO</Text>

                    <View style={styles.inputCard}>
                        <Ionicons name="mail" size={20} color={PINK_ACCENT} style={styles.fieldIcon} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.fieldLabel}>Email</Text>
                            <Text style={styles.fieldValue}>{userData.email}</Text>
                        </View>
                    </View>

                    <View style={styles.inputCard}>
                        <Ionicons name="call" size={20} color={PINK_ACCENT} style={styles.fieldIcon} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.fieldLabel}>Phone Number</Text>
                            <Text style={[styles.fieldValue, !userData.phoneNumber && { color: '#8E8E93' }]}>
                                {userData.phoneNumber && userData.phoneNumber.trim().length > 0
                                    ? userData.phoneNumber
                                    : 'Not provided'}
                            </Text>
                        </View>
                        <TouchableOpacity style={styles.saveBadge} onPress={() => setIsPhoneModalVisible(true)}>
                            <Text style={styles.saveBadgeText}>
                                {userData.phoneNumber && userData.phoneNumber.trim().length > 0 ? 'Change' : 'Add'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>SECURITY</Text>

                    <TouchableOpacity style={styles.actionRow} onPress={() => setIsPasswordModalVisible(true)}>
                        <Ionicons name="key" size={20} color="#FFFFFF" />
                        <Text style={styles.actionText}>Change Password</Text>
                        <Ionicons name="chevron-forward" size={18} color="#8E8E93" />
                    </TouchableOpacity>

                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>SUPPORT</Text>

                    <TouchableOpacity style={styles.actionRow} onPress={handleContactSupport}>
                        <Ionicons name="mail-unread" size={20} color="#FFFFFF" />
                        <Text style={styles.actionText}>Help & Contact Support</Text>
                        <Ionicons name="chevron-forward" size={18} color="#8E8E93" />
                    </TouchableOpacity>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>ACCOUNT ACTIONS</Text>

                    <TouchableOpacity style={styles.actionRow} onPress={handleSignOut}>
                        <Ionicons name="log-out" size={20} color={PINK_ACCENT} />
                        <Text style={[styles.actionText, { color: PINK_ACCENT }]}>Sign Out</Text>
                        <Ionicons name="chevron-forward" size={18} color="#8E8E93" />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionRow} onPress={handleDeleteAccount}>
                        <Ionicons name="trash" size={20} color="#FF3B30" />
                        <Text style={[styles.actionText, { color: '#FF3B30' }]}>Delete Account</Text>
                        <Ionicons name="chevron-forward" size={18} color="#8E8E93" />
                    </TouchableOpacity>
                </View>
            </ScrollView>

            <PhoneModal
                visible={isPhoneModalVisible}
                currentPhone={userData.phoneNumber}
                onSave={savePhone}
                onClose={() => setIsPhoneModalVisible(false)}
            />

            <EditProfileModal
                visible={isEditProfileVisible}
                displayName={userData.displayName}
                username={userData.username}
                onSave={updateNames}
                onClose={() => setIsEditProfileVisible(false)}
            />

            <PasswordModal
                visible={isPasswordModalVisible}
                onSave={changePassword}
                onClose={() => setIsPasswordModalVisible(false)}
            />

            <SupportModal
                visible={isSupportModalVisible}
                email={SUPPORT_EMAIL}
                onCopy={handleCopyEmail}
                onClose={() => setIsSupportModalVisible(false)}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: DARK_BG },
    loadingContainer: { flex: 1, backgroundColor: DARK_BG, justifyContent: 'center', alignItems: 'center' },
    scrollContent: { padding: 20 },
    profileHeader: { alignItems: 'center', marginBottom: 24 },
    avatarWrapper: { position: 'relative', marginBottom: 12 },
    avatar: { width: 90, height: 90, borderRadius: 45 },
    avatarPlaceholder: { width: 90, height: 90, borderRadius: 45, backgroundColor: CARD_BG, justifyContent: 'center', alignItems: 'center' },
    editBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: PINK_ACCENT, padding: 6, borderRadius: 12 },
    displayName: { color: '#FFFFFF', fontSize: 22, fontWeight: '700' },
    username: { color: '#8E8E93', fontSize: 14, marginTop: 2 },
    editProfileBtn: { marginTop: 12, backgroundColor: CARD_BG, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
    editProfileBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
    section: { marginBottom: 24 },
    sectionTitle: { color: '#8E8E93', fontSize: 12, fontWeight: '600', marginBottom: 8, marginLeft: 4 },
    inputCard: { backgroundColor: CARD_BG, flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, marginBottom: 10 },
    fieldIcon: { marginRight: 12 },
    fieldLabel: { color: '#8E8E93', fontSize: 12 },
    fieldValue: { color: '#FFFFFF', fontSize: 15, fontWeight: '500', marginTop: 2 },
    saveBadge: { backgroundColor: PINK_ACCENT, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
    saveBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
    actionRow: { backgroundColor: CARD_BG, flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, marginBottom: 10 },
    actionText: { flex: 1, color: '#FFFFFF', fontSize: 15, fontWeight: '500', marginLeft: 12 },
});

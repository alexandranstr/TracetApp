import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Photo from '../../../shared/components/Photo';
import { resolveImageUri } from '../../../shared/imageUpload';
import AnimatedCard from './AnimatedCard';

interface UserCardProps {
    index: number;
    photoUrl?: string | null;
    displayName?: string | null;
    username: string;
    onPhotoPress: (uri: string) => void;
    children: React.ReactNode;
}

export default function UserCard({ index, photoUrl, displayName, username, onPhotoPress, children }: UserCardProps) {
    const resolvedUri = resolveImageUri(photoUrl);

    return (
        <AnimatedCard index={index} delay={60}>
            <View style={styles.glassCard}>
                <View style={styles.userInfo}>
                    <TouchableOpacity
                        style={styles.avatarContainer}
                        activeOpacity={resolvedUri ? 0.8 : 1}
                        onPress={() => {
                            if (resolvedUri) onPhotoPress(resolvedUri);
                        }}
                    >
                        {resolvedUri ? (
                            <Photo uri={resolvedUri} style={styles.avatarImage} />
                        ) : (
                            <View style={styles.avatarPlaceholder}>
                                <Ionicons name="person" size={20} color="#A1A1AA" />
                            </View>
                        )}
                    </TouchableOpacity>
                    <View style={styles.userTextContainer}>
                        <Text style={styles.displayNameText}>{displayName || username}</Text>
                        <Text style={styles.usernameText}>@{username}</Text>
                    </View>
                </View>
                {children}
            </View>
        </AnimatedCard>
    );
}

const styles = StyleSheet.create({
    glassCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        padding: 18,
        borderRadius: 22,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.09)',
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    avatarContainer: {
        position: 'relative',
    },
    avatarImage: {
        width: 54,
        height: 54,
        borderRadius: 27,
    },
    avatarPlaceholder: {
        width: 54,
        height: 54,
        borderRadius: 27,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
    },
    userTextContainer: {
        marginLeft: 16,
        flex: 1,
    },
    displayNameText: {
        color: '#FFFFFF',
        fontWeight: '700',
        fontSize: 15,
        letterSpacing: 0.2,
    },
    usernameText: {
        color: '#A1A1AA',
        fontSize: 13,
        marginTop: 2,
    },
});

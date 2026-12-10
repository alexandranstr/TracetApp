import React, { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Photo from '../../../shared/components/Photo';
import { resolveImageUri } from '../../../shared/imageUpload';
import { errorMessage } from '../../../shared/errors';
import type { Pin } from '../../pins/types';
import { useSharePin } from '../useSharePin';

const PINK_ACCENT = '#FF2D55';
const CARD_BG = '#1C1C1E';

interface SharePinSheetProps {
    visible: boolean;
    pin: Pin;
    onClose: () => void;
}

export default function SharePinSheet({ visible, pin, onClose }: SharePinSheetProps) {
    const { targets, loading, share } = useSharePin(visible, pin.userId);
    const [sendingTo, setSendingTo] = useState<number | null>(null);

    const handleShare = async (conversationId: number, name: string) => {
        setSendingTo(conversationId);
        try {
            await share(conversationId, pin.id);
            onClose();
            Alert.alert('Shared', `Sent to ${name}.`);
        } catch (error: unknown) {
            Alert.alert('Could not share', errorMessage(error, 'Please try again.'));
        } finally {
            setSendingTo(null);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
            <View style={styles.backdrop}>
                <View style={styles.sheet}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Share with a friend</Text>
                        <TouchableOpacity onPress={onClose} hitSlop={10}>
                            <Ionicons name="close" size={22} color="#FFFFFF" />
                        </TouchableOpacity>
                    </View>

                    {loading ? (
                        <ActivityIndicator color={PINK_ACCENT} style={styles.loading} />
                    ) : targets.length === 0 ? (
                        <Text style={styles.empty}>Start a chat with a friend first, then you can share pins with them.</Text>
                    ) : (
                        <FlatList
                            data={targets}
                            keyExtractor={(item) => item.conversationId.toString()}
                            renderItem={({ item }) => {
                                const name = item.displayName || item.username;
                                const photo = resolveImageUri(item.photoUrl);
                                return (
                                    <TouchableOpacity
                                        style={styles.row}
                                        disabled={sendingTo !== null}
                                        onPress={() => handleShare(item.conversationId, name)}
                                    >
                                        {photo ? (
                                            <Photo uri={photo} style={styles.avatar} />
                                        ) : (
                                            <View style={[styles.avatar, styles.avatarEmpty]}>
                                                <Ionicons name="person" size={18} color="#8E8E93" />
                                            </View>
                                        )}
                                        <View style={styles.names}>
                                            <Text style={styles.name}>{name}</Text>
                                            <Text style={styles.username}>@{item.username}</Text>
                                        </View>
                                        {sendingTo === item.conversationId ? (
                                            <ActivityIndicator color={PINK_ACCENT} />
                                        ) : (
                                            <Ionicons name="paper-plane-outline" size={20} color={PINK_ACCENT} />
                                        )}
                                    </TouchableOpacity>
                                );
                            }}
                        />
                    )}
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    sheet: { backgroundColor: '#121214', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 36, maxHeight: '70%' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    title: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
    loading: { marginVertical: 24 },
    empty: { color: '#8E8E93', fontSize: 14, textAlign: 'center', marginVertical: 24, lineHeight: 20 },
    row: { flexDirection: 'row', alignItems: 'center', backgroundColor: CARD_BG, padding: 12, borderRadius: 14, marginBottom: 8 },
    avatar: { width: 40, height: 40, borderRadius: 20 },
    avatarEmpty: { backgroundColor: '#2C2C2E', justifyContent: 'center', alignItems: 'center' },
    names: { flex: 1, marginLeft: 12 },
    name: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
    username: { color: '#8E8E93', fontSize: 12, marginTop: 2 },
});

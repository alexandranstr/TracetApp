import React from 'react';
import { FlatList, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Photo from '../../../shared/components/Photo';
import { resolveImageUri } from '../../../shared/imageUpload';
import type { PinLiker } from '../types';

interface LikersSheetProps {
    visible: boolean;
    likers: PinLiker[];
    onClose: () => void;
}

export default function LikersSheet({ visible, likers, onClose }: LikersSheetProps) {
    return (
        <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
            <View style={styles.backdrop}>
                <View style={styles.sheet}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Liked by</Text>
                        <TouchableOpacity onPress={onClose} hitSlop={10}>
                            <Ionicons name="close" size={22} color="#FFFFFF" />
                        </TouchableOpacity>
                    </View>
                    {likers.length === 0 ? (
                        <Text style={styles.empty}>No likes yet.</Text>
                    ) : (
                        <FlatList
                            data={likers}
                            keyExtractor={(item) => item.userId}
                            renderItem={({ item }) => {
                                const photo = resolveImageUri(item.userPhotoUrl);
                                return (
                                    <View style={styles.row}>
                                        {photo ? (
                                            <Photo uri={photo} style={styles.avatar} />
                                        ) : (
                                            <View style={[styles.avatar, styles.avatarEmpty]}>
                                                <Ionicons name="person" size={16} color="#8E8E93" />
                                            </View>
                                        )}
                                        <Text style={styles.name}>{item.userName}</Text>
                                        <Ionicons name="heart" size={16} color="#FF2D55" />
                                    </View>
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
    sheet: { backgroundColor: '#121214', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 36, maxHeight: '60%' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    title: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
    empty: { color: '#8E8E93', fontSize: 14, textAlign: 'center', marginVertical: 24 },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 12 },
    avatar: { width: 36, height: 36, borderRadius: 18 },
    avatarEmpty: { backgroundColor: '#2C2C2E', justifyContent: 'center', alignItems: 'center' },
    name: { flex: 1, color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});

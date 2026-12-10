import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Photo from '../../../shared/components/Photo';
import { resolveImageUri } from '../../../shared/imageUpload';
import { errorMessage } from '../../../shared/errors';
import { commentAge } from '../reactions';
import type { PinComment } from '../types';

const PINK_ACCENT = '#FF2D55';
const CARD_BG = '#1C1C1E';
const MAX_LENGTH = 500;

interface PinCommentsProps {
    comments: PinComment[];
    loading: boolean;
    onAdd: (text: string) => Promise<void>;
    onDelete: (commentId: number) => Promise<void>;
}

export default function PinComments({ comments, loading, onAdd, onDelete }: PinCommentsProps) {
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);

    const handleSend = async () => {
        if (!text.trim() || sending) return;
        setSending(true);
        try {
            await onAdd(text.trim());
            setText('');
        } catch (error: unknown) {
            Alert.alert('Could not comment', errorMessage(error, 'Please try again.'));
        } finally {
            setSending(false);
        }
    };

    const handleDelete = (commentId: number) => {
        Alert.alert('Delete comment?', 'This cannot be undone.', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: () =>
                    onDelete(commentId).catch((error: unknown) =>
                        Alert.alert('Could not delete', errorMessage(error, 'Please try again.'))
                    ),
            },
        ]);
    };

    return (
        <View style={styles.section}>
            <Text style={styles.heading}>Comments</Text>

            {loading ? (
                <ActivityIndicator color={PINK_ACCENT} style={styles.loading} />
            ) : comments.length === 0 ? (
                <Text style={styles.empty}>No comments yet. Be the first to say something.</Text>
            ) : (
                comments.map((comment) => {
                    const photo = resolveImageUri(comment.userPhotoUrl);
                    return (
                        <View key={comment.id} style={styles.comment}>
                            {photo ? (
                                <Photo uri={photo} style={styles.avatar} />
                            ) : (
                                <View style={[styles.avatar, styles.avatarEmpty]}>
                                    <Ionicons name="person" size={12} color="#FFFFFF" />
                                </View>
                            )}
                            <View style={styles.body}>
                                <Text style={styles.meta}>
                                    <Text style={styles.author}>{comment.userName}</Text>
                                    {'  '}
                                    {commentAge(comment.createdAt)}
                                </Text>
                                <Text style={styles.text}>{comment.text}</Text>
                            </View>
                            {comment.canDelete && (
                                <TouchableOpacity onPress={() => handleDelete(comment.id)} hitSlop={8}>
                                    <Ionicons name="trash-outline" size={16} color="#8E8E93" />
                                </TouchableOpacity>
                            )}
                        </View>
                    );
                })
            )}

            <View style={styles.inputRow}>
                <TextInput
                    style={styles.input}
                    placeholder="Add a comment..."
                    placeholderTextColor="#8E8E93"
                    value={text}
                    onChangeText={setText}
                    maxLength={MAX_LENGTH}
                    multiline
                />
                <TouchableOpacity onPress={handleSend} disabled={!text.trim() || sending} style={styles.send}>
                    {sending ? (
                        <ActivityIndicator size="small" color={PINK_ACCENT} />
                    ) : (
                        <Ionicons name="send" size={18} color={text.trim() ? PINK_ACCENT : '#48484A'} />
                    )}
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    section: { width: '100%', marginTop: 20 },
    heading: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', marginBottom: 12 },
    loading: { marginVertical: 12 },
    empty: { color: '#8E8E93', fontSize: 13, marginBottom: 12 },
    comment: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14, gap: 10 },
    avatar: { width: 30, height: 30, borderRadius: 15 },
    avatarEmpty: { backgroundColor: '#3A3A3C', justifyContent: 'center', alignItems: 'center' },
    body: { flex: 1 },
    meta: { color: '#8E8E93', fontSize: 12 },
    author: { color: '#FFFFFF', fontWeight: '600' },
    text: { color: '#E5E5EA', fontSize: 14, lineHeight: 19, marginTop: 2 },
    inputRow: { flexDirection: 'row', alignItems: 'flex-end', backgroundColor: CARD_BG, borderRadius: 18, paddingLeft: 14, paddingRight: 6, paddingVertical: 6, marginTop: 4 },
    input: { flex: 1, color: '#FFFFFF', fontSize: 14, maxHeight: 90, paddingVertical: 6 },
    send: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
});

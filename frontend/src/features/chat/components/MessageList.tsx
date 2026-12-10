import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Photo from '../../../shared/components/Photo';
import { resolveImageUri } from '../../../shared/imageUpload';
import { dateLabel, messageTime } from '../format';
import type { Pin } from '../../pins/types';
import type { ChatMessage } from '../types';
import SharedPinCard from './SharedPinCard';

const PINK_ACCENT = '#FF2D55';

interface MessageListProps {
    messages: ChatMessage[];
    currentUserId?: string | null;
    messageColor: string;
    onImagePress: (uri: string) => void;
    onPinPress: (pin: Pin) => void;
}

export default function MessageList({ messages, currentUserId, messageColor, onImagePress, onPinPress }: MessageListProps) {
    let lastDateLabel = '';

    return (
        <>
            {messages.map((item, index) => {
                const currentDateLabel = dateLabel(item.sentAt);
                let showDateHeader = false;

                if (currentDateLabel !== lastDateLabel) {
                    lastDateLabel = currentDateLabel;
                    showDateHeader = true;
                }

                const isMe = item.senderId === currentUserId;
                const imageUri = resolveImageUri(item.imageUrl);
                const isRead = item.isRead ?? false;
                const sharesPin = !!item.pin || !!item.pinUnavailable;

                return (
                    <React.Fragment key={item.id ? item.id.toString() : index.toString()}>
                        {showDateHeader && (
                            <View style={styles.dateHeaderContainer}>
                                <View style={styles.dateHeaderBadge}>
                                    <Text style={styles.dateHeaderText}>{currentDateLabel}</Text>
                                </View>
                            </View>
                        )}
                        <View style={[styles.bubbleContainerWithStatus, isMe ? styles.myBubbleAlign : styles.theirBubbleAlign]}>
                            <View style={styles.bubbleWrapper}>
                                <View style={[styles.bubble, isMe ? { ...styles.myBubble, backgroundColor: messageColor } : styles.theirBubble]}>
                                    {imageUri ? (
                                        <TouchableOpacity activeOpacity={0.9} onPress={() => onImagePress(imageUri)}>
                                            <Photo uri={imageUri} style={styles.messageImage} contentFit="cover" />
                                        </TouchableOpacity>
                                    ) : null}
                                    {sharesPin ? <SharedPinCard pin={item.pin} onPress={onPinPress} /> : null}
                                    {item.text && item.text !== 'Photo' && !(sharesPin && item.text === 'Shared a pin') ? (
                                        <Text style={styles.messageText}>{item.text}</Text>
                                    ) : null}
                                    <View style={styles.bubbleFooter}>
                                        <Text style={styles.timestamp}>{messageTime(item.sentAt)}</Text>
                                        {isMe && (
                                            <Ionicons
                                                name={isRead ? 'checkmark-done' : 'checkmark'}
                                                size={14}
                                                color={isRead ? '#3B82F6' : 'rgba(255,255,255,0.6)'}
                                                style={{ marginLeft: 4 }}
                                            />
                                        )}
                                    </View>
                                </View>
                            </View>
                        </View>
                    </React.Fragment>
                );
            })}
        </>
    );
}

const styles = StyleSheet.create({
    dateHeaderContainer: { alignItems: 'center', marginVertical: 14 },
    dateHeaderBadge: { backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
    dateHeaderText: { color: '#E4E4E7', fontSize: 11, fontWeight: '600' },
    bubbleContainerWithStatus: { marginBottom: 12, flexDirection: 'row', alignItems: 'flex-end' },
    myBubbleAlign: { justifyContent: 'flex-end' },
    theirBubbleAlign: { justifyContent: 'flex-start' },
    bubbleWrapper: { maxWidth: '85%' },
    bubble: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18 },
    myBubble: { backgroundColor: PINK_ACCENT, borderBottomRightRadius: 4 },
    theirBubble: { backgroundColor: 'rgba(24, 24, 27, 0.88)', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    messageText: { color: '#FFFFFF', fontSize: 15, lineHeight: 20 },
    messageImage: { width: 220, height: 160, borderRadius: 12, marginBottom: 6 },
    bubbleFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 4, alignSelf: 'flex-end' },
    timestamp: { color: 'rgba(255,255,255,0.7)', fontSize: 10 },
});

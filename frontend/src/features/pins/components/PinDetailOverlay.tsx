import React, { useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    Modal,
    TouchableOpacity,
    FlatList,
    Dimensions,
    ScrollView,
    Alert,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Photo from '../../../shared/components/Photo';
import { useFonts, Caveat_700Bold } from '@expo-google-fonts/caveat';
import { resolvedPhotoUris } from '../photos';
import { Pin } from '../types';
import { usePinActions } from '../usePinActions';
import SharePinSheet from '../../chat/components/SharePinSheet';
import { usePinReactions } from '../usePinReactions';
import PinComments from './PinComments';
import LikersSheet from './LikersSheet';

const { width } = Dimensions.get('window');
const PINK_ACCENT = '#FF2D55';
const DARK_BG = '#121214';
const CARD_BG = '#1C1C1E';
const BORDER_COLOR = 'rgba(255, 255, 255, 0.08)';

interface PinDetailOverlayProps {
    visible: boolean;
    pin: Pin | null;
    currentUserId: string;
    onClose: () => void;
    onPinDeleted: (pinId: number) => void;
    onPinUpdated: (updatedPin: Pin) => void;
}

export default function PinDetailOverlay({
                                             visible,
                                             pin,
                                             currentUserId,
                                             onClose,
                                             onPinDeleted,
                                             onPinUpdated,
                                         }: PinDetailOverlayProps) {
    const [fontsLoaded] = useFonts({
        Caveat_700Bold,
    });
    const { remove, toggleVisibility } = usePinActions();

    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [sharing, setSharing] = useState(false);
    const [showingLikers, setShowingLikers] = useState(false);
    const reactions = usePinReactions(visible && pin ? pin.id : null);

    if (!pin) return null;

    const isOwner = pin.userId === currentUserId;

    const photoUris = resolvedPhotoUris(pin);

    const handleDelete = () => {
        Alert.alert('Delete Pin', 'Are you sure you want to delete this memory?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await remove(pin.id);
                        onPinDeleted(pin.id);
                        onClose();
                    } catch (e) {
                        Alert.alert('Error', (e as Error).message);
                    }
                },
            },
        ]);
    };

    const handleToggleVisibility = async () => {
        try {
            onPinUpdated(await toggleVisibility(pin));
        } catch (e) {
            Alert.alert('Error', (e as Error).message);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
            <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <View style={styles.container}>

                    <View style={styles.topBar}>
                        <TouchableOpacity style={styles.iconBtn} onPress={onClose}>
                            <Ionicons name="close" size={20} color="#FFFFFF" />
                        </TouchableOpacity>

                        <View style={styles.ownerActions}>
                        {!pin.isPrivate && (
                            <TouchableOpacity style={styles.iconBtn} onPress={() => setSharing(true)}>
                                <Ionicons name="paper-plane-outline" size={18} color="#FFFFFF" />
                            </TouchableOpacity>
                        )}
                        {isOwner && (
                            <>
                                <TouchableOpacity style={styles.toggleBtn} onPress={handleToggleVisibility}>
                                    <Ionicons
                                        name={pin.isPrivate ? 'lock-closed' : 'globe'}
                                        size={14}
                                        color={PINK_ACCENT}
                                    />
                                    <Text style={styles.toggleText}>
                                        {pin.isPrivate ? 'Private' : 'Public'}
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity style={[styles.iconBtn, styles.deleteBtn]} onPress={handleDelete}>
                                    <Ionicons name="trash" size={18} color="#FF3B30" />
                                </TouchableOpacity>
                            </>
                        )}
                        </View>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

                        <Text style={[styles.title, fontsLoaded && { fontFamily: 'Caveat_700Bold' }]}>
                            {pin.title || 'Untitled Memory'}
                        </Text>

                        {photoUris.length > 0 ? (
                            <View style={styles.carouselContainer}>
                                <FlatList
                                    data={photoUris}
                                    horizontal
                                    pagingEnabled
                                    showsHorizontalScrollIndicator={false}
                                    keyExtractor={(_, index) => index.toString()}
                                    onScroll={(e) => {
                                        const slide = Math.round(
                                            e.nativeEvent.contentOffset.x / (width - 48)
                                        );
                                        setActiveImageIndex(slide);
                                    }}
                                    renderItem={({ item }) => (
                                        <View style={styles.imageWrapper}>
                                            <Photo
                                                uri={item}
                                                style={styles.image}
                                                contentFit="cover"
                                            />
                                        </View>
                                    )}
                                />


                                {photoUris.length > 1 && (
                                    <View style={styles.paginationDots}>
                                        {photoUris.map((_, idx) => (
                                            <View
                                                key={idx}
                                                style={[
                                                    styles.dot,
                                                    activeImageIndex === idx && styles.activeDot,
                                                ]}
                                            />
                                        ))}
                                    </View>
                                )}
                            </View>
                        ) : (
                            <View style={styles.noPhotoBox}>
                                <Ionicons name="image-outline" size={36} color="#8E8E93" />
                                <Text style={styles.noPhotoText}>No photos attached</Text>
                            </View>
                        )}

                        <View style={styles.userBadge}>
                            <View style={styles.avatarCircle}>
                                <Ionicons name="person" size={12} color="#FFFFFF" />
                            </View>
                            <Text style={styles.usernameText}>
                                {pin.userName || 'Traveler'}
                            </Text>
                        </View>

                        <View style={styles.reactionBar}>
                            <View style={styles.reaction}>
                                <TouchableOpacity onPress={reactions.toggleLike} activeOpacity={0.7} hitSlop={8}>
                                    <Ionicons
                                        name={reactions.likes.likedByMe ? 'heart' : 'heart-outline'}
                                        size={22}
                                        color={reactions.likes.likedByMe ? PINK_ACCENT : '#FFFFFF'}
                                    />
                                </TouchableOpacity>
                                <TouchableOpacity onPress={() => setShowingLikers(true)} hitSlop={8}>
                                    <Text style={styles.reactionCount}>
                                        {reactions.likes.likeCount === 1 ? '1 like' : `${reactions.likes.likeCount} likes`}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                            <View style={styles.reaction}>
                                <Ionicons name="chatbubble-outline" size={20} color="#FFFFFF" />
                                <Text style={styles.reactionCount}>{reactions.comments.length}</Text>
                            </View>
                        </View>

                        {pin.journalEntry ? (
                            <View style={styles.journalBox}>
                                <Text style={styles.journalText}>{pin.journalEntry}</Text>
                            </View>
                        ) : null}

                        {pin.location?.address ? (
                            <View style={styles.locationFooter}>
                                <Ionicons name="location-sharp" size={16} color={PINK_ACCENT} />
                                <Text style={styles.locationText}>{pin.location.address}</Text>
                            </View>
                        ) : null}
                        <PinComments
                            comments={reactions.comments}
                            loading={reactions.loading}
                            onAdd={reactions.addComment}
                            onDelete={reactions.deleteComment}
                        />
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
            <SharePinSheet visible={sharing} pin={pin} onClose={() => setSharing(false)} />
            <LikersSheet visible={showingLikers} likers={reactions.likers} onClose={() => setShowingLikers(false)} />
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.85)',
        justifyContent: 'flex-end',
    },
    container: {
        height: '88%',
        backgroundColor: DARK_BG,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        paddingHorizontal: 24,
        paddingTop: 16,
        borderWidth: 1,
        borderColor: BORDER_COLOR,
    },
    topBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    iconBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: CARD_BG,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: BORDER_COLOR,
    },
    deleteBtn: {
        backgroundColor: 'rgba(255, 59, 48, 0.12)',
        borderColor: 'rgba(255, 59, 48, 0.25)',
    },
    ownerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    toggleBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: CARD_BG,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 45, 85, 0.35)',
    },
    toggleText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '600',
    },
    scrollContent: {
        paddingBottom: 40,
        alignItems: 'center',
    },
    title: {
        fontSize: 36,
        color: '#FFFFFF',
        textAlign: 'center',
        marginVertical: 12,
        alignSelf: 'stretch',
        flexWrap: 'wrap',
    },
    carouselContainer: {
        width: width - 48,
        height: 280,
        borderRadius: 22,
        overflow: 'hidden',
        backgroundColor: CARD_BG,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: BORDER_COLOR,
        position: 'relative',
    },
    imageWrapper: {
        width: width - 48,
        height: 280,
    },
    image: {
        width: '100%',
        height: '100%',
    },
    reactionBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 20,
        marginTop: 12,
    },
    reaction: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    reactionCount: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '600',
    },
    paginationDots: {
        position: 'absolute',
        bottom: 12,
        alignSelf: 'center',
        flexDirection: 'row',
        gap: 6,
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: 'rgba(255,255,255,0.4)',
    },
    activeDot: {
        backgroundColor: PINK_ACCENT,
        width: 16,
    },
    noPhotoBox: {
        width: width - 48,
        height: 160,
        borderRadius: 22,
        backgroundColor: CARD_BG,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: BORDER_COLOR,
    },
    noPhotoText: {
        color: '#8E8E93',
        fontSize: 13,
        marginTop: 6,
    },
    userBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: CARD_BG,
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderRadius: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: BORDER_COLOR,
    },
    avatarCircle: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: PINK_ACCENT,
        justifyContent: 'center',
        alignItems: 'center',
    },
    usernameText: {
        color: '#FFFFFF',
        fontWeight: '600',
        fontSize: 13,
    },
    journalBox: {
        width: '100%',
        backgroundColor: CARD_BG,
        borderRadius: 20,
        padding: 18,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: BORDER_COLOR,
    },
    journalText: {
        color: '#E5E5EA',
        fontSize: 14,
        lineHeight: 22,
    },
    locationFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        alignSelf: 'flex-start',
        paddingHorizontal: 4,
    },
    locationText: {
        color: '#8E8E93',
        fontSize: 13,
    },
});
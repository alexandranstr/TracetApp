import React, { useRef, useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TextInput,
    ScrollView,
    TouchableOpacity,
    SafeAreaView,
    KeyboardAvoidingView,
    StatusBar,
    ActivityIndicator,
    Keyboard,
    Platform,
    Alert,
    Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Photo from '../../../shared/components/Photo';
import * as ImagePicker from 'expo-image-picker';
import { useChat } from '../useChat';
import { imagePickerOptions, resolveImageUri } from '../../../shared/imageUpload';
import type { ScreenProps } from '../../../navigation/types';
import { BACKGROUND_THEMES } from '../components/chatThemes';
import FullImageModal from '../components/FullImageModal';
import ImagePreviewModal from '../components/ImagePreviewModal';
import MessageList from '../components/MessageList';
import ThemePickerModal from '../components/ThemePickerModal';
import PinDetailOverlay from '../../pins/components/PinDetailOverlay';
import type { Pin } from '../../pins/types';

const PINK_ACCENT = '#FF2D55';

export default function ChatScreen({ navigation, route }: ScreenProps<'ChatScreen'>) {
    const { conversationId: initialConvId, partnerId, partnerName, partnerPhoto, currentUserId } = route.params || {};
    const chat = useChat({
        conversationId: initialConvId,
        partnerId,
        currentUserId,
        youBlockedPartner: route.params?.youBlockedPartner,
        partnerBlockedYou: route.params?.partnerBlockedYou,
    });
    const { messages, loading, partnerTyping, youBlockedPartner, partnerBlockedYou } = chat;
    const { backgroundTheme, messageColor } = chat.theme;

    const [inputText, setInputText] = useState('');
    const [isThemeModalVisible, setIsThemeModalVisible] = useState(false);
    const [selectedImage, setSelectedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
    const [imageCaption, setImageCaption] = useState('');
    const [uploadingImage, setUploadingImage] = useState(false);
    const [viewingFullImage, setViewingFullImage] = useState<string | null>(null);
    const [openPin, setOpenPin] = useState<Pin | null>(null);
    const [blockingUser, setBlockingUser] = useState(false);

    const scrollViewRef = useRef<ScrollView>(null);

    const handleInputChange = (text: string) => {
        setInputText(text);
        chat.notifyTyping();
    };

    const sendMessage = async () => {
        const text = inputText;
        if (!text.trim()) return;
        setInputText('');
        try {
            await chat.sendText(text);
        } catch (e) {
            Alert.alert('Error', (e as Error).message);
        }
    };

    const pickImage = async () => {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) return;
        const result = await ImagePicker.launchImageLibraryAsync(imagePickerOptions());
        if (!result.canceled && result.assets.length > 0) {
            setSelectedImage(result.assets[0]);
        }
    };

    const confirmAndSendImage = async () => {
        if (!selectedImage) return;
        setUploadingImage(true);
        Keyboard.dismiss();
        try {
            await chat.sendImage(selectedImage.uri, imageCaption);
            setSelectedImage(null);
            setImageCaption('');
        } catch (e) {
            Alert.alert('Error', `Could not send image: ${(e as Error).message}`);
        } finally {
            setUploadingImage(false);
        }
    };

    const handleSaveTheme = async (choice: { backgroundTheme: string; messageColor: string }) => {
        try {
            await chat.saveTheme(choice);
            setIsThemeModalVisible(false);
        } catch (e) {
            Alert.alert('Error', (e as Error).message);
        }
    };

    const renderHeaderAvatar = () => {
        const resolvedUri = resolveImageUri(partnerPhoto);
        if (resolvedUri) {
            return <Photo uri={resolvedUri} style={styles.avatar} />;
        }
        return (
            <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={18} color="#A1A1AA" />
            </View>
        );
    };

    const handleBlockUser = () => {
        if (!partnerId) return;
        Alert.alert(
            'Block User',
            `Are you sure you want to block ${partnerName}? They won't be able to message you or see your pins.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Block',
                    style: 'destructive',
                    onPress: async () => {
                        setBlockingUser(true);
                        try {
                            await chat.block();
                            Alert.alert('Blocked', 'User has been blocked.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
                        } catch (e) {
                            Alert.alert('Error', (e as Error).message);
                        } finally {
                            setBlockingUser(false);
                        }
                    },
                },
            ]
        );
    };

    const handleUnblockUser = async () => {
        try {
            await chat.unblock();
        } catch (e) {
            Alert.alert('Error', (e as Error).message);
        }
    };

    const activeThemeObj = BACKGROUND_THEMES.find(t => t.id === backgroundTheme);

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

            {activeThemeObj && activeThemeObj.source ? (
                <Image source={activeThemeObj.source} style={styles.backgroundImage} resizeMode="cover" />
            ) : (
                <View style={[styles.backgroundImage, { backgroundColor: '#000000' }]} />
            )}

            <SafeAreaView style={styles.headerSafeArea}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
                    </TouchableOpacity>

                    {renderHeaderAvatar()}

                    <View style={styles.partnerInfo}>
                        <Text style={styles.partnerName} numberOfLines={1}>{partnerName}</Text>
                        {partnerTyping && (
                            <Text style={styles.typingText}>typing...</Text>
                        )}
                    </View>

                    {youBlockedPartner ? (
                        <TouchableOpacity onPress={() => handleUnblockUser()} style={styles.themeBtn}>
                            <Ionicons name="ban" size={20} color="#EF4444" />
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity onPress={() => handleBlockUser()} style={styles.themeBtn} disabled={blockingUser}>
                            {blockingUser ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <Ionicons name="ban-outline" size={20} color="#FFFFFF" />
                            )}
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity onPress={() => setIsThemeModalVisible(true)} style={styles.themeBtn}>
                        <Ionicons name="color-palette-outline" size={20} color="#FFFFFF" />
                    </TouchableOpacity>
                </View>

                {youBlockedPartner && (
                    <View style={styles.blockBanner}>
                        <Ionicons name="ban" size={18} color="#EF4444" />
                        <Text style={styles.blockBannerText}>You blocked this person</Text>
                        <TouchableOpacity onPress={() => handleUnblockUser()}>
                            <Text style={styles.blockBannerUnblock}>Unblock</Text>
                        </TouchableOpacity>
                    </View>
                )}
                {partnerBlockedYou && (
                    <View style={styles.blockedByBanner}>
                        <Ionicons name="lock-closed" size={18} color="#F59E0B" />
                        <Text style={styles.blockedByBannerText}>This person blocked you</Text>
                    </View>
                )}
            </SafeAreaView>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={0}
            >
                {loading ? (
                    <ActivityIndicator size="large" color={PINK_ACCENT} style={{ marginTop: 40 }} />
                ) : (
                    <ScrollView
                        ref={scrollViewRef}
                        contentContainerStyle={styles.messageList}
                        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
                    >
                        <MessageList
                            messages={messages}
                            currentUserId={currentUserId}
                            messageColor={messageColor}
                            onImagePress={setViewingFullImage}
                            onPinPress={setOpenPin}
                        />
                    </ScrollView>
                )}

                <SafeAreaView style={styles.bottomSafeArea}>
                    <View style={styles.inputContainer}>
                        <TouchableOpacity onPress={pickImage} style={styles.attachBtn}>
                            <Ionicons name="image-outline" size={22} color="#FFFFFF" />
                        </TouchableOpacity>

                        <TextInput
                            style={styles.textInput}
                            placeholder="Message..."
                            placeholderTextColor="#71717A"
                            value={inputText}
                            onChangeText={handleInputChange}
                            multiline
                        />
                        <TouchableOpacity style={styles.sendBtn} onPress={sendMessage} activeOpacity={0.8}>
                            <Ionicons name="paper-plane" size={18} color="#FFFFFF" />
                        </TouchableOpacity>
                    </View>
                </SafeAreaView>
            </KeyboardAvoidingView>

            <ImagePreviewModal
                uri={selectedImage?.uri ?? null}
                caption={imageCaption}
                sending={uploadingImage}
                onCaptionChange={setImageCaption}
                onClose={() => setSelectedImage(null)}
                onSend={confirmAndSendImage}
            />

            <FullImageModal uri={viewingFullImage} onClose={() => setViewingFullImage(null)} />

            <PinDetailOverlay
                visible={openPin !== null}
                pin={openPin}
                currentUserId={currentUserId ?? ''}
                onClose={() => setOpenPin(null)}
                onPinDeleted={() => setOpenPin(null)}
                onPinUpdated={setOpenPin}
            />

            <ThemePickerModal
                visible={isThemeModalVisible}
                backgroundTheme={backgroundTheme}
                messageColor={messageColor}
                onCancel={() => setIsThemeModalVisible(false)}
                onSave={handleSaveTheme}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000000' },
    backgroundImage: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
    headerSafeArea: { backgroundColor: 'rgba(0,0,0,0.3)', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 10 : 8, paddingBottom: 12 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
    avatar: { width: 36, height: 36, borderRadius: 18, marginRight: 10 },
    avatarPlaceholder: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255, 255, 255, 0.12)', justifyContent: 'center', alignItems: 'center', marginRight: 10, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.2)' },
    partnerInfo: { flex: 1, marginLeft: 10 },
    partnerName: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
    typingText: { color: PINK_ACCENT, fontSize: 12, fontWeight: '500', marginTop: 1 },
    themeBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
    messageList: { paddingHorizontal: 16, paddingVertical: 16 },
    bottomSafeArea: { backgroundColor: 'rgba(13,14,18,0.92)' },
    inputContainer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
    attachBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
    textInput: { flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, color: '#FFFFFF', fontSize: 15, maxHeight: 100 },
    sendBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: PINK_ACCENT, justifyContent: 'center', alignItems: 'center', marginLeft: 10 },
    blockBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(239, 68, 68, 0.15)',
        paddingHorizontal: 16,
        paddingVertical: 10,
        gap: 8,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(239, 68, 68, 0.2)'
    },
    blockBannerText: {
        flex: 1,
        color: '#EF4444',
        fontSize: 13,
        fontWeight: '600'
    },
    blockBannerUnblock: {
        color: '#10B981',
        fontSize: 13,
        fontWeight: '700'
    },
    blockedByBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(245, 158, 11, 0.15)',
        paddingHorizontal: 16,
        paddingVertical: 10,
        gap: 8,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(245, 158, 11, 0.2)'
    },
    blockedByBannerText: {
        flex: 1,
        color: '#F59E0B',
        fontSize: 13,
        fontWeight: '600'
    },
});

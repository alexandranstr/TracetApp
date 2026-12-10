import React from 'react';
import {
    ActivityIndicator,
    Keyboard,
    KeyboardAvoidingView,
    Modal,
    Platform,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Photo from '../../../shared/components/Photo';

const PINK_ACCENT = '#FF2D55';

interface ImagePreviewModalProps {
    uri: string | null;
    caption: string;
    sending: boolean;
    onCaptionChange: (caption: string) => void;
    onClose: () => void;
    onSend: () => void;
}

export default function ImagePreviewModal({ uri, caption, sending, onCaptionChange, onClose, onSend }: ImagePreviewModalProps) {
    return (
        <Modal visible={!!uri} transparent={true} animationType="fade" onRequestClose={onClose}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <SafeAreaView style={styles.previewOverlay}>
                    <View style={styles.previewHeader}>
                        <TouchableOpacity onPress={onClose} style={styles.previewCloseBtn}>
                            <Ionicons name="close" size={26} color="#FFFFFF" />
                        </TouchableOpacity>
                        <Text style={styles.previewTitle}>Send Photo</Text>
                        <View style={{ width: 40 }} />
                    </View>

                    {uri && (
                        <View style={styles.previewImageContainer}>
                            <Photo uri={uri} style={styles.previewImage} contentFit="contain" />
                        </View>
                    )}

                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        style={styles.previewInputContainer}
                    >
                        <TextInput
                            style={styles.previewTextInput}
                            placeholder="Add a caption..."
                            placeholderTextColor="#8E8E93"
                            value={caption}
                            onChangeText={onCaptionChange}
                            multiline
                            returnKeyType="done"
                            onSubmitEditing={Keyboard.dismiss}
                        />
                        <TouchableOpacity style={styles.previewSendBtn} onPress={onSend} disabled={sending}>
                            {sending ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <Ionicons name="paper-plane" size={20} color="#FFFFFF" />
                            )}
                        </TouchableOpacity>
                    </KeyboardAvoidingView>
                </SafeAreaView>
            </TouchableWithoutFeedback>
        </Modal>
    );
}

const styles = StyleSheet.create({
    previewOverlay: { flex: 1, backgroundColor: '#000000', justifyContent: 'space-between' },
    previewHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
    previewCloseBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center' },
    previewTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
    previewImageContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', marginVertical: 10 },
    previewImage: { width: '100%', height: '100%' },
    previewInputContainer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#18181B' },
    previewTextInput: { flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, color: '#FFFFFF', fontSize: 15, maxHeight: 100 },
    previewSendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: PINK_ACCENT, justifyContent: 'center', alignItems: 'center', marginLeft: 10 },
});

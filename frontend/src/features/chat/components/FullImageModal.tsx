import React from 'react';
import { Dimensions, Modal, SafeAreaView, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Photo from '../../../shared/components/Photo';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface FullImageModalProps {
    uri: string | null;
    onClose: () => void;
}

export default function FullImageModal({ uri, onClose }: FullImageModalProps) {
    return (
        <Modal visible={!!uri} transparent={true} animationType="fade" onRequestClose={onClose}>
            <SafeAreaView style={styles.fullScreenOverlay}>
                <TouchableOpacity style={styles.fullScreenCloseBtn} onPress={onClose}>
                    <Ionicons name="close" size={28} color="#FFFFFF" />
                </TouchableOpacity>
                {uri && <Photo uri={uri} style={styles.fullScreenImage} contentFit="contain" />}
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    fullScreenOverlay: { flex: 1, backgroundColor: '#000000', justifyContent: 'center', alignItems: 'center' },
    fullScreenCloseBtn: { position: 'absolute', top: 50, right: 20, zIndex: 10, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
    fullScreenImage: { width: SCREEN_WIDTH, height: '80%' },
});

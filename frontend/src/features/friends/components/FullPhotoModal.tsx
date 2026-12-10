import React from 'react';
import { Modal, StyleSheet, TouchableWithoutFeedback, View } from 'react-native';
import Photo from '../../../shared/components/Photo';

interface FullPhotoModalProps {
    uri: string | null;
    onClose: () => void;
}

export default function FullPhotoModal({ uri, onClose }: FullPhotoModalProps) {
    return (
        <Modal visible={!!uri} transparent={true} animationType="fade" onRequestClose={onClose}>
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.modalOverlay}>
                    {uri && <Photo uri={uri} style={styles.fullCircleImage} />}
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    fullCircleImage: {
        width: 280,
        height: 280,
        borderRadius: 140,
        borderWidth: 2,
        borderColor: 'rgba(255, 255, 255, 0.2)',
    },
});

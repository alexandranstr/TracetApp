import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Photo from '../../../../shared/components/Photo';
import { resolveImageUri } from '../../../../shared/imageUpload';

const PINK_ACCENT = '#FF2D55';
const DARK_BG = '#121212';
const CARD_BG = '#1C1C1E';

interface PhotoStripProps {
    photoUrls: string[];
    uploading: boolean;
    onAdd: () => void;
    onRemove: (index: number) => void;
}

export default function PhotoStrip({ photoUrls, uploading, onAdd, onRemove }: PhotoStripProps) {
    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photosScrollView}>
            {photoUrls.map((uri, index) => {
                const resolvedUri = resolveImageUri(uri);
                return (
                    <View key={`${uri}-${index}`} style={styles.photoContainer}>
                        <Photo uri={resolvedUri || uri} style={styles.photoThumbnail} />
                        <TouchableOpacity
                            style={styles.removePhotoButton}
                            onPress={() => onRemove(index)}
                            activeOpacity={0.8}
                        >
                            <Ionicons name="close-circle-sharp" size={22} color={PINK_ACCENT} />
                        </TouchableOpacity>
                    </View>
                );
            })}
            <TouchableOpacity style={styles.addPhotoButton} onPress={onAdd} disabled={uploading}>
                {uploading ? (
                    <View style={{ alignItems: 'center' }}>
                        <ActivityIndicator size="small" color={PINK_ACCENT} />
                        <Text style={styles.addPhotoText}>Uploading...</Text>
                    </View>
                ) : (
                    <>
                        <Ionicons name="camera-outline" size={26} color={PINK_ACCENT} />
                        <Text style={styles.addPhotoText}>Add Photo</Text>
                    </>
                )}
            </TouchableOpacity>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    photosScrollView: { flexDirection: 'row', marginVertical: 4 },
    photoContainer: {
        position: 'relative',
        marginRight: 12,
        paddingTop: 8,
        paddingRight: 8,
    },
    photoThumbnail: { width: 88, height: 88, borderRadius: 12 },
    removePhotoButton: {
        position: 'absolute',
        top: 0,
        right: 0,
        backgroundColor: DARK_BG,
        borderRadius: 11,
        zIndex: 10,
    },
    addPhotoButton: {
        width: 88,
        height: 88,
        borderRadius: 12,
        backgroundColor: CARD_BG,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.15)',
        borderStyle: 'dashed',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 8,
    },
    addPhotoText: { color: PINK_ACCENT, fontSize: 12, fontWeight: '600', marginTop: 4 },
});

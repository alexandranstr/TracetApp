import React, { useEffect, useState } from 'react';
import {
    Modal,
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    SafeAreaView,
    Switch,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { getAuth } from '@react-native-firebase/auth';
import { CreatePinRequest, Pin } from '../types';
import { usePinActions } from '../usePinActions';
import { usePinOptions } from '../usePinOptions';
import { imagePickerOptions, processAndUploadImage } from '../../../shared/imageUpload';
import CategoryPicker from './createPin/CategoryPicker';
import PhotoStrip from './createPin/PhotoStrip';
import TagPicker from './createPin/TagPicker';
import VisitDatePicker from './createPin/VisitDatePicker';

const PINK_ACCENT = '#FF2D55';
const PURPLE_ACCENT = '#AF52DE';
const DARK_BG = '#121212';
const CARD_BG = '#1C1C1E';
const TEXT_MUTED = '#8E8E93';

export interface LocationData {
    id?: number;
    latitude: number;
    longitude: number;
    cityName?: string;
    countryName?: string;
    address?: string;
    placeName?: string;
    entityType?: number;
    googlePlaceId?: string;
}

interface CreatePinOverlayProps {
    visible: boolean;
    onClose: () => void;
    currentUserId: string;
    selectedLocation?: LocationData | null;
    onPinCreated?: (newPin: Pin) => void;
}

export default function CreatePinOverlay({
                                             visible,
                                             onClose,
                                             currentUserId,
                                             selectedLocation,
                                             onPinCreated,
                                         }: CreatePinOverlayProps) {
    const [title, setTitle] = useState('');
    const [journalEntry, setJournalEntry] = useState('');
    const [rating, setRating] = useState<number>(5);
    const [isPrivate, setIsPrivate] = useState<boolean>(false);
    const [visitedAt, setVisitedAt] = useState<Date>(new Date());
    const [showDatePicker, setShowDatePicker] = useState<boolean>(false);
    const [photoUrls, setPhotoUrls] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [uploadingPhotos, setUploadingPhotos] = useState(false);

    const { create } = usePinActions();
    const { tags: availableTags, categories } = usePinOptions(visible);
    const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

    const [selectedCategory, setSelectedCategory] = useState<string>('General');

    const resetForm = () => {
        setTitle('');
        setJournalEntry('');
        setRating(5);
        setIsPrivate(false);
        setVisitedAt(new Date());
        setPhotoUrls([]);
        setSelectedTagIds([]);
        setSelectedCategory('General');
        setShowDatePicker(false);
        setIsSubmitting(false);
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    useEffect(() => {
        if (!visible) resetForm();
    }, [visible]);

    const toggleTag = (id: number) => {
        if (selectedTagIds.includes(id)) {
            setSelectedTagIds(selectedTagIds.filter((tId) => tId !== id));
        } else {
            setSelectedTagIds([...selectedTagIds, id]);
        }
    };

    const handlePickPhotos = async () => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permission Required', 'Media library access is needed to select photos.');
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync(
                imagePickerOptions({ allowsMultipleSelection: true, selectionLimit: 10 })
            );

            if (!result.canceled && result.assets?.length > 0) {
                if (photoUrls.length + result.assets.length > 10) {
                    Alert.alert('Limit Reached', 'You can add up to 10 photos per pin.');
                    return;
                }

                setUploadingPhotos(true);
                const user = getAuth().currentUser;
                const processedUris: string[] = [];

                for (let i = 0; i < result.assets.length; i++) {
                    const asset = result.assets[i];
                    try {
                        const downloadUrl = await processAndUploadImage(
                            asset.uri,
                            user?.uid || currentUserId,
                            'pins'
                        );
                        processedUris.push(downloadUrl);
                    } catch (err) {
                        console.warn('[CreatePinOverlay] Upload failed:', err);
                        const errorMsg = err instanceof Error ? err.message : 'Unknown error';
                        if (errorMsg.includes('too large')) {
                            Alert.alert('Image Too Large', 'This image exceeds the 10MB limit.');
                        } else {
                            Alert.alert('Upload Failed', `Could not upload photo ${i + 1}. Please try again.`);
                        }
                    }
                }

                setPhotoUrls((prev) => [...prev, ...processedUris]);
                setUploadingPhotos(false);
            }
        } catch (error) {
            console.warn('[CreatePinOverlay] Could not pick image:', error);
            setUploadingPhotos(false);
            Alert.alert('Error', 'Could not load selected photo. Please try again.');
        }
    };

    const handleRemovePhoto = (index: number) => {
        setPhotoUrls((prev) => prev.filter((_, i) => i !== index));
    };

    const handlePost = async () => {
        if (!title.trim()) {
            Alert.alert('Title Required', 'Please enter a title for your memory.');
            return;
        }

        setIsSubmitting(true);

        const pinPayload: CreatePinRequest = {
            title,
            journalEntry,
            category: selectedCategory,
            rating,
            isPrivate,
            visitedAt: visitedAt.toISOString(),
            location: selectedLocation ? {
                latitude: selectedLocation.latitude,
                longitude: selectedLocation.longitude,
                cityName: selectedLocation.cityName || '',
                countryName: selectedLocation.countryName || '',
                address: selectedLocation.address || '',
                placeName: selectedLocation.placeName || '',
                entityType: selectedLocation.entityType ?? 0,
                googlePlaceId: selectedLocation.googlePlaceId || '',
                category: selectedCategory,
            } : null,
            photoUrlsJson: JSON.stringify(photoUrls),
            tagsVectorJson: JSON.stringify(selectedTagIds),
        };

        try {
            onPinCreated?.(await create(pinPayload));
            handleClose();
        } catch (e) {
            Alert.alert('Error', (e as Error).message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const displayLocationName =
        selectedLocation?.placeName ||
        selectedLocation?.cityName ||
        (selectedLocation?.latitude ? `${selectedLocation.latitude.toFixed(4)}, ${selectedLocation.longitude.toFixed(4)}` : null);

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
            <SafeAreaView style={styles.container}>

                <View style={styles.header}>
                    <TouchableOpacity onPress={handleClose} style={styles.closeButton} disabled={isSubmitting}>
                        <Ionicons name="close" size={24} color="#FFFFFF" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Add Pin</Text>
                    <TouchableOpacity style={styles.postButton} onPress={handlePost} disabled={isSubmitting}>
                        {isSubmitting ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                            <Text style={styles.postButtonText}>Post</Text>
                        )}
                    </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

                    {displayLocationName && (
                        <View style={styles.locationContainer}>
                            <Ionicons name="location" size={20} color={PINK_ACCENT} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.locationName}>{displayLocationName}</Text>
                                {selectedLocation?.address && (
                                    <Text style={styles.locationAddress}>{selectedLocation.address}</Text>
                                )}
                            </View>
                        </View>
                    )}

                    <Text style={styles.sectionTitle}>Title</Text>
                    <TextInput
                        style={styles.textInput}
                        placeholder="Name your memory..."
                        placeholderTextColor={TEXT_MUTED}
                        value={title}
                        onChangeText={setTitle}
                    />

                    <Text style={styles.sectionTitle}>Category</Text>
                    <CategoryPicker categories={categories} selected={selectedCategory} onSelect={setSelectedCategory} />

                    <Text style={styles.sectionTitle}>Photos</Text>
                    <PhotoStrip
                        photoUrls={photoUrls}
                        uploading={uploadingPhotos}
                        onAdd={handlePickPhotos}
                        onRemove={handleRemovePhoto}
                    />

                    <Text style={styles.sectionTitle}>Rating</Text>
                    <View style={styles.ratingRow}>
                        {[1, 2, 3, 4, 5].map((star) => (
                            <TouchableOpacity key={star} onPress={() => setRating(star)}>
                                <Ionicons
                                    name={star <= rating ? 'star' : 'star-outline'}
                                    size={30}
                                    color="#FFD700"
                                    style={{ marginRight: 8 }}
                                />
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Text style={styles.sectionTitle}>Visited Date</Text>
                    <VisitDatePicker
                        value={visitedAt}
                        onChange={setVisitedAt}
                        open={showDatePicker}
                        onOpenChange={setShowDatePicker}
                    />

                    {availableTags.length > 0 && (
                        <>
                            <Text style={styles.sectionTitle}>Tags</Text>
                            <TagPicker tags={availableTags} selectedIds={selectedTagIds} onToggle={toggleTag} />
                        </>
                    )}

                    <Text style={styles.sectionTitle}>Memories & Notes</Text>
                    <TextInput
                        style={styles.journalInput}
                        multiline
                        numberOfLines={5}
                        placeholder="Write down your experience, thoughts, tips, or memories..."
                        placeholderTextColor={TEXT_MUTED}
                        value={journalEntry}
                        onChangeText={setJournalEntry}
                    />

                    <View style={styles.privacyRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.privacyTitle}>Private Pin</Text>
                            <Text style={styles.privacySubtitle}>Only visible to you on your personal map</Text>
                        </View>
                        <Switch
                            value={isPrivate}
                            onValueChange={setIsPrivate}
                            trackColor={{ false: '#3A3A3C', true: PINK_ACCENT }}
                            thumbColor="#FFFFFF"
                        />
                    </View>
                </ScrollView>
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: DARK_BG },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    closeButton: { padding: 4 },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
    postButton: { backgroundColor: PINK_ACCENT, paddingHorizontal: 18, paddingVertical: 8, borderRadius: 20 },
    postButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
    content: { padding: 20, paddingBottom: 40 },
    locationContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: CARD_BG,
        padding: 12,
        borderRadius: 12,
        gap: 10,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    locationName: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
    locationAddress: { fontSize: 12, color: TEXT_MUTED, marginTop: 2 },
    sectionTitle: { fontSize: 14, fontWeight: '600', color: TEXT_MUTED, marginTop: 18, marginBottom: 8 },
    textInput: {
        backgroundColor: CARD_BG,
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        color: '#FFFFFF',
        fontSize: 15,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    ratingRow: { flexDirection: 'row', alignItems: 'center' },
    journalInput: {
        backgroundColor: CARD_BG,
        borderRadius: 12,
        padding: 14,
        height: 120,
        textAlignVertical: 'top',
        color: '#FFFFFF',
        fontSize: 15,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    privacyRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 24,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.1)',
    },
    privacyTitle: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
    privacySubtitle: { fontSize: 12, color: TEXT_MUTED, marginTop: 2 },
});

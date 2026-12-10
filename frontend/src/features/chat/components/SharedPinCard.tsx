import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Photo from '../../../shared/components/Photo';
import { resolvedPhotoUris } from '../../pins/photos';
import type { Pin } from '../../pins/types';

interface SharedPinCardProps {
    pin?: Pin | null;
    onPress: (pin: Pin) => void;
}

export default function SharedPinCard({ pin, onPress }: SharedPinCardProps) {
    if (!pin) {
        return (
            <View style={[styles.card, styles.unavailable]}>
                <Ionicons name="location-outline" size={18} color="#8E8E93" />
                <Text style={styles.unavailableText}>This pin is no longer available</Text>
            </View>
        );
    }

    const photo = resolvedPhotoUris(pin)[0];
    const place = pin.location?.placeName || pin.location?.cityName || pin.location?.address;

    return (
        <TouchableOpacity style={styles.card} activeOpacity={0.85} onPress={() => onPress(pin)}>
            {photo ? (
                <Photo uri={photo} style={styles.photo} contentFit="cover" />
            ) : (
                <View style={[styles.photo, styles.noPhoto]}>
                    <Ionicons name="location" size={28} color="#FF2D55" />
                </View>
            )}
            <View style={styles.info}>
                <Text style={styles.title} numberOfLines={1}>{pin.title || 'Untitled Memory'}</Text>
                {place ? <Text style={styles.place} numberOfLines={1}>{place}</Text> : null}
                <Text style={styles.owner} numberOfLines={1}>by {pin.userName || 'Traveler'}</Text>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: { width: 220, borderRadius: 14, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.35)', marginBottom: 6 },
    photo: { width: 220, height: 120 },
    noPhoto: { backgroundColor: '#1C1C1E', justifyContent: 'center', alignItems: 'center' },
    info: { paddingHorizontal: 10, paddingVertical: 8 },
    title: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
    place: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
    owner: { color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 2 },
    unavailable: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 12 },
    unavailableText: { color: '#8E8E93', fontSize: 13, fontStyle: 'italic' },
});

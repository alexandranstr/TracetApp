import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AnimatedCard from './AnimatedCard';

interface EmptyStateProps {
    icon: React.ComponentProps<typeof Ionicons>['name'];
    title: string;
    text: string;
}

export default function EmptyState({ icon, title, text }: EmptyStateProps) {
    return (
        <AnimatedCard index={0} delay={0}>
            <View style={styles.emptyStateContainer}>
                <View style={styles.emptyIconContainer}>
                    <Ionicons name={icon} size={40} color="#3F3F46" />
                </View>
                <Text style={styles.emptyTitle}>{title}</Text>
                <Text style={styles.emptyText}>{text}</Text>
            </View>
        </AnimatedCard>
    );
}

const styles = StyleSheet.create({
    emptyStateContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 80,
    },
    emptyIconContainer: {
        width: 90,
        height: 90,
        borderRadius: 45,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.06)',
    },
    emptyTitle: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 6,
    },
    emptyText: {
        color: '#71717A',
        fontSize: 13,
        textAlign: 'center',
    },
});

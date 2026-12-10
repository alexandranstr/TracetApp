import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const PINK_ACCENT = '#FF2D55';

export type FriendsTab = 'friends' | 'requests' | 'sent' | 'blocked';

interface TabSpec {
    tab: FriendsTab;
    label: string;
    icon: React.ComponentProps<typeof Ionicons>['name'];
    // Requests only show a highlighted count when there are some.
    alert?: boolean;
}

const ROWS: TabSpec[][] = [
    [
        { tab: 'friends', label: 'Friends', icon: 'people' },
        { tab: 'requests', label: 'Requests', icon: 'mail', alert: true },
    ],
    [
        { tab: 'sent', label: 'Sent', icon: 'paper-plane' },
        { tab: 'blocked', label: 'Blocked', icon: 'ban' },
    ],
];

interface FriendsTabsProps {
    active: FriendsTab;
    counts: Record<FriendsTab, number>;
    onChange: (tab: FriendsTab) => void;
}

export default function FriendsTabs({ active, counts, onChange }: FriendsTabsProps) {
    return (
        <View style={styles.tabsWrapper}>
            {ROWS.map((row, rowIndex) => (
                <View key={rowIndex} style={styles.tabRow}>
                    {row.map(({ tab, label, icon, alert }) => {
                        const isActive = active === tab;
                        return (
                            <TouchableOpacity
                                key={tab}
                                style={[styles.tabItem, isActive && styles.tabItemActive]}
                                onPress={() => onChange(tab)}
                                activeOpacity={0.7}
                            >
                                <Ionicons
                                    name={icon}
                                    size={18}
                                    color={isActive ? PINK_ACCENT : '#71717A'}
                                    style={{ marginRight: 6 }}
                                />
                                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>{label}</Text>
                                {alert ? (
                                    counts[tab] > 0 && (
                                        <View style={styles.badgeCount}>
                                            <Text style={styles.badgeText}>{counts[tab]}</Text>
                                        </View>
                                    )
                                ) : (
                                    <View style={[styles.tabBadge, isActive && styles.tabBadgeActive]}>
                                        <Text style={[styles.tabBadgeText, isActive && styles.tabBadgeTextActive]}>
                                            {counts[tab]}
                                        </Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        );
                    })}
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    tabsWrapper: {
        marginHorizontal: 20,
        marginBottom: 24,
        gap: 8,
    },
    tabRow: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        borderRadius: 16,
        padding: 6,
        gap: 6,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.06)',
    },
    tabItem: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 10,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        flexDirection: 'row',
    },
    tabItemActive: {
        backgroundColor: 'rgba(255, 45, 85, 0.15)',
        borderColor: 'rgba(255, 45, 85, 0.3)',
        borderWidth: 1,
    },
    tabText: {
        color: '#71717A',
        fontSize: 14,
        fontWeight: '600',
    },
    tabTextActive: {
        color: '#FFFFFF',
        fontWeight: '700',
    },
    tabBadge: {
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        borderRadius: 10,
        paddingHorizontal: 7,
        paddingVertical: 2,
        marginLeft: 6,
    },
    tabBadgeActive: {
        backgroundColor: 'rgba(255, 45, 85, 0.3)',
    },
    tabBadgeText: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '700',
    },
    tabBadgeTextActive: {
        color: '#FFFFFF',
    },
    badgeCount: {
        backgroundColor: PINK_ACCENT,
        borderRadius: 10,
        paddingHorizontal: 7,
        paddingVertical: 2,
        marginLeft: 6,
    },
    badgeText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontWeight: '800',
    },
});

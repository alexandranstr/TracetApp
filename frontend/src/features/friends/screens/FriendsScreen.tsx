import React, { useState } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TextInput,
    FlatList,
    TouchableOpacity,
    SafeAreaView,
    ActivityIndicator,
    ScrollView,
    StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFriends, useUserSearch } from '../useFriends';
import type { ScreenProps } from '../../../navigation/types';
import AnimatedCard from '../components/AnimatedCard';
import EmptyState from '../components/EmptyState';
import FriendsTabs, { FriendsTab } from '../components/FriendsTabs';
import FullPhotoModal from '../components/FullPhotoModal';
import UserCard from '../components/UserCard';

const PINK_ACCENT = '#FF2D55';

export default function FriendsScreen({ navigation, route }: ScreenProps<'Friends'>) {
    const currentUserId = route?.params?.currentUserId;

    const { query: searchQuery, results: searchResults, isSearching, search: handleSearch, markRequested } = useUserSearch();
    const {
        friends,
        incomingRequests,
        outgoingRequests,
        blockedUsers,
        sendRequest,
        respond: respondToRequest,
        block: handleBlock,
        unblock: handleUnblock,
    } = useFriends();

    const [isSearchFocused, setIsSearchFocused] = useState(false);
    const [activeTab, setActiveTab] = useState<FriendsTab>('friends');
    const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);

    const sendFriendRequest = async (receiverId: string) => {
        await sendRequest(receiverId);
        markRequested(receiverId);
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" />

            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={styles.backBtnIcon}
                    activeOpacity={0.7}
                >
                    <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle}>Find Friends</Text>
                    <Text style={styles.headerSubtitle}>
                        {friends.length} friends • {incomingRequests.length} requests
                    </Text>
                </View>
            </View>

            <View style={[styles.searchBarContainer, isSearchFocused && styles.searchBarFocused]}>
                <Ionicons
                    name="search"
                    size={18}
                    color={isSearchFocused ? PINK_ACCENT : '#8E8E93'}
                    style={{ marginRight: 10 }}
                />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search name or @username..."
                    placeholderTextColor="#71717A"
                    value={searchQuery}
                    onChangeText={handleSearch}
                    onFocus={() => setIsSearchFocused(true)}
                    onBlur={() => setIsSearchFocused(false)}
                    autoCapitalize="none"
                    autoCorrect={false}
                />
                {isSearching ? (
                    <ActivityIndicator size="small" color={PINK_ACCENT} />
                ) : searchQuery.length > 0 ? (
                    <TouchableOpacity onPress={() => handleSearch('')}>
                        <Ionicons name="close-circle" size={18} color="#71717A" />
                    </TouchableOpacity>
                ) : null}
            </View>

            {searchQuery.trim().length === 0 && (
                <FriendsTabs
                    active={activeTab}
                    onChange={setActiveTab}
                    counts={{
                        friends: friends.length,
                        requests: incomingRequests.length,
                        sent: outgoingRequests.length,
                        blocked: blockedUsers.length,
                    }}
                />
            )}

            {searchQuery.trim().length >= 1 ? (
                <FlatList
                    data={searchResults}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.listContainer}
                    ListHeaderComponent={
                        <AnimatedCard index={0} delay={0}>
                            <View style={styles.sectionHeader}>
                                <Ionicons name="search" size={12} color={PINK_ACCENT} style={{ marginRight: 6 }} />
                                <Text style={styles.sectionTitle}>SEARCH RESULTS</Text>
                            </View>
                        </AnimatedCard>
                    }
                    ListEmptyComponent={
                        !isSearching ? (
                            <EmptyState icon="search-outline" title="No users found" text={`Try searching for "${searchQuery}"`} />
                        ) : null
                    }
                    renderItem={({ item, index }) => (
                        <UserCard index={index} photoUrl={item.photoUrl} displayName={item.displayName} username={item.username} onPhotoPress={setSelectedImageUri}>
                            {item.status === 'pending_sent' ? (
                                <View style={styles.pendingBadge}>
                                    <Ionicons name="time-outline" size={12} color="#A1A1AA" style={{ marginRight: 4 }} />
                                    <Text style={styles.pendingText}>Requested</Text>
                                </View>
                            ) : item.status === 'friends' ? (
                                <View style={styles.friendsBadge}>
                                    <Ionicons name="checkmark-circle" size={14} color="#34C759" />
                                    <Text style={styles.friendsText}>Friends</Text>
                                </View>
                            ) : (
                                <TouchableOpacity
                                    style={styles.addBtn}
                                    onPress={() => sendFriendRequest(item.id)}
                                    activeOpacity={0.8}
                                >
                                    <Ionicons name="person-add" size={14} color="#FFFFFF" />
                                    <Text style={styles.addBtnText}>Add</Text>
                                </TouchableOpacity>
                            )}
                        </UserCard>
                    )}
                />
            ) : (
                <ScrollView contentContainerStyle={styles.listContainer}>
                    {activeTab === 'friends' && (
                        <View>
                            {friends.length > 0 ? (
                                friends.map((friend, idx) => (
                                    <UserCard key={friend.id || idx.toString()} index={idx} photoUrl={friend.photoUrl} displayName={friend.displayName} username={friend.username} onPhotoPress={setSelectedImageUri}>
                                        <View style={styles.friendActions}>
                                            <TouchableOpacity
                                                style={styles.iconChatBtn}
                                                activeOpacity={0.7}
                                                onPress={() => {
                                                    navigation.navigate('ChatScreen', {
                                                        partnerId: friend.id,
                                                        partnerName: friend.displayName || friend.username,
                                                        partnerPhoto: friend.photoUrl,
                                                        currentUserId
                                                    });
                                                }}
                                            >
                                                <Ionicons name="chatbubble-ellipses" size={18} color={PINK_ACCENT} />
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                style={[styles.iconChatBtn, { marginLeft: 12 }]}
                                                activeOpacity={0.7}
                                                onPress={() => handleBlock(friend.id)}
                                            >
                                                <Ionicons name="ban-outline" size={18} color="#EF4444" />
                                            </TouchableOpacity>
                                        </View>
                                    </UserCard>
                                ))
                            ) : (
                                <EmptyState icon="people-outline" title="No friends yet" text="Search for people to connect with" />
                            )}
                        </View>
                    )}

                    {activeTab === 'requests' && (
                        <View>
                            {incomingRequests.length > 0 ? (
                                incomingRequests.map((req, idx) => (
                                    <UserCard key={req.id || idx.toString()} index={idx} photoUrl={req.photoUrl} displayName={req.displayName} username={req.username} onPhotoPress={setSelectedImageUri}>
                                        <View style={styles.actionRow}>
                                            <TouchableOpacity
                                                style={[styles.actionBtn, styles.acceptBtn]}
                                                onPress={() => respondToRequest(req.senderId, 'accept')}
                                                activeOpacity={0.7}
                                            >
                                                <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                style={[styles.actionBtn, styles.declineBtn]}
                                                onPress={() => respondToRequest(req.senderId, 'decline')}
                                                activeOpacity={0.7}
                                            >
                                                <Ionicons name="close" size={18} color="#A1A1AA" />
                                            </TouchableOpacity>
                                        </View>
                                    </UserCard>
                                ))
                            ) : (
                                <EmptyState icon="mail-open-outline" title="No pending requests" text="When someone adds you, it will show up here" />
                            )}
                        </View>
                    )}

                    {activeTab === 'sent' && (
                        <View>
                            {outgoingRequests.length > 0 ? (
                                outgoingRequests.map((req, idx) => (
                                    <UserCard key={req.id || idx.toString()} index={idx} photoUrl={req.photoUrl} displayName={req.displayName} username={req.username} onPhotoPress={setSelectedImageUri}>
                                        <View style={styles.pendingBadge}>
                                            <Ionicons name="time-outline" size={12} color="#A1A1AA" style={{ marginRight: 4 }} />
                                            <Text style={styles.pendingText}>Waiting</Text>
                                        </View>
                                    </UserCard>
                                ))
                            ) : (
                                <EmptyState icon="paper-plane-outline" title="No sent requests" text="Requests you send will show up here" />
                            )}
                        </View>
                    )}

                    {activeTab === 'blocked' && (
                        <View>
                            {blockedUsers.length > 0 ? (
                                blockedUsers.map((user, idx) => (
                                    <UserCard key={user.blockedUserId || idx.toString()} index={idx} photoUrl={user.photoUrl} displayName={user.displayName} username={user.username} onPhotoPress={setSelectedImageUri}>
                                        <TouchableOpacity
                                            style={styles.unblockBtn}
                                            onPress={() => handleUnblock(user.blockedUserId)}
                                            activeOpacity={0.7}
                                        >
                                            <Ionicons name="checkmark-circle" size={14} color="#34C759" />
                                            <Text style={styles.unblockBtnText}>Unblock</Text>
                                        </TouchableOpacity>
                                    </UserCard>
                                ))
                            ) : (
                                <EmptyState icon="ban-outline" title="No blocked users" text="Users you block will show up here" />
                            )}
                        </View>
                    )}
                </ScrollView>
            )}

            <FullPhotoModal uri={selectedImageUri} onClose={() => setSelectedImageUri(null)} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000000',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingTop: 16,
        paddingBottom: 20,
    },
    backBtnIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },
    headerTitle: {
        color: '#FFFFFF',
        fontSize: 26,
        fontWeight: '800',
        letterSpacing: 0.3,
    },
    headerSubtitle: {
        color: '#A1A1AA',
        fontSize: 12,
        marginTop: 2,
        fontWeight: '500',
    },
    searchBarContainer: {
        height: 56,
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        borderRadius: 28,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginHorizontal: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        marginBottom: 20,
    },
    searchBarFocused: {
        borderColor: PINK_ACCENT,
        backgroundColor: 'rgba(255, 45, 85, 0.05)',
    },
    searchInput: {
        flex: 1,
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '500',
    },
    listContainer: {
        paddingHorizontal: 20,
        paddingBottom: 60,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    sectionTitle: {
        color: '#71717A',
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 1.2,
    },
    addBtn: {
        backgroundColor: PINK_ACCENT,
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 18,
        borderRadius: 22,
        gap: 6,
    },
    addBtnText: {
        color: '#FFFFFF',
        fontSize: 13,
        fontWeight: '700',
    },
    pendingBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.09)',
    },
    pendingText: {
        color: '#A1A1AA',
        fontSize: 12,
        fontWeight: '600',
    },
    friendsBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(52, 199, 89, 0.12)',
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 18,
    },
    friendsText: {
        color: '#34C759',
        fontSize: 12,
        fontWeight: '600',
    },
    friendActions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconChatBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    actionRow: {
        flexDirection: 'row',
        gap: 12,
    },
    actionBtn: {
        width: 42,
        height: 42,
        borderRadius: 21,
        justifyContent: 'center',
        alignItems: 'center',
    },
    acceptBtn: {
        backgroundColor: PINK_ACCENT,
    },
    declineBtn: {
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
    },
    unblockBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(52, 199, 89, 0.12)',
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 22,
        gap: 6,
        borderWidth: 1,
        borderColor: 'rgba(52, 199, 89, 0.3)',
    },
    unblockBtnText: {
        color: '#34C759',
        fontSize: 13,
        fontWeight: '700',
    },
});

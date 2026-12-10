import type { PinLikes } from './types';

export function toggledLike(likes: PinLikes): PinLikes {
    return likes.likedByMe
        ? { likeCount: Math.max(0, likes.likeCount - 1), likedByMe: false }
        : { likeCount: likes.likeCount + 1, likedByMe: true };
}

export function commentAge(createdAt: string, now: Date = new Date()): string {
    const minutes = Math.floor((now.getTime() - new Date(createdAt).getTime()) / 60000);
    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d`;
    return `${Math.floor(days / 7)}w`;
}

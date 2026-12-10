import { commentAge, toggledLike } from './reactions';

describe('toggledLike', () => {
    it('adds the like when it was not liked', () => {
        expect(toggledLike({ likeCount: 2, likedByMe: false })).toEqual({ likeCount: 3, likedByMe: true });
    });

    it('removes the like and never goes below zero', () => {
        expect(toggledLike({ likeCount: 3, likedByMe: true })).toEqual({ likeCount: 2, likedByMe: false });
        expect(toggledLike({ likeCount: 0, likedByMe: true })).toEqual({ likeCount: 0, likedByMe: false });
    });
});

describe('commentAge', () => {
    const now = new Date('2026-12-10T12:00:00Z');

    it('shows short ages for recent comments', () => {
        expect(commentAge('2026-12-10T11:59:40Z', now)).toBe('now');
        expect(commentAge('2026-12-10T11:55:00Z', now)).toBe('5m');
        expect(commentAge('2026-12-10T09:00:00Z', now)).toBe('3h');
        expect(commentAge('2026-12-08T12:00:00Z', now)).toBe('2d');
    });

    it('shows weeks for older comments', () => {
        expect(commentAge('2026-11-19T12:00:00Z', now)).toBe('3w');
    });
});

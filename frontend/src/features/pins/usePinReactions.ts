import { useCallback, useEffect, useState } from 'react';
import { pinsApi } from './api';
import { toggledLike } from './reactions';
import type { PinComment, PinLiker, PinLikes } from './types';

export function usePinReactions(pinId: number | null) {
    const [likes, setLikes] = useState<PinLikes>({ likeCount: 0, likedByMe: false });
    const [comments, setComments] = useState<PinComment[]>([]);
    const [likers, setLikers] = useState<PinLiker[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setLikes({ likeCount: 0, likedByMe: false });
        setComments([]);
        setLikers([]);
        if (pinId === null) return;
        let active = true;
        setLoading(true);
        pinsApi
            .reactions(pinId)
            .then((reactions) => {
                if (!active) return;
                setLikes({ likeCount: reactions.likeCount, likedByMe: reactions.likedByMe });
                setComments(reactions.comments);
                setLikers(reactions.likers);
            })
            .catch(() => undefined)
            .finally(() => active && setLoading(false));
        return () => {
            active = false;
        };
    }, [pinId]);

    const toggleLike = useCallback(async () => {
        if (pinId === null) return;
        const before = likes;
        setLikes(toggledLike(before));
        try {
            setLikes(await (before.likedByMe ? pinsApi.unlike(pinId) : pinsApi.like(pinId)));
            pinsApi.reactions(pinId).then((reactions) => setLikers(reactions.likers)).catch(() => undefined);
        } catch {
            setLikes(before);
        }
    }, [pinId, likes]);

    const addComment = useCallback(
        async (text: string) => {
            if (pinId === null) return;
            const comment = await pinsApi.comment(pinId, text);
            setComments((current) => [...current, comment]);
        },
        [pinId]
    );

    const deleteComment = useCallback(
        async (commentId: number) => {
            if (pinId === null) return;
            await pinsApi.deleteComment(pinId, commentId);
            setComments((current) => current.filter((c) => c.id !== commentId));
        },
        [pinId]
    );

    return { likes, likers, comments, loading, toggleLike, addComment, deleteComment };
}

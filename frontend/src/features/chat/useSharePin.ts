import { useCallback, useEffect, useState } from 'react';
import { chatApi } from './api';
import { shareTargets } from './shareTargets';
import type { ConversationSummary } from './types';

export function useSharePin(visible: boolean, pinOwnerId?: string) {
    const [targets, setTargets] = useState<ConversationSummary[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!visible) return;
        let active = true;
        setLoading(true);
        chatApi
            .conversations()
            .then(({ conversations }) => active && setTargets(shareTargets(conversations, pinOwnerId)))
            .catch(() => active && setTargets([]))
            .finally(() => active && setLoading(false));
        return () => {
            active = false;
        };
    }, [visible, pinOwnerId]);

    const share = useCallback(
        (conversationId: number, pinId: number) => chatApi.sendPin(conversationId, pinId),
        []
    );

    return { targets, loading, share };
}

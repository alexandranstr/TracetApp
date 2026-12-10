import type { ConversationSummary } from './types';

export function shareTargets(conversations: ConversationSummary[], pinOwnerId?: string): ConversationSummary[] {
    return conversations.filter(
        (c) => !c.youBlockedPartner && !c.partnerBlockedYou && c.partnerId !== pinOwnerId
    );
}

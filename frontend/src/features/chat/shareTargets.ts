import type { ConversationSummary } from './types';

export function shareTargets(conversations: ConversationSummary[]): ConversationSummary[] {
    return conversations.filter((c) => !c.youBlockedPartner && !c.partnerBlockedYou);
}

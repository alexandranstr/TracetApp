import { shareTargets } from './shareTargets';
import type { ConversationSummary } from './types';

const conversation = (id: number, changes: Partial<ConversationSummary> = {}): ConversationSummary => ({
    conversationId: id,
    partnerId: `user-${id}`,
    username: `user${id}`,
    displayName: `User ${id}`,
    lastMessage: '',
    lastMessageSenderId: '',
    lastMessageAt: '2026-12-10T10:00:00Z',
    lastMessageRead: true,
    unreadCount: 0,
    backgroundTheme: 'default',
    messageColor: '#FF2D55',
    youBlockedPartner: false,
    partnerBlockedYou: false,
    ...changes,
});

describe('shareTargets', () => {
    it('leaves out chats where either person blocked the other', () => {
        const targets = shareTargets([
            conversation(1),
            conversation(2, { youBlockedPartner: true }),
            conversation(3, { partnerBlockedYou: true }),
        ]);

        expect(targets.map((c) => c.conversationId)).toEqual([1]);
    });

    it('keeps the chat with the pin owner, so a friend can send their own pin back to them', () => {
        const targets = shareTargets([conversation(1), conversation(2)]);

        expect(targets.map((c) => c.conversationId)).toEqual([1, 2]);
    });
});

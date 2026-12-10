import { dateLabel, messageTime } from './format';

describe('dateLabel', () => {
    const now = new Date(2026, 11, 10, 15, 0);

    it('says Today and Yesterday for recent messages', () => {
        expect(dateLabel(new Date(2026, 11, 10, 9, 30).toISOString(), now)).toBe('Today');
        expect(dateLabel(new Date(2026, 11, 9, 23, 59).toISOString(), now)).toBe('Yesterday');
    });

    it('shows the date for older messages', () => {
        expect(dateLabel(new Date(2026, 10, 2, 12, 0).toISOString(), now)).toMatch(/2026/);
    });

    it('is empty without a date', () => {
        expect(dateLabel('', now)).toBe('');
        expect(messageTime('')).toBe('');
    });
});

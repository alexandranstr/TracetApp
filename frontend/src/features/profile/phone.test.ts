import { formatPhoneNumber } from './phone';

describe('formatPhoneNumber', () => {
    it('adds the calling code and drops the leading zero', () => {
        expect(formatPhoneNumber('0745 764 399', '40')).toBe('+40745764399');
    });

    it('keeps a number that already has a country code', () => {
        expect(formatPhoneNumber('+44 20 7946 0958', '40')).toBe('+442079460958');
    });

    it('rejects empty input and letters', () => {
        expect(formatPhoneNumber('   ', '40')).toBeNull();
        expect(formatPhoneNumber('call me', '40')).toBeNull();
    });
});

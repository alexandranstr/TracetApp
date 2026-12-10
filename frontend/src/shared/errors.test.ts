import { errorCode, errorMessage } from './errors';

describe('errorMessage', () => {
    it('uses the message of an Error', () => {
        expect(errorMessage(new Error('Wrong password'), 'Sign-in failed')).toBe('Wrong password');
    });

    it('uses a thrown string', () => {
        expect(errorMessage('Offline', 'Sign-in failed')).toBe('Offline');
    });

    it('falls back when there is no usable message', () => {
        expect(errorMessage(new Error(''), 'Sign-in failed')).toBe('Sign-in failed');
        expect(errorMessage({ code: 42 }, 'Sign-in failed')).toBe('Sign-in failed');
        expect(errorMessage(undefined, 'Sign-in failed')).toBe('Sign-in failed');
    });
});

describe('errorCode', () => {
    it('reads a Firebase error code', () => {
        expect(errorCode({ code: 'auth/email-already-in-use' })).toBe('auth/email-already-in-use');
    });

    it('is undefined for anything else', () => {
        expect(errorCode(new Error('x'))).toBeUndefined();
        expect(errorCode({ code: 42 })).toBeUndefined();
        expect(errorCode(null)).toBeUndefined();
    });
});

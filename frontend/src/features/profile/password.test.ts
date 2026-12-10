import { passwordProblem } from './password';

describe('passwordProblem', () => {
    it('accepts a password with 6 characters, a capital and a number', () => {
        expect(passwordProblem('Tracet1')).toBeNull();
    });

    it('explains what is missing', () => {
        expect(passwordProblem('Ab1')).toMatch(/at least 6/);
        expect(passwordProblem('tracet1')).toMatch(/uppercase/);
        expect(passwordProblem('Tracet')).toMatch(/number/);
    });
});

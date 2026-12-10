export function passwordProblem(password: string): string | null {
    if (password.length < 6) return 'Password must be at least 6 characters long.';
    if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter (A-Z).';
    if (!/[0-9]/.test(password)) return 'Password must contain at least one number (0-9).';
    return null;
}

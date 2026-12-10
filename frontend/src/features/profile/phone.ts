export function formatPhoneNumber(raw: string, callingCode: string): string | null {
    let digits = raw.trim().replace(/[\s()-]+/g, '');
    if (!digits) return null;
    if (digits.startsWith('+')) return /^\+\d{6,15}$/.test(digits) ? digits : null;
    if (digits.startsWith('0')) digits = digits.substring(1);
    const full = `+${callingCode}${digits}`;
    return /^\+\d{6,15}$/.test(full) ? full : null;
}

export function splitPhoneNumber(stored: string): string {
    return stored.startsWith('+') ? stored.replace(/^\+\d{1,4}/, '') : stored;
}

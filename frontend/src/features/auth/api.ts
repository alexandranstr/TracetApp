import { api } from '../../api/client';
import { UserProfile } from '../profile/types';

export const authApi = {
    sync: () => api.post<UserProfile>('/api/auth/sync'),
    signInWithUsername: (username: string, password: string) =>
        api.post<{ customToken: string }>('/api/auth/username-sign-in', { username, password }, { authenticated: false }),
};

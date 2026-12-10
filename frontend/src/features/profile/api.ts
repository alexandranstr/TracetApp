import { api } from '../../api/client';
import { UpdateProfileRequest, UserProfile } from './types';

export const profileApi = {
    get: () => api.get<UserProfile>('/api/auth/profile'),
    update: (changes: UpdateProfileRequest) => api.put<UserProfile>('/api/auth/profile', changes),
    deleteAccount: () => api.delete<void>('/api/auth/account'),
};

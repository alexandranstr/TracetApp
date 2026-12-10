import AsyncStorage from '@react-native-async-storage/async-storage';
import { profileApi } from '../profile/api';
import { hasCompletedOnboarding } from './session';

jest.mock('@react-native-async-storage/async-storage', () =>
    require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('../profile/api', () => ({ profileApi: { get: jest.fn() } }));

const getProfile = profileApi.get as jest.Mock;

describe('hasCompletedOnboarding', () => {
    beforeEach(async () => {
        await AsyncStorage.clear();
        getProfile.mockReset();
    });

    it('asks the server even when a profile is cached', async () => {
        await AsyncStorage.setItem('userProfile', JSON.stringify({ username: 'old' }));
        getProfile.mockResolvedValue({ username: '' });

        expect(await hasCompletedOnboarding()).toBe(false);
        expect(await AsyncStorage.getItem('userProfile')).toBeNull();
    });

    it('is true when the server has a username', async () => {
        getProfile.mockResolvedValue({ username: 'elena' });

        expect(await hasCompletedOnboarding()).toBe(true);
    });

    it('falls back to the cache only when the server cannot be reached', async () => {
        await AsyncStorage.setItem('userProfile', JSON.stringify({ username: 'elena' }));
        getProfile.mockRejectedValue(new Error('offline'));

        expect(await hasCompletedOnboarding()).toBe(true);
    });
});

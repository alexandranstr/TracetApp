import { useCallback, useEffect, useState } from 'react';
import {
    deleteUser,
    getAuth,
    signOut as firebaseSignOut,
    updatePassword,
} from '@react-native-firebase/auth';
import { processAndUploadImage } from '../../shared/imageUpload';
import { forgetEverything, forgetProfile } from '../auth/session';
import { profileApi } from './api';

export interface ProfileView {
    displayName: string;
    username: string;
    email: string;
    photoUrl: string;
    phoneNumber: string;
}

const EMPTY: ProfileView = {
    displayName: '',
    username: '',
    email: '',
    photoUrl: '',
    phoneNumber: '',
};

function currentUser() {
    const user = getAuth().currentUser;
    if (!user) throw new Error('No user authenticated.');
    return user;
}

export function useProfile(userId: string | null) {
    const [profile, setProfile] = useState<ProfileView>(EMPTY);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const user = getAuth().currentUser;
        if (!user) {
            setLoading(false);
            return;
        }
        profileApi
            .get()
            .then((data) =>
                setProfile({
                    displayName: data.displayName || user.displayName || 'Traveler',
                    username: data.username || '',
                    email: user.email || data.email || 'No email',
                    photoUrl: data.photoUrl || user.photoURL || '',
                    phoneNumber: data.phoneNumber || '',
                })
            )
            .catch(() => undefined)
            .finally(() => setLoading(false));
    }, [userId]);

    const updateNames = useCallback(async (displayName: string, username: string) => {
        const data = await profileApi.update({ displayName, username });
        setProfile((previous) => ({ ...previous, displayName: data.displayName, username: data.username }));
    }, []);

    const changePhoto = useCallback(async (pickedUri: string) => {
        const photoUrl = await processAndUploadImage(pickedUri, currentUser().uid, 'profiles');
        await profileApi.update({ photoUrl });
        setProfile((previous) => ({ ...previous, photoUrl }));
    }, []);

    const savePhone = useCallback(async (phoneNumber: string) => {
        const data = await profileApi.update({ phoneNumber });
        setProfile((previous) => ({ ...previous, phoneNumber: data.phoneNumber || '' }));
    }, []);

    const changePassword = useCallback((password: string) => updatePassword(currentUser(), password), []);

    const signOut = useCallback(async () => {
        await forgetProfile();
        await firebaseSignOut(getAuth());
    }, []);

    const deleteAccount = useCallback(async () => {
        const user = currentUser();
        await profileApi.deleteAccount();
        await deleteUser(user);
        await forgetEverything();
    }, []);

    return {
        profile,
        loading,
        updateNames,
        changePhoto,
        savePhone,
        changePassword,
        signOut,
        deleteAccount,
    };
}

import {
    createUserWithEmailAndPassword,
    getAuth,
    GoogleAuthProvider,
    signInWithCredential,
    signInWithCustomToken,
    signInWithEmailAndPassword,
} from '@react-native-firebase/auth';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { ApiError } from '../../api/client';
import { profileApi } from '../profile/api';
import { UpdateProfileRequest, UserProfile } from '../profile/types';
import { authApi } from './api';
import { rememberSession } from './session';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CANCELLED_GOOGLE_CODES: string[] = [statusCodes.SIGN_IN_CANCELLED, statusCodes.IN_PROGRESS, 'ASYNC_OP_IN_PROGRESS'];

async function syncSession(firebaseUserId: string): Promise<UserProfile> {
    const profile = await authApi.sync();
    await rememberSession(profile?.id || firebaseUserId);
    return profile;
}

// The server checks a username and password and answers with a one-time Firebase token; the email never reaches the app.
async function signInWithUsername(username: string, password: string) {
    try {
        const { customToken } = await authApi.signInWithUsername(username, password);
        return await signInWithCustomToken(getAuth(), customToken);
    } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        throw new Error(
            error.status === 401 ? 'Invalid username or password.'
            : error.status === 429 ? 'Too many attempts. Please wait a minute and try again.'
            : error.message
        );
    }
}

async function signIn(identifier: string, password: string) {
    const login = identifier.trim();
    const { user } = EMAIL.test(login)
        ? await signInWithEmailAndPassword(getAuth(), login, password)
        : await signInWithUsername(login, password);
    return syncSession(user.uid);
}

async function signUp(email: string, password: string) {
    const { user } = await createUserWithEmailAndPassword(getAuth(), email.trim(), password);
    return syncSession(user.uid);
}

// Resolves to null when the user closes the Google sheet.
async function signInWithGoogle(): Promise<UserProfile | null> {
    try {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        const result = await GoogleSignin.signIn();
        if (!result || (result as { type?: string }).type === 'cancelled') return null;

        const idToken = result.data?.idToken ?? (result as { idToken?: string }).idToken;
        if (!idToken) return null;

        const { user } = await signInWithCredential(getAuth(), GoogleAuthProvider.credential(idToken));
        return syncSession(user.uid);
    } catch (error) {
        if (CANCELLED_GOOGLE_CODES.includes((error as { code?: string }).code ?? '')) return null;
        throw error;
    }
}

async function completeProfile(changes: UpdateProfileRequest) {
    const userId = getAuth().currentUser?.uid;
    if (!userId) throw new Error('No authenticated user session found.');
    const profile = await profileApi.update(changes);
    await rememberSession(profile.id || userId, profile);
    return profile;
}

// Returns false when the user still has to pick a username.
async function finishSignIn(profile: UserProfile): Promise<boolean> {
    if (!profile?.username) return false;
    await rememberSession(profile.id, profile);
    return true;
}

const actions = { signIn, signUp, signInWithGoogle, finishSignIn, completeProfile };

export function useAuth() {
    return actions;
}

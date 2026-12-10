import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';

export type RootStackParamList = {
    Welcome: undefined;
    SignIn: undefined;
    SignUp: undefined;
    OnboardingSetup: undefined;
    MainTab: { currentUserId?: string | null } | undefined;
    Friends: { currentUserId: string | null };
    Messages: { currentUserId: string | null };
    ChatScreen: {
        conversationId?: number;
        partnerId: string;
        partnerName: string;
        partnerPhoto?: string | null;
        currentUserId: string | null;
        youBlockedPartner?: boolean;
        partnerBlockedYou?: boolean;
    };
    AiChatScreen: undefined;
    PrivacyPolicy: undefined;
    SharedHistory: undefined;
};

export type ScreenProps<Name extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, Name>;

export type RootNavigation = NativeStackNavigationProp<RootStackParamList>;

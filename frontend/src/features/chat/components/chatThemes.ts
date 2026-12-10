import type { ImageSourcePropType } from 'react-native';

export const BACKGROUND_THEMES: { id: string; name: string; source: ImageSourcePropType | null }[] = [
    { id: 'default', name: 'Default Dark', source: null },
    { id: 'theme1', name: 'Theme 1', source: require('../../../../assets/background/theme1.jpg') },
    { id: 'theme2', name: 'Theme 2', source: require('../../../../assets/background/theme2.jpg') },
    { id: 'theme3', name: 'Theme 3', source: require('../../../../assets/background/theme3.jpg') },
    { id: 'theme4', name: 'Theme 4', source: require('../../../../assets/background/theme4.jpg') },
    { id: 'theme5', name: 'Theme 5', source: require('../../../../assets/background/theme5.jpg') },
    { id: 'theme6', name: 'Theme 6', source: require('../../../../assets/background/theme6.jpg') },
];

export const MESSAGE_COLORS = [
    { name: 'Pink', value: '#FF2D55' },
    { name: 'Blue', value: '#3B82F6' },
    { name: 'Purple', value: '#8B5CF6' },
    { name: 'Green', value: '#10B981' },
    { name: 'Teal', value: '#14B8A6' },
    { name: 'Orange', value: '#F97316' },
    { name: 'Red', value: '#EF4444' },
    { name: 'Indigo', value: '#6366F1' },
    { name: 'Rose', value: '#F43F5E' },
    { name: 'Cyan', value: '#06B6D4' },
    { name: 'Lime', value: '#84CC16' },
    { name: 'Amber', value: '#F59E0B' },
];

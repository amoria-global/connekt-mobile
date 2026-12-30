import { useFonts } from 'expo-font';

/** The pen of the website (Alex Brush), loaded when a screen writes by hand. False until it is there. */
export const useHand = (): boolean => useFonts({ AlexBrush: require('../../assets/fonts/AlexBrush-Regular.ttf') })[0];

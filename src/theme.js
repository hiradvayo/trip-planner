import { useColorScheme } from 'react-native';

const light = {
  dark: false, bg: '#F5F6F8', card: '#FFFFFF', text: '#101828', muted: '#667085', line: '#E4E7EC',
  soft: '#EEF1F4', accent: '#0F766E', onAccent: '#FFFFFF', danger: '#D92D20', backdrop: 'rgba(16,24,40,0.45)',
};
const dark = {
  dark: true, bg: '#0B1014', card: '#151C23', text: '#F2F4F7', muted: '#98A2B3', line: '#26303A',
  soft: '#1F2831', accent: '#2DD4BF', onAccent: '#042F2A', danger: '#F97066', backdrop: 'rgba(0,0,0,0.65)',
};

// 'auto' follows the device; 'light' and 'dark' are the user's own choice.
let choice = 'auto';
export const setThemeChoice = (next) => { choice = next === 'light' || next === 'dark' ? next : 'auto'; };

export const useTheme = () => {
  const device = useColorScheme();
  return (choice === 'auto' ? device : choice) === 'dark' ? dark : light;
};

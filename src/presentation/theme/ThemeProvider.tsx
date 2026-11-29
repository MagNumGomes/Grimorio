import React, { createContext, useContext, useMemo, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { colors as base } from './colors';
import type { Preferences } from '../../domain/entities/productivity';

const ThemeContext = createContext({ colors: base, compact: false, night: false });
export function ThemeProvider({ preferences, children }: { preferences: Preferences; children: React.ReactNode }) {
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    const update = () => setHour(new Date().getHours());
    const timer = setInterval(update, 60000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') update(); });
    return () => { clearInterval(timer); listener.remove(); };
  }, []);
  const night = preferences.nightMode === 'on' || (preferences.nightMode === 'auto' && (preferences.nightStart > preferences.nightEnd ? hour >= preferences.nightStart || hour < preferences.nightEnd : hour >= preferences.nightStart && hour < preferences.nightEnd));
  const value = useMemo(() => {
    const colors = { ...base };
    if (preferences.theme === 'forest') Object.assign(colors, { plum: '#294c3f', plumDark: '#18392d', plumLight: '#486d5c', gold: '#8e803b' });
    if (preferences.theme === 'ocean') Object.assign(colors, { plum: '#244c69', plumDark: '#19364d', plumLight: '#42708e', gold: '#a87537' });
    if (night) Object.assign(colors, { ink: '#f4ecdf', muted: '#c0b1cc', paper: '#17121f', cardPaper: '#251c31', line: '#493952', lineHighlight: '#826841', goldDark: '#e3bd79', goldBg: '#3a2d26', sageDark: '#b3d0ae', sageLight: '#344337', crimsonLight: '#4b292c', crimson: '#f79598' });
    return { colors, compact: preferences.density === 'compact', night };
  }, [preferences.theme, preferences.density, night]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export const useColors = () => useContext(ThemeContext).colors;
export const useNightMode = () => useContext(ThemeContext).night;
export function useThemeStyles<T extends Record<string, object>>(styles: T): T {
  const { colors, compact } = useContext(ThemeContext);
  return useMemo(() => {
    const replacements = new Map(Object.entries(base).map(([key, value]) => [value, colors[key as keyof typeof base]]));
    // Legacy decorative surfaces follow the selected palette too.
    ['#ede6d8', '#f3ede1', '#fbf5ea', '#fbf3de', '#fcf2dd'].forEach(c => replacements.set(c, colors.line));
    ['#fff4f4', '#faebe6', '#fcebe6'].forEach(c => replacements.set(c, colors.crimsonLight));
    ['#ebf4eb', '#eaf2ea'].forEach(c => replacements.set(c, colors.sageLight));
    const mapValue = (key: string, value: unknown) => {
      if (typeof value === 'string') {
        if (key === 'color' && [base.cardPaper, base.paper, base.white].includes(value)) return value;
        if (key === 'color' && colors.paper !== base.paper) {
          if ([base.plum, base.plumDark].includes(value)) return colors.goldLight;
          if (value === '#a13b28') return colors.crimson;
          if (value === '#936a19') return colors.goldDark;
        }
        return replacements.get(value) ?? value;
      }
      return compact && typeof value === 'number' && /^(padding|margin|gap)/.test(key) ? Math.round(value * 0.65) : value;
    };
    return Object.fromEntries(Object.entries(styles).map(([name, style]) => [name, Object.fromEntries(Object.entries(style).map(([key, value]) => [key, mapValue(key, value)]))])) as T;
  }, [styles, colors, compact]);
}

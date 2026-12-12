export const SKY_BETA_GAME_ID = 'sky-artillery';
export const skyBetaBuild = import.meta.env?.MODE === 'sky-beta';
export const skyPublicBuild = import.meta.env?.MODE === 'production' && import.meta.env?.VITE_SKY_ARTILLERY_PUBLIC !== '0';
export const SKY_OFFLINE_PATH = '/standalone/sky-artillery/index.html';

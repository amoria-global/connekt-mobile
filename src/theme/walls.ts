/**
 * The walls of the sign-in screens and what hangs on them (features/auth/stage). Each kind of account has a room of its own colour, by day and by
 * night: the same colours as on the website. `pen` is read on both ends of its wall at large size.
 */
export type WallKind = 'Client' | 'Coordinator' | 'Photographer' | 'key' | 'face';
type Wall = { from: string; to: string; pen: string };
export const walls: Record<'light' | 'dark', Record<WallKind, Wall>> = {
  light: {
    Client: { from: '#ffd2e1', to: '#f79dbd', pen: '#7d0344' }, Coordinator: { from: '#dbe7ff', to: '#93b6f6', pen: '#06296a' }, Photographer: { from: '#ffe0d6', to: '#f79f8a', pen: '#7a1410' },
    key: { from: '#eee6da', to: '#cfd8ea', pen: '#083A85' }, face: { from: '#eee6da', to: '#cfd8ea', pen: '#083A85' },
  },
  dark: {
    Client: { from: '#7c1147', to: '#1c0515', pen: '#fff' }, Coordinator: { from: '#10408f', to: '#050d22', pen: '#fff' }, Photographer: { from: '#86161a', to: '#190306', pen: '#fff' },
    key: { from: '#1e2f55', to: '#070d1c', pen: '#fff' }, face: { from: '#1e2f55', to: '#070d1c', pen: '#fff' },
  },
};
/** Paper, wood and metal: they look the same by day and by night. */
export const things = {
  paper: '#fffdfa', bare: '#ece6e1', bareDeep: '#ddd6d2', card: '#fff', cardBare: '#dbe2ec', cardLine: '#e8edf5', ink: '#0d1a33', inkSoft: '#4a566b', inkMute: '#6f7b8e', script: '#83224f', scriptPrint: '#2b2430',
  peg: '#e3bd86', pegDeep: '#a87642', spring: '#7d8794', pink: '#F20C8F', pinkInk: '#B8046A', navy: '#083A85', back: '#f4eee2', backLine: 'rgba(40,60,110,.24)', shadow: '#000', flash: '#fff', ok: '#0a7a55', onOk: '#fff',
  shine: ['rgba(255,90,180,0)', 'rgba(255,90,180,.32)', 'rgba(110,200,255,.38)', 'rgba(255,230,120,.32)', 'rgba(255,230,120,0)'], lamp: 'rgba(255,255,255,.3)', lampEnd: 'rgba(255,255,255,0)', sun: 'rgba(255,255,255,.3)',
  doorLight: ['rgba(255,255,255,.95)', 'rgba(255,255,255,.86)', 'rgba(255,255,255,0)'], doorDark: ['rgba(12,4,16,.88)', 'rgba(12,4,16,.72)', 'rgba(12,4,16,0)'], doorInk: '#14181f', doorInkSoft: '#414b5a', doorOnDark: '#fff', doorOnDarkSoft: 'rgba(255,255,255,.86)',
} as const;

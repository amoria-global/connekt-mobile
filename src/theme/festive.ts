/**
 * Colours of the festive season art (string lights, holly, snow, gold sparkles). Kept here so the art files hold no hex
 * literals. Snow and sparkle colours come in two sets: white snow cannot be seen on a light screen, so light mode gets
 * icy blue crystals with a darker edge and deeper gold, while dark mode keeps bright white and a soft glow.
 */
export type FestiveScheme = {
  /** Fill of a snow crystal or flake. */
  snow: string;
  /** Edge of a snow crystal, so it holds its shape on the screen colour behind it. */
  snowEdge: string;
  snowGlow: string;
  snowGlowOpacity: number;
  sparkle: string;
  sparkleEdge: string;
  wire: string;
  driftTop: string;
  driftBottom: string;
  driftEdge: string;
  driftEdgeWidth: number;
};

export const festiveDark: FestiveScheme = {
  snow: '#FFFFFF',
  snowEdge: '#FFFFFF',
  snowGlow: '#BFD9FF',
  snowGlowOpacity: 0.9,
  sparkle: '#FFF3B0',
  sparkleEdge: '#FFE07A',
  wire: '#3C8A5A',
  driftTop: '#FFFFFF',
  driftBottom: '#C9DBF5',
  driftEdge: '#FFFFFF',
  driftEdgeWidth: 0,
};

export const festiveLight: FestiveScheme = {
  snow: '#9DC3F5',
  snowEdge: '#3F78CC',
  snowGlow: '#3F78CC',
  snowGlowOpacity: 0.35,
  sparkle: '#FFC21A',
  sparkleEdge: '#C98A00',
  wire: '#1F6B3F',
  driftTop: '#FFFFFF',
  driftBottom: '#D6E6FA',
  driftEdge: '#7FA9E3',
  driftEdgeWidth: 1.25,
};

export const festive = {
  white: '#FFFFFF',
  black: '#000000',
  /** The string light colours, in order. The pink is the Connekyt brand pink. */
  bulbs: [
    { core: '#FF4D5E', light: '#FFC1C7', glow: '#FF2E45' },
    { core: '#FFC21A', light: '#FFF0A8', glow: '#FFB300' },
    { core: '#2F8CFF', light: '#BCDCFF', glow: '#1F78F0' },
    { core: '#2FCB7B', light: '#B8F2D3', glow: '#18B666' },
    { core: '#F20C8F', light: '#FFB3DE', glow: '#F20C8F' },
  ],
  socket: '#2A2F3A',
  socketHighlight: '#5C6577',
  leafLight: '#4FBF7A',
  leaf: '#1E8A4C',
  leafDeep: '#0F5A30',
  leafVein: '#0B4424',
  berryLight: '#FF8A94',
  berry: '#E3162B',
  berryDeep: '#8E0A18',
  ribbonLight: '#FF5468',
  ribbonDeep: '#B00F22',
  ribbonKnot: '#D01A30',
} as const;

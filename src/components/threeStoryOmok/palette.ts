/**
 * 3층 오목 colours, shared by the board, the stone icons, the previews, the title art and the OG image.
 * Two glossy character stones in the site's style (rose and sky, like 뒤집기 오목), on a dark hex board with a gold
 * lattice. Gold is kept for what matters on top: third-level stones, their links, the winning cells and picks.
 */
export const TSO_SEAT = {
  0: { base: '#ff5470', light: '#ffc2cd', dark: '#a3173a', side: '#d42f52', sideDark: '#6a0b22' },
  1: { base: '#3fb8ff', light: '#c4ebff', dark: '#0f5da3', side: '#2290dc', sideDark: '#0a3a6a' },
} as const;
export const TSO_GOLD = '#ffcf4a';
export const TSO_BOARD = {
  top: ['#211b3a', '#100d1e'] as const,
  edge: '#1a1530',
  base: '#08070f',
  line: '#f5b83d',
};

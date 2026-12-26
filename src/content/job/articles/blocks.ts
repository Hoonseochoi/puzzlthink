import type { GTBlock, GTSection } from '@/content/game-theory/types';

export const p = (text: string): GTBlock => ({ type: 'p', text });
export const h = (text: string): GTBlock => ({ type: 'h3', text });
export const ol = (...items: string[]): GTBlock => ({ type: 'list', ordered: true, items });
export const ul = (...items: string[]): GTBlock => ({ type: 'list', items });
export const table = (head: string[], rows: string[][], caption?: string): GTBlock => ({ type: 'table', head, rows, caption });
export const tip = (title: string, text: string): GTBlock => ({ type: 'callout', tone: 'tip', title, text });
export const warn = (title: string, text: string): GTBlock => ({ type: 'callout', tone: 'warn', title, text });
export const note = (title: string, text: string): GTBlock => ({ type: 'callout', tone: 'note', title, text });
export const sec = (id: string, title: string, ...blocks: GTBlock[]): GTSection => ({ id, title, blocks });
export const DAY = '2026-12-26';

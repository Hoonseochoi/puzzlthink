"use client";

// 퍼즐 크라임 in another language. The game's screens are written in Korean; each Korean string goes through one of
// these, which gives it back unchanged until a dictionary is set (crimeEn.ts, loaded only when the game opens on /en).
// The server's strings come already in the player's language (client.ts → ms_in_lang). One game is open at a time and it
// only ever runs in the browser, so the dictionary is a module variable: MansionGame sets it before its first screen.
import { Fragment, createElement, type ReactNode } from 'react';

export type CrimeLang = 'ko' | 'en';
type Dict = Record<string, string>;
let lang: CrimeLang = 'ko';
let dict: Dict | null = null;
let deep = new WeakMap<object, unknown>();

/** The language of the open game (null: Korean, the strings as they are written). */
export function setCrimeLang(next: CrimeLang, d: Dict | null) {
  if (lang === next && dict === d) return;
  lang = next; dict = d; deep = new WeakMap();
}
export const crimeLang = () => lang;

const find = (ko: string) => dict?.[ko] ?? ko;
// {0} a value · {0:card|cards} one or many · {0#Jan|Feb|…} the nth of a list (1-based)
const HOLE = /\{(\d+)(?:([:#])([^}]*))?\}/;
function fill<V>(s: string, vars: V[]): (V | string)[] {
  const parts = s.split(HOLE), out: (V | string)[] = [parts[0]];
  for (let i = 1; i < parts.length; i += 4) {
    const v = vars[Number(parts[i])], how = parts[i + 1], words = (parts[i + 2] ?? '').split('|');
    out.push(how ? words[how === '#' ? Number(v) - 1 : Number(v) === 1 ? 0 : 1] ?? '' : v, parts[i + 3]);
  }
  return out;
}

/** A string, with {0}, {1}… filled in. */
export function say(ko: string, ...vars: unknown[]): string {
  const s = find(ko);
  return vars.length ? fill(s, vars).map(String).join('') : s;
}

/** The same for JSX: the holes can hold elements. */
export function sayX(ko: string, ...vars: ReactNode[]): ReactNode {
  return createElement(Fragment, null, ...fill<ReactNode>(find(ko), vars));
}

/** A constant (a table, the episode's public part): every string in it, in the game's language. Ids stay the same. */
export function sayAll<V>(value: V): V {
  if (!dict) return value;
  if (typeof value === 'string') return find(value) as V;
  if (!value || typeof value !== 'object') return value;
  const plain = Array.isArray(value) || (Object.getPrototypeOf(value) === Object.prototype && !('$$typeof' in value));
  if (!plain) return value;
  const known = deep.get(value);
  if (known) return known as V;
  const out = Array.isArray(value) ? value.map((x) => sayAll(x)) : Object.fromEntries(Object.entries(value).map(([k, x]) => [k, sayAll(x)]));
  deep.set(value, out);
  return out as V;
}

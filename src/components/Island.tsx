"use client";

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

type Props = {
  children: ReactNode;
  /** Shown when the part throws (default: nothing). */
  fallback?: ReactNode;
  /** Names the part in the console when it throws. */
  name?: string;
};

/** redirect(), notFound() and friends travel as thrown errors: they are the router's, not ours to swallow. */
function isNavigationSignal(error: unknown): boolean {
  const digest = (error as { digest?: unknown } | null)?.digest;
  return typeof digest === 'string' && /^NEXT_(REDIRECT|NOT_FOUND|HTTP_ERROR_FALLBACK)/.test(digest);
}

/**
 * A part of the page that fails on its own: when it throws while rendering it shows `fallback` (default nothing)
 * instead of taking the whole document down with vinext's root error page.
 *
 * Deliberately no Suspense boundary here: vinext streams the server HTML, and a Suspense boundary around anything that
 * is still loading on the server moves that part to a hidden block at the end of the document (`<div hidden id="S:…">`
 * plus a script that moves it back), titles and guide text included. Code that doesn't load in the browser is handled
 * by src/lib/chunkGuard.ts instead: it waits rather than throws, and the page keeps its server HTML.
 */
export default function Island(props: Props) {
  return <IslandBoundary {...props} pathname={usePathname()} />;
}

/** Cleared on the next page, so a part that failed once comes back after a client-side navigation. */
class IslandBoundary extends Component<Props & { pathname: string | null }, { failed: boolean; pathname: string | null }> {
  state = { failed: false, pathname: this.props.pathname };

  static getDerivedStateFromProps(props: { pathname: string | null }, state: { failed: boolean; pathname: string | null }) {
    return props.pathname === state.pathname ? null : { failed: false, pathname: props.pathname };
  }

  static getDerivedStateFromError(error: unknown) {
    if (isNavigationSignal(error)) throw error;
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(`[island${this.props.name ? ` ${this.props.name}` : ''}]`, error, info.componentStack);
  }

  render() {
    if (this.state.failed) return this.props.fallback ?? null;
    return this.props.children;
  }
}

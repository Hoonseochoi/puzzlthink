import type { WorldId } from './worlds';

/** The shows' tiny marks, for the switch on /shows and the home page's strip. No gradients and no ids. On its own so the
 *  browser does not load the big emblems with it. */
export function MiniMark({ world, size = 18 }: { world: WorldId | 'more'; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="shrink-0">
      {world === 'devil' && <><path d="M5.5 9C2.8 7 2.6 4 3.6 1.6 5 4 7 5 9.6 5.6ZM18.5 9c2.7-2 2.9-5 1.9-7.4C19 4 17 5 14.4 5.6Z" fill="#ff4a38" /><circle cx="12" cy="13.5" r="8.5" fill="#0b0506" stroke="#ff4a38" strokeWidth="1.3" /><rect x="8" y="10.5" width="2.2" height="5.4" rx="1.1" transform="rotate(-16 9 13)" fill="#fff1e6" /><rect x="13.8" y="10.5" width="2.2" height="5.4" rx="1.1" transform="rotate(16 15 13)" fill="#fff1e6" /></>}
      {world === 'genius' && <><circle cx="12" cy="12" r="9.3" fill="#f3ead4" /><path d="M12 2.7a9.3 9.3 0 0 0 0 18.6Z" fill="#121a17" /><circle cx="12" cy="12" r="9.3" fill="none" stroke="#d9ac52" strokeWidth="1.6" /><rect x="7.2" y="9" width="2.2" height="5.6" rx="1.1" fill="#f3ead4" /><rect x="14.6" y="9" width="2.2" height="5.6" rx="1.1" fill="#121a17" /></>}
      {world === 'society' && <><circle cx="7.6" cy="12" r="6" fill="#f2592a" stroke="#16130f" strokeWidth="1.5" /><circle cx="16.4" cy="12" r="6" fill="#19a58f" stroke="#16130f" strokeWidth="1.5" /><rect x="7.7" y="9.6" width="1.7" height="4.4" rx=".85" fill="#16130f" /><rect x="14.6" y="9.6" width="1.7" height="4.4" rx=".85" fill="#16130f" /></>}
      {world === 'more' && <><path d="m8 2.5 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /><rect x="2.5" y="6.5" width="19" height="14" rx="3.6" fill="currentColor" /><rect x="5" y="9" width="11" height="9" rx="2" fill="#ffd36e" /></>}
    </svg>
  );
}

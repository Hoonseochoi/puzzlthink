// 취업띵크 has its own colours: blue instead of the site's cream and red. The page behind, the browser's bar and the entry
// sweep are set here; the header, tab bar and footer switch by path (GlobalHeader, MobileTabBar, GlobalFooter).
import type { Viewport } from 'next';
import JobTheme from '@/components/job/JobTheme';

export const viewport: Viewport = { themeColor: '#17306f' };

export default function JobLayout({ children }: { children: React.ReactNode }) {
  return <><style>{'body{background:#eaf0fb!important}'}</style><JobTheme />{children}</>;
}

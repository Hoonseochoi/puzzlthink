"use client";

// 퍼즐띵크 큐브: the "?" window and the settings, opened from the lobby and over the cube while practising.
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Check, GraduationCap, Lock, X } from 'lucide-react';
import { Link } from '@/i18n/routing';
import type { CubeSettings } from '@/lib/cubeApi';
import { DESIGNS, DESIGN_IDS, MARKS, type DesignId } from '@/lib/cube/designs';
import { solvedCube } from '@/lib/cube/engine';
import type { LoopMusic } from '@/components/loopMusic';
import { CubePicture, ZonePicture, seenCube } from './CubeArt';
import { Sheet, useMounted } from './CubeScreen';
import { Key } from './CubeTutorial';
import { canBuzz, clickSound, buzz } from './cubeSound';
import { TRACK } from './cubeMusic';
import type { CubeT } from './CubeChallenge';

/** A sheet over the whole window, above the cube's screen. */
export function Over({ label, onClose, children, wide }: { label: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const mounted = useMounted();
  if (!mounted) return null;
  return createPortal(
    <div className="pc-screen fixed inset-0 z-[230]">
      <Sheet label={label} onClose={onClose} wide={wide}>
        <div className="flex items-center justify-between gap-3"><h2 className="text-[20px] font-black tracking-[-0.03em]">{label}</h2>
          <button type="button" onClick={onClose} aria-label="✕" className="pc-btn grid h-10 w-10 shrink-0 place-items-center rounded-full"><X size={18} /></button></div>
        {children}
      </Sheet>
    </div>, document.body);
}

const COLUMNS = [['guide', '/puzzle-cube/guide'], ['formulas', '/puzzle-cube/formulas'], ['kinds', '/puzzle-cube/kinds']] as const;
/** The three columns, as links. */
export function ColumnLinks({ t }: { t: CubeT }) {
  return (
    <ul className="space-y-1.5">
      {COLUMNS.map(([k, href]) => (
        <li key={k}><Link href={href} className="pc-btn flex items-center gap-2.5 rounded-2xl px-3.5 py-3 text-[13.5px] font-black"><BookOpen size={16} className="shrink-0 text-[#1668e8]" /><span className="min-w-0 flex-1 break-keep">{t(`column.${k}`)}</span><span aria-hidden className="opacity-40">→</span></Link></li>
      ))}
    </ul>
  );
}

/** `daily`: the rules of 오늘의 큐브; otherwise those of the numbered cubes (before the daily cube starts). */
export function HelpSheet({ t, daily = false, onClose, onTutorial }: { t: CubeT; daily?: boolean; onClose: () => void; onTutorial: () => void }) {
  const [keys, setKeys] = useState(false);
  useEffect(() => { setKeys(window.matchMedia('(hover: hover) and (pointer: fine)').matches); }, []); // eslint-disable-line react-hooks/set-state-in-effect -- the kind of device, read once
  const touch = (
    <section key="touch" className="mt-4">
      <h3 className="text-[14.5px] font-black">{t('helpTouch')}</h3>
      <ul className="mt-2 grid grid-cols-5 gap-1.5 text-center">
        {(['top', 'bottom', 'left', 'right', 'centre'] as const).map((z) => <li key={z}><ZonePicture zone={z} className="block h-auto w-full" /><span className="mt-1 block break-keep text-[11px] font-bold leading-[14px] opacity-75">{t(`zone.${z}`)}</span></li>)}
      </ul>
      <p className="mt-2.5 break-keep text-[13px] leading-[21px] opacity-75">{t('helpTouchLead')}</p>
      <p className="mt-1.5 break-keep text-[13px] leading-[21px] opacity-75">{t('helpTwist')}</p>
    </section>
  );
  const board = (
    <section key="keys" className="mt-5">
      <h3 className="text-[14.5px] font-black">{t('helpKeys')}</h3>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12.5px] font-bold sm:grid-cols-3">
        {[...'URFDLB'].map((k) => <div key={k} className="flex items-center gap-2"><dt><Key>{k}</Key></dt><dd className="opacity-75">{t(`face.${k}`)}</dd></div>)}
      </dl>
      <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] font-bold"><span className="flex items-center gap-1.5"><Key>Shift</Key>{t('keyShift')}</span><span className="flex items-center gap-1.5"><Key>←</Key><Key>↑</Key><Key>↓</Key><Key>→</Key>{t('keyArrows')}</span></p>
      <p className="mt-2 break-keep text-[13px] leading-[21px] opacity-75">{t('helpMouse')}</p>
    </section>
  );
  return (
    <Over label={t('helpTitle')} onClose={onClose} wide>
      <button type="button" onClick={onTutorial} className="pc-cta mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[14px] font-black"><GraduationCap size={17} />{t('helpTutorial')}</button>
      {keys ? <>{board}{touch}</> : <>{touch}{board}</>}
      <section className="mt-5">
        <h3 className="text-[14.5px] font-black">{t('helpRules')}</h3>
        <ul className="mt-1.5 list-disc space-y-1.5 pl-4 text-[13px] leading-[21px] opacity-80">{(t.raw(daily ? 'rulesDaily' : 'rules') as string[]).map((r) => <li key={r} className="break-keep">{r}</li>)}</ul>
      </section>
      <section className="mt-5"><h3 className="mb-2 text-[14.5px] font-black">{t('columns')}</h3><ColumnLinks t={t} /></section>
    </Over>
  );
}

function Switch({ label, lead, on, onChange }: { label: string; lead?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-center gap-3 py-2.5 text-left">
      <span className="min-w-0 flex-1"><span className="block text-[14px] font-black">{label}</span>{lead && <span className="mt-0.5 block break-keep text-[12px] leading-[17px] opacity-60">{lead}</span>}</span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? 'bg-[#12a150]' : 'bg-[#1b2436]/20'}`}><i className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-6' : 'left-1'}`} /></span>
    </button>
  );
}

const solved = seenCube(solvedCube());
export function SettingsSheet({ t, settings, set, allowed, until, sound, setSound, buzzOn, setBuzz, music, onClose }: {
  t: CubeT; settings: CubeSettings; set: (s: CubeSettings) => void;
  /** designs this player may use now, and how long the lent ones last */
  allowed: DesignId[]; until: string | null;
  sound: boolean; setSound: (v: boolean) => void; buzzOn: boolean; setBuzz: (v: boolean) => void; music: LoopMusic; onClose: () => void;
}) {
  return (
    <Over label={t('settings')} onClose={onClose}>
      <h3 className="mt-4 text-[14px] font-black">{t('design')}</h3>
      <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label={t('design')}>
        {DESIGN_IDS.map((d) => {
          const can = allowed.includes(d), on = settings.design === d;
          return (
            <button key={d} type="button" role="radio" aria-checked={on} disabled={!can} onClick={() => set({ ...settings, design: d })} data-cube-design={d}
              className={`relative rounded-2xl px-1.5 pb-2 pt-2.5 text-center transition ${on ? 'ring-[3px] ring-[#1668e8]' : 'ring-1 ring-[#1b2436]/12'}`} style={{ background: `linear-gradient(${DESIGNS[d].sky[0]}, ${DESIGNS[d].sky[1]})`, color: d === 'starlight' ? '#fff' : '#1b2436' }}>
              <CubePicture seen={solved} gid={`pcset${d}`} design={d} className={`mx-auto block h-auto w-[78%] ${can ? '' : 'opacity-60'}`} />
              <span className="mt-1.5 block text-[12.5px] font-black">{t(`designName.${d}`)}</span>
              <span className="block text-[10.5px] font-bold leading-[14px] opacity-75">{d === 'basic' ? t('designAll') : can && until ? t('designLeft', { time: until }) : t(`designWho.${d}`)}</span>
              {!can ? <Lock size={13} className="absolute right-2 top-2 opacity-70" /> : on && <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-[#1668e8] text-white"><Check size={12} strokeWidth={3.4} /></span>}
            </button>
          );
        })}
      </div>
      <div className="mt-3 divide-y divide-[#1b2436]/10">
        <Switch label={t('marks')} lead={t('marksLead', { marks: MARKS.join(' ') })} on={settings.marks} onChange={(v) => set({ ...settings, marks: v })} />
        <Switch label={t('zones')} lead={t('zonesLead')} on={settings.zones} onChange={(v) => set({ ...settings, zones: v })} />
        <Switch label={t('sound')} on={sound} onChange={(v) => { setSound(v); if (v) clickSound(0.7); }} />
        <Switch label={t('music')} lead={t('musicLead', { name: TRACK.name })} on={music.on} onChange={music.toggle} />
        {canBuzz() && <Switch label={t('buzz')} on={buzzOn} onChange={(v) => { setBuzz(v); if (v) buzz(12); }} />}
        <label className="block py-3">
          <span className="flex items-baseline justify-between"><span className="text-[14px] font-black">{t('sensitivity')}</span><span className="font-mono text-[12.5px] font-black opacity-60">{Math.round(settings.sensitivity * 100)}%</span></span>
          <span className="mt-0.5 block break-keep text-[12px] leading-[17px] opacity-60">{t('sensitivityLead')}</span>
          <input type="range" min={0.7} max={1.6} step={0.1} value={settings.sensitivity} onChange={(e) => set({ ...settings, sensitivity: Number(e.target.value) })} className="mt-2 w-full accent-[#1668e8]" />
        </label>
      </div>
    </Over>
  );
}

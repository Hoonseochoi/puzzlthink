"use client";

// One board of a 결정적 장면 (KeyMoment, MomentQuiz), loaded lazily: the step `idx` of a log with highlights.
import { type Hl, type Loc, type ReplaySpec, FogView, GomokuView, GridView, JanggiView, SlitherView, WallgoView } from './boards';

export default function MomentBoard({ spec, idx, hl, locale }: { spec: ReplaySpec; idx: number; hl?: Hl; locale: Loc }) {
  if (spec.kind === 'grid') return <GridView data={spec.data} idx={idx} hl={hl} />;
  if (spec.kind === 'slither') return <SlitherView data={spec.data} idx={idx} hl={hl} coords />;
  if (spec.kind === 'fog') return <FogView data={spec.data} idx={idx} hl={hl} coords />;
  if (spec.kind === 'wallgo') return <WallgoView data={spec.data} idx={Math.max(0, idx)} hl={hl} coords />;
  if (spec.kind === 'janggi') return <JanggiView data={spec.data} idx={idx} hl={hl} coords />;
  return <GomokuView data={spec.data} idx={idx} locale={locale} hl={hl} toggle={false} coords />;
}

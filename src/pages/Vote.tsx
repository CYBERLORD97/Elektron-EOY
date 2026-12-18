import { MomentumSlider } from '../components/Momentum';

export function Vote() {
  return (
    <>
      <div className="bg-emerald-deep px-6 pt-14 text-center">
        <p className="text-[10px] uppercase tracking-[0.35em] text-goldlight/70">The People’s Choice</p>
        <h1 className="mt-4 font-display text-4xl font-medium text-ivory md:text-5xl">
          Cast your <em className="italic text-goldlight">vote</em>
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ivory/60">
          Enter your full name once, then drag through the nominees and tap a portrait to vote.
          One name, one vote — your name can’t be used twice.
        </p>
      </div>
      <MomentumSlider showHero={false} />
    </>
  );
}

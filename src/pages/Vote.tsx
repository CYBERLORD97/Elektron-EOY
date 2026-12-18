import { MomentumSlider } from '../components/Momentum';

export function Vote() {
  return (
    <>
      <div className="bg-[#FCFAF6] px-6 pt-14 text-center">
        <p className="text-[10px] uppercase tracking-[0.35em] text-black/45">The People’s Choice</p>
        <h1 className="mt-4 font-display text-4xl font-medium text-black md:text-5xl">
          Cast your <em className="italic" style={{ color: '#9A7B3F' }}>vote</em>
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-black/55">
          Enter your full name once, then drag through the nominees and tap a portrait to vote.
          One name, one vote — your name can’t be used twice.
        </p>
      </div>
      <MomentumSlider showHero={false} />
    </>
  );
}

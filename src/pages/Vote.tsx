import { MomentumSlider } from '../components/Momentum';

export function Vote() {
  return (
    <>
      <div className="bg-[#FCFAF6] px-6 pt-14 text-center">
        <p className="text-[10px] uppercase tracking-[0.35em] text-black/45">The People’s Choice</p>
        <h1 className="mt-4 font-display text-4xl font-medium text-black md:text-5xl">
          Cast your vote
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-black/55">
          Pop your full name in once — that's your ballot. Then drag through the nominees, tap a portrait, and hit vote. Easy. (And yes, we check — one name gets one vote per category.)
        </p>
      </div>
      <MomentumSlider showHero={false} />
    </>
  );
}

import { Link } from 'react-router-dom';
import { MomentumSlider } from '../components/Momentum';
import { FlourishDivider } from '../components/Ornaments';

export function Landing() {
  return (
    <>
      <MomentumSlider />

      <section className="bg-white py-24" aria-label="About the evening">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <p className="text-[10px] uppercase tracking-[0.35em] text-black/45">The Evening</p>
          <h2 className="mt-5 font-display text-4xl font-medium leading-tight text-black md:text-5xl">
            End of Year, <em className="italic" style={{ color: '#9A7B3F' }}>in full regalia.</em>
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-black/60">
            On 21 December 2026, the ELEKTRON family gathers at The Hall of Odin, Ikate, Elegushi —
            black tie, live music, and the year’s finest dressed, celebrated on a single stage.
          </p>
          <p className="mt-8 font-display text-lg italic" style={{ color: '#9A7B3F' }}>
            “Style is a way to say who you are without having to speak.”
          </p>
          <p className="mt-2 text-[10px] uppercase tracking-[0.3em] text-black/40">
            — Rachel Zoe
          </p>
        </div>
      </section>

      <FlourishDivider />

      <section className="bg-[#FAF8F3] py-24" aria-label="How the People's Choice works">
        <div className="mx-auto max-w-5xl px-6">
          <p className="text-center text-[10px] uppercase tracking-[0.35em] text-black/45">
            The People’s Choice
          </p>
          <h2 className="mt-5 text-center font-display text-4xl font-medium text-black md:text-5xl">
            Everyone is a judge.
          </h2>
          <div className="mt-14 grid gap-10 text-center md:grid-cols-3">
            {[
              ['01', 'Enter Your Name', 'Add your full name in the frosted pill above (or inside any portrait) — that name becomes your ballot.'],
              ['02', 'Choose Your Favourite', 'Drag through the portraits, tap one to open it, and tap the vote button. Every portrait counts equally.'],
              ['03', 'Watch It Live', 'The leaderboard updates in real time. One name, one vote — results are final when voting closes.'],
            ].map(([num, title, body]) => (
              <div key={num} className="px-2">
                <p className="font-display text-2xl italic" style={{ color: '#9A7B3F' }}>{num}</p>
                <h3 className="mt-3 font-display text-xl font-medium text-black">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-black/55">{body}</p>
              </div>
            ))}
          </div>
          <div className="mt-14 text-center">
            <Link
              to="/results"
              className="inline-block rounded-full border border-black/25 px-8 py-2.5 text-[13px] font-medium text-black transition-colors hover:bg-black hover:text-white"
            >
              View the live leaderboard
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

import { Link } from 'react-router-dom';
import { ElektronLogo } from '../components/Logo';

export function Landing() {
  return (
    <>
      <section className="relative overflow-hidden bg-forest text-white" aria-label="The Grand Affair">
        <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-gold/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-16 h-80 w-80 rounded-full bg-gold/10 blur-3xl" />
        <div className="relative mx-auto max-w-3xl px-6 py-24 text-center sm:py-32">
          <div className="flex justify-center" aria-hidden="true">
            <ElektronLogo tone="white" heightClass="h-10 md:h-12" />
          </div>
          <p className="mt-10 text-[10px] font-semibold uppercase tracking-[0.35em] text-goldlight">
            Elektron End of Year Celebration
          </p>
          <h1 className="mt-5 font-display text-5xl font-medium leading-tight sm:text-6xl md:text-7xl">
            The Grand Affair
          </h1>
          <p className="mt-6 text-[13px] font-medium uppercase tracking-[0.24em] text-ivory/70">
            An Evening of Excellence
          </p>
          <p className="mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-ivory/80">
            21 December 2026 at The Hall of Odin, Ikate, Elegushi. Black tie.
          </p>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-ivory/80">
            Scan, write in your picks for Best Dressed Female and Best Dressed Male, and the names
            the room writes most often win the night.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link to="/vote" className="btn-gold px-8 py-3 text-[12px]">
              Cast your ballot
            </Link>
            <Link
              to="/results"
              className="inline-block rounded-full border border-white/50 px-8 py-3 text-[12px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-white hover:text-forest"
            >
              View live results
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-white py-24" aria-label="About the evening">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <p className="text-[10px] uppercase tracking-[0.35em] text-black/45">The Evening</p>
          <h2 className="mt-5 font-display text-4xl font-medium leading-tight text-black md:text-5xl">
            One big night to end the year
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-black/60">
            On 21 December 2026, we're all heading to The Hall of Odin, Ikate, Elegushi to close out the year: black tie, good music, and the best-dressed people in the room.
          </p>
        </div>
      </section>

      <section className="bg-[#9A520F] py-24" aria-label="How the People's Choice works">
        <div className="mx-auto max-w-5xl px-6">
          <p className="text-center text-[10px] uppercase tracking-[0.35em] text-white/75">
            The People’s Choice
          </p>
          <h2 className="mt-5 text-center font-display text-4xl font-medium text-white md:text-5xl">
            Everyone is a judge.
          </h2>
          <div className="mt-14 grid gap-10 text-center md:grid-cols-3">
            {[
              ['01', 'Enter Your Name', 'Add your full name once. One ballot per person, no codes to collect.'],
              ['02', 'Write In Your Picks', 'Name the Best Dressed Female and the Best Dressed Male in the room, then cast your ballot.'],
              ['03', 'Watch It Live', 'The leaderboard updates in real time. The names written in most often win. Results are final when voting closes.'],
            ].map(([num, title, body]) => (
              <div key={num} className="px-2">
                <p className="font-display text-2xl text-white/80">{num}</p>
                <h3 className="mt-3 font-display text-xl font-medium text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/85">{body}</p>
              </div>
            ))}
          </div>
          <div className="mt-14 text-center">
            <Link
              to="/vote"
              className="inline-block rounded-full border border-white/70 px-8 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-white hover:text-[#9A5514]"
            >
              Write in your picks
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

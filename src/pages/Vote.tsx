import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { castBallot, getSettings } from '../lib/api';
import { isValidFullName, isValidPickName, normalizeName } from '../lib/names';
import type { CastBallotError, EventSettings } from '../lib/types';

const ERROR_COPY: Record<CastBallotError, string> = {
  VOTING_CLOSED: 'Voting is closed just now. Thank you for coming by.',
  INVALID_NAME: 'Please enter your full name: first and last name, letters only.',
  INVALID_PICK: 'Please write in a name for both Best Dressed Female and Best Dressed Male. A first name or surname on its own is fine.',
  NAME_ALREADY_USED: 'That name has already cast a ballot. One ballot per person.',
  NETWORK_ERROR: 'Something went wrong while casting your ballot. Please try again.',
};

const inputCls =
  'w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-base text-black shadow-sm placeholder:text-black/30 transition focus:border-gold focus:outline-none focus:ring-4 focus:ring-gold/15';

const labelCls = 'mb-1.5 block text-[11px] font-bold uppercase tracking-[0.2em] text-[#8A6D2F]';

function Field({
  id,
  label,
  hint,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoComplete?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={inputCls}
      />
      <p className="mt-1.5 text-[12px] leading-relaxed text-black/50">{hint}</p>
    </div>
  );
}

export function Vote() {
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [name, setName] = useState('');
  const [female, setFemale] = useState('');
  const [male, setMale] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let alive = true;
    getSettings()
      .then((s) => alive && setSettings(s))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const closed = settings?.voting_status === 'closed';

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const voter = normalizeName(name);
    const femalePick = normalizeName(female);
    const malePick = normalizeName(male);
    if (!isValidFullName(voter)) {
      setError(ERROR_COPY.INVALID_NAME);
      return;
    }
    if (!isValidPickName(femalePick) || !isValidPickName(malePick)) {
      setError(ERROR_COPY.INVALID_PICK);
      return;
    }
    setBusy(true);
    const res = await castBallot(voter, femalePick, malePick);
    setBusy(false);
    if (res.ok) {
      setDone(true);
    } else {
      setError(ERROR_COPY[res.error ?? 'NETWORK_ERROR']);
    }
  }

  return (
    <div className="bg-[#FCFAF6] px-4 pb-24 pt-14 sm:px-6">
      <div className="text-center">
        <p className="text-[10px] uppercase tracking-[0.35em] text-black/45">The People’s Choice</p>
        <h1 className="mt-4 font-display text-4xl font-medium text-black md:text-5xl">Cast your ballot</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-black/55">
          Write in who you think is best dressed tonight. The names written in most often take the
          evening. One ballot per person.
        </p>
      </div>

      <div className="mx-auto mt-10 w-full max-w-xl rounded-3xl bg-white px-6 py-8 shadow-[0_18px_50px_rgba(60,50,30,0.10)] sm:px-8">
        {done ? (
          <div className="py-6 text-center" role="status">
            <p className="font-display text-3xl font-medium text-black sm:text-4xl">Thanks for voting!</p>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-black/60">
              Your ballot is in. Watch the leaderboard as the names come in, and may the best
              dressed win.
            </p>
            <Link
              to="/results"
              className="mt-6 inline-block rounded-full bg-black px-8 py-3 text-[12px] font-semibold uppercase tracking-[0.24em] text-white transition-colors hover:bg-neutral-800"
            >
              View the live leaderboard
            </Link>
          </div>
        ) : closed ? (
          <div className="py-6 text-center" role="status">
            <p className="font-display text-3xl font-medium text-black sm:text-4xl">Voting is closed</p>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-black/60">
              Thank you to everyone who cast a ballot. You can still see how the evening ended on
              the results page.
            </p>
            <Link
              to="/results"
              className="mt-6 inline-block rounded-full bg-black px-8 py-3 text-[12px] font-semibold uppercase tracking-[0.24em] text-white transition-colors hover:bg-neutral-800"
            >
              See the final results
            </Link>
          </div>
        ) : settings === null ? (
          <p className="py-8 text-center text-sm text-black/50" aria-busy="true">
            Loading your ballot…
          </p>
        ) : (
          <form onSubmit={submit} noValidate>
            <div className="space-y-6">
              <Field
                id="voter-name"
                label="Your full name"
                hint="One ballot per person. Your name is never shown on the leaderboard."
                value={name}
                onChange={setName}
                placeholder="e.g. Adaeze Okafor"
                autoComplete="name"
              />
              <Field
                id="pick-female"
                label="Best Dressed Female"
                hint="Write in her name. A first name or surname on its own is fine, but a full name counts her votes together."
                value={female}
                onChange={setFemale}
                placeholder="Her full name"
              />
              <Field
                id="pick-male"
                label="Best Dressed Male"
                hint="Write in his name. A first name or surname on its own is fine, but a full name counts his votes together."
                value={male}
                onChange={setMale}
                placeholder="His full name"
              />
            </div>

            {error && (
              <p role="alert" className="mt-6 rounded-2xl bg-red-50 px-4 py-3 text-center text-[13px] leading-relaxed text-red-700">
                {error}
              </p>
            )}

            <button type="submit" disabled={busy} className="btn-gold mt-8 w-full px-6 py-3.5 text-sm disabled:opacity-60">
              {busy ? 'Casting your ballot…' : 'Cast ballot'}
            </button>
            <p className="mt-4 text-center text-[12px] leading-relaxed text-black/45">
              A first name or surname works, but full names count together. “Adaeze” and
              “Adaeze Okafor” are tallied as different names, so use the full name if you can.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

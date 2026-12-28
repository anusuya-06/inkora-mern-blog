import { Link } from 'react-router-dom';
import { FiEdit3, FiFeather, FiMessageCircle, FiShield } from 'react-icons/fi';

const HIGHLIGHTS = [
  {
    icon: FiEdit3,
    title: 'Write something worth reading',
    text: 'Publish essays with cover art, topics and a calm reading experience.',
  },
  {
    icon: FiMessageCircle,
    title: 'Join the conversation',
    text: 'Thoughtful comments from readers and fellow writers on every story.',
  },
  {
    icon: FiShield,
    title: 'A safer session',
    text: 'Passwords are hashed with bcrypt and sessions live in httpOnly cookies.',
  },
];

/** Split-screen editorial layout shared by the Login and Register pages. */
export default function AuthShell({ eyebrow, title, subtitle, children, footer }) {
  return (
    <div className="container-site py-8 sm:py-12 lg:py-16">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-2xl border border-line bg-surface shadow-card lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-paper lg:flex xl:p-12">
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full border border-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-accent/25" />

          <div className="relative">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 rounded-md text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-accent text-white">
                <FiFeather aria-hidden="true" className="h-[18px] w-[18px]" />
              </span>
              <span className="font-display text-2xl font-bold tracking-[-0.02em]">Inkora.</span>
            </Link>

            <p className="mt-12 font-display text-[2.6rem] font-bold leading-[1.08] tracking-[-0.02em] text-white xl:text-[3rem]">
              Ideas worth <em className="italic text-[#9fd3bd]">sharing</em>.
            </p>
            <p className="mt-5 max-w-sm font-serif text-[1.05rem] leading-relaxed text-white/70">
              A quiet corner of the internet for essays on technology, design, science and the
              craft of living well.
            </p>
          </div>

          <ul className="relative mt-12 space-y-5">
            {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, text }) => (
              <li key={itemTitle} className="flex gap-3.5">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#9fd3bd]">
                  <Icon aria-hidden="true" className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{itemTitle}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-white/60">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </aside>

        <section className="flex flex-col justify-center px-6 py-10 sm:px-12 sm:py-14 xl:px-16">
          <div className="mx-auto w-full max-w-md">
            <Link
              to="/"
              className="mb-8 inline-flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:hidden"
              aria-label="Inkora — home"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-accent text-white">
                <FiFeather aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">
                Inkora<span className="text-accent">.</span>
              </span>
            </Link>

            <p className="eyebrow">{eyebrow}</p>
            <h1 className="mt-3 font-display text-[2rem] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[2.4rem]">
              {title}
            </h1>
            {subtitle && <p className="mt-3 text-[15px] leading-relaxed text-muted">{subtitle}</p>}

            <div className="mt-8">{children}</div>

            {footer && <div className="mt-8 border-t border-line pt-6 text-sm text-muted">{footer}</div>}
          </div>
        </section>
      </div>
    </div>
  );
}

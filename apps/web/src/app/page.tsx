import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      {/* ─── Navigation ─── */}
      <nav className="sticky top-0 z-50 border-b border-surface-700/50 bg-surface-900/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M8 5.14v14l11-7-11-7z" fill="white" />
              </svg>
            </div>
            <span className="text-xl font-bold text-white">WatchTogether</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="btn-secondary text-sm">
              Log In
            </Link>
            <Link href="/register" className="btn-primary text-sm">
              Sign Up
            </Link>
          </div>
        </div>
      </nav>

      {/* ─── Hero Section ─── */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 text-center">
        <div className="mx-auto max-w-4xl">
          {/* Badge */}
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-4 py-2 text-sm text-brand-300">
            <span className="h-2 w-2 animate-pulse-soft rounded-full bg-brand-400" />
            Real-time synchronized viewing
          </div>

          {/* Heading */}
          <h1 className="mb-6 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
            Your Friends. Your Movies.{' '}
            <span className="gradient-text">One Shared Experience.</span>
          </h1>

          {/* Description */}
          <p className="mx-auto mb-10 max-w-2xl text-lg text-surface-300 sm:text-xl">
            Watch movies and videos together, no matter how far apart you are. Play, pause,
            and seek in perfect sync — with chat and reactions built right in.
          </p>

          {/* CTAs */}
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Link href="/register" className="btn-primary px-8 py-4 text-base">
              Start Watching
            </Link>
            <Link href="/join" className="btn-secondary px-8 py-4 text-base">
              Join a Room
            </Link>
          </div>
        </div>

        {/* ─── Feature Cards ─── */}
        <section className="mx-auto mt-24 grid max-w-5xl gap-6 px-4 sm:grid-cols-2 lg:grid-cols-3">
          <FeatureCard
            icon="🎬"
            title="Watch Anything"
            description="YouTube, MP4, HLS – paste any supported link and it plays for everyone instantly."
          />
          <FeatureCard
            icon="⚡"
            title="Perfect Sync"
            description="Play, pause, seek – every action is synchronized across all viewers in real time."
          />
          <FeatureCard
            icon="💬"
            title="Chat & React"
            description="Talk, share reactions, and see who's online — all without leaving the room."
          />
          <FeatureCard
            icon="🔒"
            title="Private Rooms"
            description="Create invite-only rooms with link sharing. Lock rooms when everyone's in."
          />
          <FeatureCard
            icon="📱"
            title="Any Device"
            description="Desktop, tablet, or phone — the experience adapts to your screen."
          />
          <FeatureCard
            icon="🚀"
            title="Zero Install"
            description="No apps, no extensions. Open the link and start watching together."
          />
        </section>

        {/* ─── How It Works ─── */}
        <section className="mx-auto mt-24 max-w-4xl px-4 pb-24">
          <h2 className="mb-12 text-center text-3xl font-bold">How It Works</h2>
          <div className="grid gap-8 sm:grid-cols-3">
            <Step number={1} title="Create a Room" description="Give it a name and share the invite link." />
            <Step number={2} title="Invite Friends" description="Anyone with the link can join instantly." />
            <Step number={3} title="Watch Together" description="Paste a video URL and press play. Everyone sees the same thing." />
          </div>
        </section>
      </main>

      {/* ─── Footer ─── */}
      <footer className="border-t border-surface-700/50 bg-surface-900/80 py-8">
        <div className="mx-auto max-w-7xl px-4 text-center text-sm text-surface-400">
          <p>© {new Date().getFullYear()} WatchTogether. Built with ❤️ for shared experiences.</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <div className="card group transition-all duration-300 hover:border-brand-500/50 hover:shadow-brand-500/5">
      <div className="mb-4 text-3xl">{icon}</div>
      <h3 className="mb-2 text-lg font-semibold text-white">{title}</h3>
      <p className="text-sm text-surface-300">{description}</p>
    </div>
  );
}

function Step({ number, title, description }: { number: number; title: string; description: string }) {
  return (
    <div className="text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-500/20 text-lg font-bold text-brand-400">
        {number}
      </div>
      <h3 className="mb-2 font-semibold text-white">{title}</h3>
      <p className="text-sm text-surface-300">{description}</p>
    </div>
  );
}

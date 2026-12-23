import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Delete Account — CraftAI Studio',
  description: 'How to delete your CraftAI Studio account and associated data.',
};

export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen bg-[#0B0B14] text-zinc-100 px-6 py-12">
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="space-y-2 border-b border-white/10 pb-6">
          <Link href="/" className="text-sm text-purple-400 hover:text-purple-300">
            ← CraftAI Studio
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Delete Your CraftAI Studio Account
          </h1>
          <p className="text-sm text-zinc-400">
            Aeologic Technologies Pvt Ltd · Support:{' '}
            <a href="mailto:virander@aeologic.com" className="text-purple-400 underline">
              virander@aeologic.com
            </a>
          </p>
        </header>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-3 text-sm text-zinc-300">
          <h2 className="text-lg font-semibold text-white">Option 1: Delete Directly Inside the App (Instant)</h2>
          <ol className="list-decimal space-y-2 pl-5">
            <li>Open the <strong className="text-white">CraftAI Studio</strong> mobile app and sign in.</li>
            <li>Tap your <strong className="text-white">Profile</strong> avatar in the top-right corner.</li>
            <li>Tap <strong className="text-white">Delete Account</strong> below the Sign Out button.</li>
            <li>Confirm deletion — your account and associated data are removed immediately.</li>
          </ol>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-3 text-sm text-zinc-300">
          <h2 className="text-lg font-semibold text-white">Option 2: Request Deletion via Email (If App Is Uninstalled)</h2>
          <p>
            If you have uninstalled the app or cannot sign in, send an email to{' '}
            <a
              href="mailto:virander@aeologic.com?subject=CraftAI%20Studio%20Account%20Deletion%20Request"
              className="text-purple-400 underline"
            >
              virander@aeologic.com
            </a>{' '}
            from your registered email address with the subject{' '}
            <strong className="text-white">&ldquo;CraftAI Studio Account Deletion Request&rdquo;</strong>.
            We will process your request within 7 business days.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-zinc-300">
          <h2 className="text-lg font-semibold text-white">What Data Is Deleted</h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Your authentication account (email address, user ID, and display name).</li>
            <li>Your Cloud Library creations, saved collections, and character profiles.</li>
            <li>Your wallet balance and remaining credits.</li>
          </ul>
          <p className="text-xs text-zinc-400 pt-2">
            Note: Anonymized billing/audit records required for legal or fraud-prevention
            compliance may be retained without personal identifiers.
          </p>
        </section>
      </div>
    </main>
  );
}

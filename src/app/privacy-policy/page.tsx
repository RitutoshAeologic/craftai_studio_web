import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy — CraftAI Studio',
  description: 'Privacy Policy for CraftAI Studio by Aeologic Technologies Pvt Ltd.',
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#0B0B14] text-zinc-100 px-6 py-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-2 border-b border-white/10 pb-6">
          <Link href="/" className="text-sm text-purple-400 hover:text-purple-300">
            ← CraftAI Studio
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-white">Privacy Policy</h1>
          <p className="text-sm text-zinc-400">
            Effective Date: December 18, 2026 · Aeologic Technologies Pvt Ltd
          </p>
        </header>

        <section className="space-y-3 text-sm leading-relaxed text-zinc-300">
          <p>
            Aeologic Technologies Pvt Ltd (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) operates the
            CraftAI Studio mobile and web applications. This Privacy Policy explains how we collect,
            use, store, and protect your information when you use CraftAI Studio.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-zinc-300">
          <h2 className="text-lg font-semibold text-white">1. Information We Collect</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-white">Account Information:</strong> Email address and
              optional display name used to authenticate your account, manage credits, and sync
              your library and collections.
            </li>
            <li>
              <strong className="text-white">User Content:</strong> Text prompts, creative
              settings, reference photos you capture or select for AI editing, and generated
              artwork saved in your Cloud Library.
            </li>
            <li>
              <strong className="text-white">Device Permissions:</strong> Camera (to capture
              reference photos), Photo Library (to upload reference images and save creations), and
              Microphone (optional voice-to-prompt input).
            </li>
            <li>
              <strong className="text-white">Technical &amp; Usage Logs:</strong> Basic diagnostic
              and AI generation usage logs (model, resolution, status) to ensure reliability and
              accurate credit settlement or refunds.
            </li>
          </ul>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-zinc-300">
          <h2 className="text-lg font-semibold text-white">2. How We Use Your Information</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>Provide and operate AI image generation, photo editing, and poster tools.</li>
            <li>Authenticate your account and send verification or password-reset emails.</li>
            <li>Sync your creations, collections, wallet credits, and language preferences.</li>
            <li>Enforce content safety, moderation, and abuse prevention.</li>
          </ul>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-zinc-300">
          <h2 className="text-lg font-semibold text-white">3. Third-Party Infrastructure</h2>
          <p>
            We use trusted cloud infrastructure and AI model providers (including Supabase for
            authentication, database, and media storage, and configured AI gateways for prompt
            enhancement and image generation). We do not sell your personal data or photos to
            third parties.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-zinc-300">
          <h2 className="text-lg font-semibold text-white">4. Data Retention &amp; Account Deletion</h2>
          <p>
            You can delete individual creations, collections, or your entire account directly inside
            the CraftAI Studio app from <strong className="text-white">Profile → Delete Account</strong>.
            You may also request deletion anytime via our{' '}
            <Link href="/delete-account" className="text-purple-400 underline hover:text-purple-300">
              Account Deletion page
            </Link>{' '}
            or by emailing{' '}
            <a href="mailto:virander@aeologic.com" className="text-purple-400 underline">
              virander@aeologic.com
            </a>
            .
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-zinc-300">
          <h2 className="text-lg font-semibold text-white">5. Children&apos;s Privacy</h2>
          <p>
            CraftAI Studio is not intended for children under the age of 13. We do not knowingly
            collect personal information from children under 13.
          </p>
        </section>

        <section className="space-y-2 border-t border-white/10 pt-6 text-sm text-zinc-300">
          <h2 className="text-lg font-semibold text-white">6. Contact Us</h2>
          <p>
            Aeologic Technologies Pvt Ltd · Email:{' '}
            <a href="mailto:virander@aeologic.com" className="text-purple-400 underline">
              virander@aeologic.com
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';

// Public privacy notice for Ironmark's Meta app (Ad Campaign Automator), which serves the Social Publisher
// (facebook-poster) and Ironmark's ad campaign automation. Required for Meta App Review / Platform Terms.

export const metadata: Metadata = {
  title: 'Privacy Notice – Ironmark Meta App (Ad Campaign Automator) and Social Publisher',
  description: "How Ironmark's Meta app and Social Publisher use Facebook, Instagram, LinkedIn and X data.",
};

const LAST_UPDATED = 'November 30, 2026';
const CONTACT_EMAIL = 'websupport@ironmarkusa.com';

export default function PrivacyPage() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-12 text-gray-800">
      <h1 className="text-3xl font-bold text-gray-900">Privacy Notice – Ironmark Meta App (Ad Campaign Automator) and Social Publisher</h1>
      <p className="mt-2 text-sm text-gray-500">Last updated: {LAST_UPDATED}</p>

      <section className="mt-8 space-y-3">
        <p>
          Ironmark, LLC (&ldquo;Ironmark&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) is a marketing agency. Our Meta app, <strong>Ad Campaign
          Automator</strong> (&ldquo;the app&rdquo;), is used only by Ironmark staff, through two internal tools:
        </p>
        <ul className="list-disc pl-6 space-y-1">
          <li><strong>The Ironmark Social Publisher</strong> (&ldquo;the Publisher&rdquo;), which our team uses to plan, approve, publish and
            measure social media posts for Ironmark and for clients who have authorized Ironmark to manage their pages and accounts.</li>
          <li><strong>Ironmark&apos;s ad campaign automation</strong>, which our team uses to build, manage and report on Meta advertising for
            clients whose ad accounts and Pages are managed in Ironmark&apos;s Business portfolios.</li>
        </ul>
        <p>
          This notice explains what data the app and these tools access from Facebook, Instagram, LinkedIn and X, and how we use it. For
          everything else, Ironmark&apos;s{' '}
          <a href="https://www.ironmarkusa.com/privacy-policy" className="text-blue-700 underline" target="_blank" rel="noopener noreferrer">company privacy policy</a>{' '}
          applies. If the two differ about data we receive from these platforms, this notice applies.
        </p>
      </section>

      <h2 className="mt-10 text-xl font-semibold text-gray-900">Who uses the Publisher</h2>
      <ul className="mt-3 list-disc pl-6 space-y-1">
        <li>Ironmark employees with a Publisher account, who sign in with their work email.</li>
        <li>Client reviewers, who receive a private review link by email to approve draft posts. They do not create an account.</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-gray-900">Data we access from the platforms, and why</h2>
      <div className="mt-3 space-y-4">
        <div>
          <h3 className="font-semibold">When someone connects their Facebook account</h3>
          <ul className="mt-1 list-disc pl-6 space-y-1">
            <li><strong>The list of Facebook Pages they manage</strong> (page IDs and names). Used to connect those pages and to show each
              person only the pages they manage.</li>
            <li><strong>Page access tokens</strong> for those pages and their linked Instagram professional accounts. Used to publish posts,
              read post and page statistics, and show and reply to comments and messages, on behalf of the page.</li>
            <li><strong>A login token for their own Facebook account</strong>, used once a day only to re-check which pages they still manage.</li>
          </ul>
        </div>
        <div>
          <h3 className="font-semibold">To publish and manage posts</h3>
          <ul className="mt-1 list-disc pl-6 space-y-1">
            <li>The text, images, videos and links our team writes, and the IDs Facebook, Instagram, LinkedIn or X return for each published post.</li>
            <li>The connected Instagram account&apos;s ID and username, LinkedIn company page ID and name, and X account ID and username.</li>
          </ul>
        </div>
        <div>
          <h3 className="font-semibold">To measure performance</h3>
          <ul className="mt-1 list-disc pl-6 space-y-1">
            <li>Aggregate statistics for posts on connected pages and accounts (views, reach, reactions or likes, comments, shares, saves,
              clicks, video views), each post&apos;s public caption excerpt and link, and daily follower counts.</li>
            <li>We do not collect demographic or personal information about the people who view or engage with posts.</li>
          </ul>
        </div>
        <div>
          <h3 className="font-semibold">Inbox (comments and messages)</h3>
          <ul className="mt-1 list-disc pl-6 space-y-1">
            <li>Comments and direct messages on connected pages are read live from Facebook and Instagram when our team opens the Inbox,
              so they can be answered. <strong>We do not store comment or message content.</strong> We only store which items a team member
              marked as handled, and who handled them.</li>
          </ul>
        </div>
      </div>

      <h2 className="mt-10 text-xl font-semibold text-gray-900">Ad accounts and campaign automation</h2>
      <div className="mt-3 space-y-4">
        <p>
          For ad accounts and Pages held in or shared with Ironmark&apos;s Business portfolios, the app acts through a system user. It can
          reach only the ad accounts and Pages assigned to that system user.
        </p>
        <div>
          <h3 className="font-semibold">What the app reads</h3>
          <ul className="mt-1 list-disc pl-6 space-y-1">
            <li>Which ad accounts and Pages our Business portfolios hold and which are assigned to the app.</li>
            <li>Campaign, ad set and ad settings: names, status, budgets, schedules, targeting settings and the creative used.</li>
            <li>Aggregate performance statistics: spend, impressions, reach, clicks, video views, numbers of leads and cost per result.</li>
            <li><strong>The app does not access lead form submissions or the contact details of people who respond to ads.</strong> It reads
              only the number of leads.</li>
          </ul>
        </div>
        <div>
          <h3 className="font-semibold">What the app changes</h3>
          <ul className="mt-1 list-disc pl-6 space-y-1">
            <li>It creates and edits campaigns, ad sets and ads, their budgets and schedules, and adds performance labels to campaign names.</li>
            <li>For new lead campaigns, it creates the lead form on the client&apos;s Page and reads the Page&apos;s list of lead forms (form names
              and settings). It does not read the answers people submit.</li>
            <li>Changes that affect ad delivery are first prepared as a dry run, which an Ironmark team member reviews and approves before
              the change is made.</li>
            <li>It may pause a campaign automatically when the client&apos;s budget for the month has been spent.</li>
          </ul>
        </div>
      </div>

      <h2 className="mt-10 text-xl font-semibold text-gray-900">How we use this data</h2>
      <ul className="mt-3 list-disc pl-6 space-y-1">
        <li>Only to provide our services to Ironmark and the clients we serve: publishing, approvals, scheduling, the inbox, link in bio
          pages, running and optimizing the client&apos;s advertising, and performance reporting.</li>
        <li>We share reports about a client&apos;s pages and advertising with that client.</li>
        <li><strong>We do not sell data obtained from Facebook, Instagram, LinkedIn or X, and we do not use it for advertising or to build
          profiles of individuals.</strong></li>
        <li>We do not share this data with third parties, except the service providers that host and run our tools on our behalf
          (Vercel for hosting, Supabase for the database, Hetzner for our automation server), under contracts that restrict their use of
          it, or where required by law.</li>
        <li>Aggregate ad performance data (not personal data) may be analyzed with AI tools from providers such as Anthropic and OpenAI, to
          produce internal reports and recommendations. The Publisher does not use post, comment or message data with AI tools today; if
          that changes, we will update this notice before it does.</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-gray-900">Storage and security</h2>
      <ul className="mt-3 list-disc pl-6 space-y-1">
        <li>Access tokens are encrypted (AES-256-GCM) before they are stored. The encryption key is held separately from the database.</li>
        <li>The database is only accessible to the Publisher&apos;s servers. It is not reachable with public credentials, and staff
          access is limited to authorized people.</li>
        <li>The app&apos;s system user token is kept in our automation server&apos;s encrypted credential store, not in the Publisher&apos;s
          database.</li>
        <li>Data is stored in the United States.</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-gray-900">How long we keep data</h2>
      <ul className="mt-3 list-disc pl-6 space-y-1">
        <li>Access tokens: until the page or account is disconnected, the token expires, or the person&apos;s access is removed.</li>
        <li>The list of pages a person manages: re-checked daily, and removed if their Facebook login expires or is revoked.</li>
        <li>Posts and their statistics: for as long as needed to provide the service to Ironmark and the client the page belongs to.
          They are deleted on request (see below) or when the client relationship ends.</li>
        <li>Ad performance history: for as long as we manage the client&apos;s advertising. It is deleted on request, or within 90 days
          after the client relationship ends.</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-gray-900">Your choices and deletion</h2>
      <p className="mt-3">
        You can disconnect a page or account at any time, or remove the app in your Facebook settings. To ask us to delete data we hold
        about you or your page, see our{' '}
        <Link href="/data-deletion" className="text-blue-700 underline">data deletion instructions</Link> or email{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="text-blue-700 underline">{CONTACT_EMAIL}</a>.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-gray-900">Children</h2>
      <p className="mt-3">The app and our tools are business tools for Ironmark staff and clients. They are not directed to children.</p>

      <h2 className="mt-10 text-xl font-semibold text-gray-900">Changes</h2>
      <p className="mt-3">We will update this notice if our use of platform data changes, and change the date above.</p>

      <h2 className="mt-10 text-xl font-semibold text-gray-900">Contact</h2>
      <p className="mt-3">
        Ironmark, LLC – Attn: Data Protection Officer, 9040 Junction Drive, Annapolis Junction, MD 20701 ·{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="text-blue-700 underline">{CONTACT_EMAIL}</a> · 888-775-3737
      </p>
    </main>
  );
}

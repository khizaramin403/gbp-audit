import { useAccount } from "@/auth/context";
import { PageShell } from "@/components/layout/PageShell";
import { usePageTitle } from "@/hooks/usePageTitle";

function Section({ title, children }) {
  return (
    <section>
      <h2 className="text-xl font-extrabold">{title}</h2>
      <div className="mt-2 space-y-3 leading-relaxed text-ink/85">{children}</div>
    </section>
  );
}

// Keep this in step with what the backend really does: usage_limits.py and saved_audits.py.
export default function PrivacyPage() {
  const { enabled } = useAccount();
  usePageTitle("Privacy");

  return (
    <PageShell title="Privacy" intro="What this site does with the details you enter." className="max-w-2xl space-y-8">
      <Section title="What you type in the form">
        <p>
          The score is worked out on our server. The business name, category, city, score and weak areas are then sent to
          an AI provider, which writes the advice. Do not enter private or confidential information.
        </p>
        <p>Your browser keeps the form values until you close the tab, so you do not lose them when the page reloads.</p>
      </Section>
      <Section title="Without an account">
        <p>We do not save your audits. Download the PDF if you want to keep one.</p>
        <p>
          To limit how many free audits each visitor runs, we count them per day. The count is stored with a scrambled
          code made from your IP address, not the address itself, and is cleared after about a week.
        </p>
      </Section>
      {enabled && (
        <Section title="With an account">
          <p>
            Sign-in is handled by Clerk, which stores your email address and sets the cookies needed to keep you signed
            in. We store your Clerk user ID with the audits you run.
          </p>
          <p>
            You can delete one audit or all of them in My audits. Deleting your account does not remove saved audits, so
            delete those first.
          </p>
        </Section>
      )}
      <Section title="Services that run this site">
        <p>
          The site is hosted on Vercel and its database on Neon. Fonts load from Fontshare. Like any web server, these
          services see your IP address when your browser contacts them.
        </p>
        <p>We do not use advertising or analytics trackers.</p>
      </Section>
    </PageShell>
  );
}

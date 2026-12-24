import { Link, NavLink } from "react-router";
import { AccountMenu } from "@/auth/account";
import { useAccount } from "@/auth/context";
import { Brand } from "@/components/layout/Brand";
import { useAuditSession } from "@/session/AuditSession";

export function TopBar() {
  const { enabled } = useAccount();
  const { startNew } = useAuditSession();

  return (
    <div className="flex min-h-10 items-center justify-between gap-4">
      <Link to="/" onClick={startNew} aria-label="GBP Audit, start page" className="rounded-md">
        <Brand />
      </Link>
      {enabled && (
        <nav aria-label="Main" className="flex items-center gap-4 sm:gap-6">
          <NavLink to="/audits" className="rounded-md text-[0.9375rem] font-medium text-panel-muted transition-colors hover:text-white aria-[current=page]:text-white">
            My audits
          </NavLink>
          <AccountMenu />
        </nav>
      )}
    </div>
  );
}

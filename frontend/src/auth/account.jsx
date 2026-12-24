import { ClerkAccountProvider, SignIn, UserMenu } from "@/auth/clerk";
import { useAccount } from "@/auth/context";

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

export function AccountProvider({ children }) {
  if (!PUBLISHABLE_KEY) return children;
  return <ClerkAccountProvider publishableKey={PUBLISHABLE_KEY}>{children}</ClerkAccountProvider>;
}

/** Sign-in button or avatar for the top bar. */
export function AccountMenu() {
  const { enabled, isLoaded, isSignedIn } = useAccount();
  if (!enabled) return null;
  // Keeps its size while loading, so the bar does not jump
  return (
    <div className="flex h-10 min-w-20 items-center justify-end">
      {isLoaded && (isSignedIn ? <UserMenu /> : <SignIn variant="ghostDark" />)}
    </div>
  );
}

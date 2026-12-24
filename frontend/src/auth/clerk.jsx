// The only file that talks to Clerk. The rest of the app uses auth/account.jsx.
import { ClerkProvider, SignInButton, UserButton, useAuth } from "@clerk/react";
import { AccountContext } from "@/auth/context";
import { Button } from "@/components/ui/Button";

const APPEARANCE = { variables: { colorPrimary: "#0d6b80", borderRadius: "0.6rem" } };

function Bridge({ children }) {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const account = {
    enabled: true,
    isLoaded,
    isSignedIn: Boolean(isSignedIn),
    userId,
    // Clerk's getToken waits for Clerk to load, so guests must never call it: an ad blocker could stop their audit
    getToken: isSignedIn ? getToken : null,
  };
  return (
    <AccountContext value={account}>
      {children}
    </AccountContext>
  );
}

export function ClerkAccountProvider({ publishableKey, children }) {
  return (
    <ClerkProvider publishableKey={publishableKey} afterSignOutUrl="/" appearance={APPEARANCE}>
      <Bridge>{children}</Bridge>
    </ClerkProvider>
  );
}

export function SignIn(props) {
  return (
    <SignInButton mode="modal">
      <Button {...props}>Sign in</Button>
    </SignInButton>
  );
}

export function UserMenu() {
  return <UserButton />;
}

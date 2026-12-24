import { createContext, useContext } from "react";

// Without a Clerk key the site runs in guest mode: no login buttons, no saved audits.
export const GUEST = { enabled: false, isLoaded: true, isSignedIn: false, userId: null, getToken: null };

export const AccountContext = createContext(GUEST);

export const useAccount = () => useContext(AccountContext);

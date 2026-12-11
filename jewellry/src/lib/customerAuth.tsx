import { ClerkProvider, useAuth, useClerk } from "@clerk/nextjs";
import { createContext, useContext, type ReactNode } from "react";

const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

type CustomerAuth = {
  enabled: boolean;
  ready: boolean;
  signedIn: boolean;
  userId: string | null;
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
};

const CustomerContext = createContext<CustomerAuth>({
  enabled: false, ready: true, signedIn: false, userId: null,
  getToken: async () => null, signOut: async () => {},
});

function ClerkCustomer({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const clerk = useClerk();
  return (
    <CustomerContext.Provider value={{
      enabled: true, ready: isLoaded, signedIn: isSignedIn === true, userId: userId ?? null, getToken,
      signOut: () => clerk.signOut({ redirectUrl: "/" }),
    }}>
      {children}
    </CustomerContext.Provider>
  );
}

const appearance = {
  variables: {
    colorPrimary: "#70232d",
    colorBackground: "#fffdf9",
    colorForeground: "#301a1b",
    borderRadius: "0.65rem",
  },
};

export function CustomerProvider({ children }: { children: ReactNode }) {
  if (!publishableKey) return <>{children}</>;
  return (
    <ClerkProvider publishableKey={publishableKey} signInUrl="/sign-in" signUpUrl="/sign-up" appearance={appearance}>
      <ClerkCustomer>{children}</ClerkCustomer>
    </ClerkProvider>
  );
}

export function useCustomer() {
  return useContext(CustomerContext);
}

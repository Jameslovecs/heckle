import { useEffect, useSyncExternalStore } from "react";
import type { User } from "firebase/auth";
import { api, connectGuestPosts, setAccountTokenProvider } from "./client";
import type { AccountProfile } from "./account-types";

type Service = {
  auth: import("firebase/auth").Auth;
  sdk: typeof import("firebase/auth");
};
type AccountState = {
  ready: boolean;
  configured: boolean;
  user: User | null;
  profile: AccountProfile | null;
  error: string;
};
let state: AccountState = {
  ready: false,
  configured: false,
  user: null,
  profile: null,
  error: "",
};
const listeners = new Set<() => void>();
function publish(change: Partial<AccountState>) {
  state = { ...state, ...change };
  listeners.forEach((fn) => fn());
}
let servicePromise: Promise<Service | null> | undefined;
function service() {
  return (servicePromise ??= (async () => {
    const config = await api.authConfig();
    if (!config.configured || !config.firebase) {
      publish({ ready: true, configured: false });
      return null;
    }
    const [{ initializeApp }, sdk] = await Promise.all([
      import("firebase/app"),
      import("firebase/auth"),
    ]);
    const auth = sdk.getAuth(initializeApp(config.firebase, "heckle"));
    auth.languageCode = "en";
    if (
      config.emulator &&
      ["localhost", "127.0.0.1"].includes(location.hostname)
    )
      sdk.connectAuthEmulator(auth, "http://127.0.0.1:9099", {
        disableWarnings: true,
      });
    await auth.authStateReady();
    publish({ configured: true, ready: true, user: auth.currentUser });
    sdk.onIdTokenChanged(auth, (user) => {
      publish({
        user,
        profile: user?.uid === state.user?.uid ? state.profile : null,
        error: "",
      });
      if (user)
        void refreshAccount().catch((e) => publish({ error: authMessage(e) }));
    });
    return { auth, sdk };
  })().catch((e) => {
    publish({ ready: true, error: authMessage(e) });
    throw e;
  }));
}
setAccountTokenProvider(async (force) => {
  const s = await service();
  return s?.auth.currentUser?.getIdToken(force) ?? null;
});
const snapshot = () => state;
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export function useAccount() {
  const value = useSyncExternalStore(subscribe, snapshot);
  useEffect(() => {
    void service().catch(() => {});
  }, []);
  return value;
}
async function required() {
  const s = await service();
  if (!s)
    throw new Error(
      "Account sign-in is being set up. Please try again shortly.",
    );
  return s;
}
let profileRequest = 0;
export async function refreshAccount() {
  const request = ++profileRequest;
  const s = await required(),
    user = s.auth.currentUser;
  if (!user) {
    publish({ user: null, profile: null });
    return;
  }
  const { profile } = await api.account();
  if (s.auth.currentUser?.uid === user.uid && request === profileRequest)
    publish({ user, profile, error: "" });
  return profile;
}
export async function saveCompany(company: string) {
  ++profileRequest;
  const { profile } = await api.company(company);
  publish({ profile, error: "" });
  return profile;
}
export async function signInEmail(
  email: string,
  password: string,
  create: boolean,
) {
  const { auth, sdk } = await required();
  return (
    create ? sdk.createUserWithEmailAndPassword : sdk.signInWithEmailAndPassword
  )(auth, email.trim(), password);
}
export async function signInGoogle() {
  const { auth, sdk } = await required();
  const provider = new sdk.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return sdk.signInWithPopup(auth, provider);
}
export async function finishSignIn(connect: boolean, company?: string) {
  const profile = await refreshAccount();
  if (company && !profile?.company) await saveCompany(company);
  if (connect) await connectGuestPosts();
}
export async function logOut() {
  const { auth, sdk } = await required();
  await sdk.signOut(auth);
  publish({ user: null, profile: null, error: "" });
}
export async function passwordReset(email: string) {
  const { auth, sdk } = await required();
  try {
    await sdk.sendPasswordResetEmail(auth, email.trim(), {
      url: location.origin + location.pathname,
    });
  } catch (e) {
    if ((e as { code?: string }).code !== "auth/user-not-found") throw e;
  }
}
export async function sendVerification() {
  const { auth, sdk } = await required();
  if (!auth.currentUser) throw new Error("Sign in first.");
  await sdk.sendEmailVerification(auth.currentUser, {
    url: location.origin + location.pathname,
  });
}
export async function checkVerification() {
  const { auth, sdk } = await required();
  if (!auth.currentUser) return;
  await sdk.reload(auth.currentUser);
  await auth.currentUser.getIdToken(true);
  publish({ user: auth.currentUser });
  return auth.currentUser.emailVerified;
}
export function authMessage(error: unknown) {
  const code = (error as { code?: string })?.code;
  const messages: Record<string, string> = {
    "auth/invalid-credential":
      "That email and password didn’t match. Try again or reset your password.",
    "auth/wrong-password":
      "That email and password didn’t match. Try again or reset your password.",
    "auth/user-not-found":
      "That email and password didn’t match. Try again or reset your password.",
    "auth/email-already-in-use":
      "There’s already an account with that email. Log in or use Continue with Google.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/weak-password": "Use a password with at least 10 characters.",
    "auth/password-does-not-meet-requirements":
      "Use a password with at least 10 characters.",
    "auth/too-many-requests":
      "Too many attempts. Take a short break and try again.",
    "auth/network-request-failed":
      "Couldn’t reach sign-in. Check your connection and try again.",
    "auth/popup-blocked":
      "Allow pop-ups for Heckle, then try Google again. You can also use email.",
    "auth/popup-closed-by-user":
      "Google sign-in was closed. You can try again when you’re ready.",
    "auth/cancelled-popup-request":
      "Another sign-in window is open. Finish that one first.",
    "auth/unauthorized-domain":
      "Google sign-in isn’t available on this address yet. Please open the main Heckle website.",
    "auth/operation-not-allowed":
      "This sign-in method is temporarily unavailable. Please try again later.",
    "auth/user-disabled": "This account is currently disabled.",
    "auth/account-exists-with-different-credential":
      "Sign in with your original method first. This email already has an account.",
    "auth/web-storage-unsupported":
      "Allow browser storage to stay signed in, or try another browser.",
  };
  return (
    (code && messages[code]) ||
    (error instanceof Error
      ? error.message
      : "Couldn’t sign in. Please try again.")
  );
}

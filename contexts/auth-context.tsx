import { useRouter } from "expo-router";
import type { User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  validateAuthSession,
  type Profile,
} from "@/services/auth";
import { supabase } from "@/services/supabase";

type AuthContextValue = {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  requireAuth: (onReady: () => void | Promise<void>) => void;
  runPendingAction: () => Promise<void>;
  setProfile: (profile: Profile | null) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const pendingActionRef = useRef<(() => void | Promise<void>) | null>(null);

  const refreshProfile = useCallback(async () => {
    try {
      const { user: nextUser, profile: nextProfile } = await validateAuthSession();
      setUser(nextUser);
      setProfile(nextProfile);
    } catch (e) {
      console.warn("refreshProfile failed:", e);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const applyAuthState = async () => {
      const { user: nextUser, profile: nextProfile } = await validateAuthSession();
      if (!mounted) {
        return;
      }
      setUser(nextUser);
      setProfile(nextProfile);
    };

    void (async () => {
      try {
        await applyAuthState();
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();

    const { data: subscription } = supabase.auth.onAuthStateChange(() => {
      void applyAuthState();
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const runPendingAction = useCallback(async () => {
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    if (action) {
      await Promise.resolve(action());
    }
  }, []);

  const requireAuth = useCallback(
    (onReady: () => void | Promise<void>) => {
      pendingActionRef.current = onReady;

      if (!user) {
        router.push({
          pathname: "/auth",
          params: { mode: "signin" },
        });
        return;
      }

      if (!profile?.username) {
        router.push("/setup-username");
        return;
      }

      void Promise.resolve(onReady());
      pendingActionRef.current = null;
    },
    [user, profile?.username, router]
  );

  const value: AuthContextValue = {
    user,
    profile,
    loading,
    refreshProfile,
    requireAuth,
    runPendingAction,
    setProfile,
  };

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}

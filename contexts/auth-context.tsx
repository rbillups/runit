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
  getAuthSession,
  getCurrentProfile,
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
    if (!user) {
      setProfile(null);
      return;
    }
    try {
      const next = await getCurrentProfile();
      setProfile(next);
    } catch (e) {
      console.warn("refreshProfile failed:", e);
    }
  }, [user]);

  useEffect(() => {
    let mounted = true;

    void (async () => {
      try {
        const session = await getAuthSession();
        const currentUser = session?.user ?? null;
        if (!mounted) {
          return;
        }
        setUser(currentUser);
        if (currentUser) {
          const currentProfile = await getCurrentProfile();
          if (mounted) {
            setProfile(currentProfile);
          }
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const nextUser = session?.user ?? null;
        setUser(nextUser);
        if (!nextUser) {
          setProfile(null);
          return;
        }
        void getCurrentProfile()
          .then((nextProfile) => {
            setProfile(nextProfile);
          })
          .catch((e) => {
            console.warn("onAuthStateChange profile load failed:", e);
          });
      }
    );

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

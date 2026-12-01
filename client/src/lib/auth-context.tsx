import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";
import { cleanupPushSubscriptionOnLogout } from "@/lib/push-notifications";
import { clearOfflineData } from "@/lib/offline-queue";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  lastAuthEvent: AuthChangeEvent | null;
  profile: { id: string; full_name: string; email: string; role: "manager" | "coordinator" | "member"; mess_id: string | null; picture_url: string | null; notification_preferences: Record<string, unknown> | null; reminder_time: string } | null;
  profileLoading: boolean;
  profileError: string | null;
  canManageMembers: boolean;
  canManageRoles: boolean;
  canOperateMeals: boolean;
  canManageExpenses: boolean;
  canManageDeposits: boolean;
  canManageCycles: boolean;
  canManageMess: boolean;
  signOut: () => Promise<void>;
  signOutAllDevices: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const REMOTE_SESSION_CHECK_INTERVAL_MS = 5 * 60 * 1000;

function clearUserBrowserData(userId: string) {
  try {
    localStorage.removeItem(`mealtrack-profile-${userId}`);
    localStorage.removeItem("mealtrack:last-shared-meal-code");

    for (let index = localStorage.length - 1; index >= 0; index -= 1) {
      const key = localStorage.key(index);
      if (key?.startsWith("mealtrack:shared-cache:") || key?.startsWith("mealtrack-dismissed-notice-")) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // Storage may be unavailable in private browsing or when quota access fails.
  }

  try {
    window.sessionStorage.removeItem(`mealtrack:notification-onboarding-dismissed:${userId}`);
    window.sessionStorage.removeItem("mealtrack:switch-shared-meal-code");
  } catch {
    // Keep logout available when session storage is unavailable.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastAuthEvent, setLastAuthEvent] = useState<AuthChangeEvent | null>(
    null,
  );
  const [profile, setProfile] = useState<AuthContextValue["profile"]>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const profileUserId = session?.user?.id;

  useEffect(() => {
    let active = true;

    const loadSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!active) {
        return;
      }

      if (error) {
        console.error("Error loading auth session:", error);
      }

      const sessionUser = data.session?.user;
      if (sessionUser) {
        const cacheKey = `mealtrack-profile-${sessionUser.id}`;
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (parsed && typeof parsed === "object") {
              setProfile(parsed);
              setProfileLoading(false);
            }
          } catch {
            /* ignore */
          }
        }
      }

      setSession(data.session ?? null);
      setLoading(false);
    };

    void loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) {
        return;
      }

      setLastAuthEvent(event);
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const fetchProfile = useCallback(async (showLoading = true) => {
    if (!profileUserId) return;
    if (showLoading) setProfileLoading(true);
    setProfileError(null);
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, email, role, mess_id, picture_url, notification_preferences, reminder_time")
      .eq("id", profileUserId)
      .maybeSingle();
    if (error) {
      console.error("Error loading profile:", error);
      setProfileError("We couldn't load your profile. Check your connection and try again.");
    } else if (!data) {
      setProfileError("Your profile could not be found. Try again or sign out and sign in again.");
      setProfile(null);
    }
    if (data) {
      setProfile(data as AuthContextValue["profile"]);
      try {
        localStorage.setItem(`mealtrack-profile-${profileUserId}`, JSON.stringify(data));
      } catch {
        /* ignore */
      }
    }
    if (showLoading) setProfileLoading(false);
  }, [profileUserId]);

  useEffect(() => {
    let active = true;
    if (!session?.user) {
      setProfile(null);
      setProfileError(null);
      setProfileLoading(false);
      return;
    }

    const cacheKey = `mealtrack-profile-${session.user.id}`;
    setProfileError(null);
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === "object") {
          setProfile(parsed);
          setProfileLoading(false);
        }
      } catch {
        setProfileLoading(true);
      }
    } else {
      setProfileLoading(true);
    }

    void supabase
      .from("profiles")
      .select("id, full_name, email, role, mess_id, picture_url, notification_preferences, reminder_time")
      .eq("id", session.user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error("Error loading profile:", error);
          if (!cached) {
            setProfile(null);
            setProfileError("We couldn't load your profile. Check your connection and try again.");
          }
        } else {
          setProfile(data as AuthContextValue["profile"]);
          if (!data) setProfileError("Your profile could not be found. Try again or sign out and sign in again.");
          if (data) {
            try {
              localStorage.setItem(cacheKey, JSON.stringify(data));
            } catch {
              /* ignore */
            }
          }
        }
        setProfileLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session?.user?.id]);

  useEffect(() => {
    if (!profileUserId) return;

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void fetchProfile(false);
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);

    const profileChannel = supabase
      .channel(`profile-state:${profileUserId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${profileUserId}` },
        () => void fetchProfile(false),
      )
      .subscribe();

    return () => {
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      void supabase.removeChannel(profileChannel);
    };
  }, [profileUserId, fetchProfile]);

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;

    let checking = false;
    const checkRemoteSession = async () => {
      if (checking || document.visibilityState !== "visible") return;
      checking = true;
      try {
        const { error } = await supabase.auth.getUser();
        const isRevokedSession = error?.name === "AuthSessionMissingError"
          || ("code" in (error ?? {}) && error?.code === "session_not_found");
        if (!isRevokedSession) return;

        try {
          await cleanupPushSubscriptionOnLogout(session?.access_token);
        } catch {
          // Session revocation should not depend on push cleanup.
        }
        try {
          await clearOfflineData();
        } catch {
          // Keep the revoked session signed out if local storage is unavailable.
        }
        clearUserBrowserData(userId);
      } finally {
        checking = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") void checkRemoteSession();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    const intervalId = window.setInterval(() => void checkRemoteSession(), REMOTE_SESSION_CHECK_INTERVAL_MS);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, [session?.access_token, session?.user?.id]);

  const isManager = profile?.role === "manager";
  const canOperate = isManager || profile?.role === "coordinator";

  const value: AuthContextValue = {
    session,
    user: session?.user ?? null,
    loading,
    lastAuthEvent,
    profile,
    profileLoading,
    profileError,
    canManageMembers: isManager,
    canManageRoles: isManager,
    canOperateMeals: canOperate,
    canManageExpenses: canOperate,
    canManageDeposits: canOperate,
    canManageCycles: isManager,
    canManageMess: isManager,
    signOut: async () => {
      const signedOutUserId = session?.user.id;
      try {
        await cleanupPushSubscriptionOnLogout(session?.access_token);
      } catch {
        // ignore push cleanup errors on logout
      }
      try {
        await clearOfflineData();
      } catch {
        // Keep logout available if IndexedDB is blocked or unavailable.
      }
      const { error } = await supabase.auth.signOut({ scope: "local" });

      if (error) {
        throw error;
      }
      if (signedOutUserId) clearUserBrowserData(signedOutUserId);
      try {
        await clearOfflineData();
      } catch {
        // A concurrent snapshot write must not survive a successful logout.
      }
    },
    signOutAllDevices: async () => {
      const signedOutUserId = session?.user.id;
      try {
        await cleanupPushSubscriptionOnLogout(session?.access_token);
      } catch {
        // ignore push cleanup failures
      }
      try {
        await clearOfflineData();
      } catch {
        // Storage may be unavailable in private browsing or under quota pressure.
      }
      const { error } = await supabase.auth.signOut({ scope: "global" });
      if (error) throw error;
      if (signedOutUserId) clearUserBrowserData(signedOutUserId);
    },
    refreshProfile: fetchProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}

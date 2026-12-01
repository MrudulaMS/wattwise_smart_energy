import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { AuthMode, ProfileData } from '../types/energy';
import { apiClient, configureApiAuth } from '../services/apiClient';
import {
  isSupabaseFrontendConfigured,
  supabaseClient,
} from '../services/supabaseClient';

const LOCAL_TOKEN_STORAGE_KEY = 'wattwise_local_token';

interface AuthContextValue {
  authMode: AuthMode;
  isLoadingSession: boolean;
  isAuthenticated: boolean;
  profile: ProfileData | null;
  sessionMessage: string | null;
  clearSessionMessage: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authMode, setAuthMode] = useState<AuthMode>(
    isSupabaseFrontendConfigured ? 'supabase' : 'local_dev'
  );
  const [token, setToken] = useState<string | null>(() =>
    isSupabaseFrontendConfigured ? null : localStorage.getItem(LOCAL_TOKEN_STORAGE_KEY)
  );
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);

  const tokenRef = useRef<string | null>(token);
  tokenRef.current = token;

  const handleUnauthorized = useCallback((message: string) => {
    setToken(null);
    setProfile(null);
    localStorage.removeItem(LOCAL_TOKEN_STORAGE_KEY);
    setSessionMessage(message);
    if (supabaseClient) {
      void supabaseClient.auth.signOut();
    }
  }, []);

  configureApiAuth(() => tokenRef.current, handleUnauthorized);

  const refreshProfile = useCallback(async () => {
    if (!tokenRef.current) {
      setProfile(null);
      return;
    }
    const fetched = await apiClient.getProfile();
    setProfile(fetched);
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const cfg = await apiClient.getPublicConfig();
        if (active) {
          setAuthMode(cfg.auth_mode);
        }
      } catch {
        // Keep initial mode if backend isn't reachable yet
      }

      if (supabaseClient) {
        const { data } = await supabaseClient.auth.getSession();
        const sessionToken = data.session?.access_token ?? null;
        tokenRef.current = sessionToken;
        if (active) {
          setToken(sessionToken);
        }
        if (sessionToken) {
          try {
            const p = await apiClient.getProfile();
            if (active) setProfile(p);
          } catch {
            if (active) {
              setToken(null);
              setProfile(null);
            }
          }
        }
        if (active) setIsLoadingSession(false);
      } else {
        const storedToken = localStorage.getItem(LOCAL_TOKEN_STORAGE_KEY);
        tokenRef.current = storedToken;
        if (storedToken) {
          try {
            const p = await apiClient.getProfile();
            if (active) {
              setToken(storedToken);
              setProfile(p);
            }
          } catch {
            localStorage.removeItem(LOCAL_TOKEN_STORAGE_KEY);
            tokenRef.current = null;
            if (active) {
              setToken(null);
              setProfile(null);
            }
          }
        }
        if (active) setIsLoadingSession(false);
      }
    }

    void init();

    if (!supabaseClient) return () => {
      active = false;
    };

    const { data: subscription } = supabaseClient.auth.onAuthStateChange(
      async (_event, session) => {
        const nextToken = session?.access_token ?? null;
        tokenRef.current = nextToken;
        setToken(nextToken);
        if (nextToken) {
          try {
            const p = await apiClient.getProfile();
            setProfile(p);
          } catch {
            setProfile(null);
          }
        } else {
          setProfile(null);
        }
      }
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    setSessionMessage(null);
    if (supabaseClient) {
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw new Error(error.message);
      const accessToken = data.session?.access_token ?? null;
      tokenRef.current = accessToken;
      setToken(accessToken);
      if (accessToken) {
        const p = await apiClient.getProfile();
        setProfile(p);
      }
      return;
    }

    const res = await apiClient.localLogin({ email, password });
    localStorage.setItem(LOCAL_TOKEN_STORAGE_KEY, res.access_token);
    tokenRef.current = res.access_token;
    setToken(res.access_token);
    setProfile(res.profile);
  };

  const signUp = async (
    email: string,
    password: string,
    displayName: string
  ): Promise<string | null> => {
    setSessionMessage(null);
    if (supabaseClient) {
      const { data, error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: displayName },
        },
      });
      if (error) throw new Error(error.message);

      if (!data.session) {
        return 'Account created! Please check your email inbox to confirm your address before signing in.';
      }
      tokenRef.current = data.session.access_token;
      setToken(data.session.access_token);
      const p = await apiClient.getProfile();
      setProfile(p);
      return null;
    }

    const res = await apiClient.localSignup({
      email,
      password,
      display_name: displayName,
    });
    localStorage.setItem(LOCAL_TOKEN_STORAGE_KEY, res.access_token);
    tokenRef.current = res.access_token;
    setToken(res.access_token);
    setProfile(res.profile);
    return null;
  };

  const signOut = async () => {
    setSessionMessage(null);
    tokenRef.current = null;
    setToken(null);
    setProfile(null);
    localStorage.removeItem(LOCAL_TOKEN_STORAGE_KEY);
    if (supabaseClient) {
      await supabaseClient.auth.signOut();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        authMode,
        isLoadingSession,
        isAuthenticated: Boolean(token && profile),
        profile,
        sessionMessage,
        clearSessionMessage: () => setSessionMessage(null),
        signIn,
        signUp,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

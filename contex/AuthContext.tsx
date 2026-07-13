import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { authApi, type User } from '@/utils/api';
import { getStoredAuth, removeAuthData, saveAuthData } from '@/utils/storage';

type AuthContextType = {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  signin: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  const applySession = async (token: string, nextUser: User) => {
    await saveAuthData(token, nextUser);
    setUser(nextUser);
  };

  useEffect(() => {
    const loadSession = async () => {
      try {
        const storedAuth = await getStoredAuth();

        if (storedAuth) {
          setUser(storedAuth.user);

          try {
            const profile = await authApi.profile();
            setUser(profile.user);
            await saveAuthData(storedAuth.token, profile.user);
          } catch {
            await removeAuthData();
            setUser(null);
          }
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadSession();
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      isAuthenticated: Boolean(user),
      isLoading,
      user,
      signin: async (name, email, password) => {
        const response = await authApi.register({ name, email, password });
        await applySession(response.token, response.user);
      },
      login: async (email, password) => {
        const response = await authApi.login({ email, password });
        await applySession(response.token, response.user);
      },
      logout: async () => {
        await removeAuthData();
        setUser(null);
      },
      refreshProfile: async () => {
        const profile = await authApi.profile();
        setUser(profile.user);
      },
    }),
    [isLoading, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
};

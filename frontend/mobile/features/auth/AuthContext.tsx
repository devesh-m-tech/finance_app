import React, { createContext, useContext, useState, useEffect } from 'react';
import { ApiClient } from '@shared/api-client/client';
import { evaluatePermissions } from '@shared/permissions/usePermissions';

import Storage from '../../db/storage';

export interface UserSession {
  id: string;
  username: string;
  email?: string;
  fullName: string;
  mobile: string;
  role: 'SUPER_ADMIN' | 'MANAGER' | 'SALESPERSON';
  branch?: { _id: string; name: string; code: string };
  permissionsVersion: number;
}

export function getGreetingName(user: UserSession | null): string {
  if (!user) return '';
  if (user.fullName) {
    // Remove parenthesized notes like "(Field Officer - Route 1)" or "(Super Admin & Owner)"
    const clean = user.fullName.replace(/\s*\([^)]*\)/g, '').trim();
    if (clean) return clean;
  }
  return user.username || '';
}

interface AuthContextType {
  user: UserSession | null;
  token: string | null;
  permissions: string[];
  restrictions: any | null;
  isLoading: boolean;
  isInitialized: boolean;
  savedBiometricUser: string | null;
  isBiometricEnabled: boolean;
  setBiometricEnabled: (enabled: boolean) => Promise<void>;
  login: (username: string, password?: string, pin?: string) => Promise<{ success: boolean; error?: string }>;
  loginWithBiometrics: () => Promise<{ success: boolean; user?: UserSession; error?: string }>;
  logout: () => void;
  hasPermission: (key: string) => boolean;
  hasAnyPermission: (keys: string[]) => boolean;
  isModuleBlocked: (module: string) => boolean;
  api: ApiClient;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

import Constants from 'expo-constants';

function getApiBaseUrl(): string {
  // In development, dynamically resolve the Metro host IP from Expo Constants so it works on any Wi-Fi/hotspot automatically
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest?.debuggerHost ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost;

  let metroIp: string | null = null;
  if (hostUri) {
    metroIp = hostUri.split(':')[0];
  } else if (Constants.linkingUri) {
    const match = Constants.linkingUri.match(/:\/\/(.[^/:]+)/);
    if (match && match[1] && match[1] !== 'localhost' && match[1] !== '127.0.0.1') {
      metroIp = match[1];
    }
  }

  if (__DEV__ && metroIp) {
    const url = `http://${metroIp}:4000/api/v1`;
    console.log('[AuthContext] Resolved dynamic API base URL:', url);
    return url;
  }

  if (process.env.EXPO_PUBLIC_API_URL && !process.env.EXPO_PUBLIC_API_URL.includes('localhost')) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  if (metroIp) {
    return `http://${metroIp}:4000/api/v1`;
  }

  return process.env.EXPO_PUBLIC_API_URL || 'http://192.168.31.40:4000/api/v1';
}

const API_BASE_URL = getApiBaseUrl();

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [restrictions, setRestrictions] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [savedBiometricUser, setSavedBiometricUser] = useState<string | null>(null);
  const [isBiometricEnabled, setIsBiometricEnabled] = useState<boolean>(true);

  const tokenRef = React.useRef<string | null>(token);
  const refreshTokenRef = React.useRef<string | null>(refreshToken);

  tokenRef.current = token;
  refreshTokenRef.current = refreshToken;

  // Restore authenticated session from persistent storage on startup
  useEffect(() => {
    let isMounted = true;
    const restoreSession = async () => {
      try {
        const storedUser = await Storage.getItem('@auth_user');
        const storedToken = await Storage.getItem('@auth_token');
        const storedRefreshToken = await Storage.getItem('@auth_refresh_token');
        const storedPerms = await Storage.getItem('@auth_perms');
        const storedRestrictions = await Storage.getItem('@auth_restrictions');
        const storedBioUser = await Storage.getItem('@biometric_saved_username');
        const storedBioEnabled = await Storage.getItem('@biometric_enabled');

        if (storedBioUser) setSavedBiometricUser(storedBioUser);
        if (storedBioEnabled !== null) setIsBiometricEnabled(storedBioEnabled === 'true');

        if (isMounted && storedUser && storedToken) {
          tokenRef.current = storedToken;
          if (storedRefreshToken) refreshTokenRef.current = storedRefreshToken;
          setUser(JSON.parse(storedUser));
          setToken(storedToken);
          if (storedRefreshToken) setRefreshToken(storedRefreshToken);
          if (storedPerms) setPermissions(JSON.parse(storedPerms));
          if (storedRestrictions) setRestrictions(JSON.parse(storedRestrictions));
        }
      } catch (err) {
        console.warn('Failed to restore auth session from storage:', err);
      } finally {
        if (isMounted) setIsInitialized(true);
      }
    };

    restoreSession();
    return () => {
      isMounted = false;
    };
  }, []);

  const api = React.useMemo(() => {
    return new ApiClient({
      baseUrl: API_BASE_URL,
      getAccessToken: () => tokenRef.current,
      getRefreshToken: () => refreshTokenRef.current,
      onTokenRefreshed: (newToken) => {
        tokenRef.current = newToken;
        setToken(newToken);
        Storage.setItem('@auth_token', newToken).catch(() => { });
      },
      onUnauthorized: () => {
        if (tokenRef.current) {
          console.warn('[AuthContext] Session expired or unauthorized, clearing local credentials');
          tokenRef.current = null;
          refreshTokenRef.current = null;
          setToken(null);
          setRefreshToken(null);
          setUser(null);
          Storage.removeItem('@auth_token').catch(() => {});
          Storage.removeItem('@auth_refresh_token').catch(() => {});
          Storage.removeItem('@auth_user').catch(() => {});
        }
      },
    });
  }, []);

  const login = async (username: string, password?: string, pin?: string) => {
    setIsLoading(true);
    try {
      const endpoint = pin ? '/auth/pin-login' : '/auth/login';
      const body = pin ? { username, pin } : { username, password };

      const res = await api.post<any>(endpoint, body);

      if (res.success && res.data) {
        tokenRef.current = res.data.accessToken;
        refreshTokenRef.current = res.data.refreshToken;
        setToken(res.data.accessToken);
        setRefreshToken(res.data.refreshToken);
        setUser(res.data.user);
        setPermissions(res.data.permissions || []);
        setRestrictions(res.data.restrictions || null);

        try {
          await Storage.setItem('@auth_user', JSON.stringify(res.data.user));
          await Storage.setItem('@auth_token', res.data.accessToken);
          if (res.data.refreshToken) {
            await Storage.setItem('@auth_refresh_token', res.data.refreshToken);
          }
          if (res.data.permissions) {
            await Storage.setItem('@auth_perms', JSON.stringify(res.data.permissions));
          }
          if (res.data.restrictions) {
            await Storage.setItem('@auth_restrictions', JSON.stringify(res.data.restrictions));
          }
          await Storage.setItem('@biometric_saved_username', username);
          if (password) await Storage.setItem('@biometric_saved_password', password);
          if (pin) await Storage.setItem('@biometric_saved_pin', pin);
          setSavedBiometricUser(username);
        } catch (storageErr) {
          console.warn('Storage setItem failed:', storageErr);
        }

        setIsLoading(false);
        return { success: true };
      } else {
        setIsLoading(false);
        return { success: false, error: res.error?.message || 'Login failed' };
      }
    } catch (err: any) {
      setIsLoading(false);
      return { success: false, error: err.message || 'Network error' };
    }
  };

  const updateBiometricEnabled = async (enabled: boolean) => {
    setIsBiometricEnabled(enabled);
    await Storage.setItem('@biometric_enabled', enabled ? 'true' : 'false');
  };

  const loginWithBiometrics = async (): Promise<{ success: boolean; user?: UserSession; error?: string }> => {
    setIsLoading(true);
    try {
      // 1. Check if stored valid user session exists
      const storedUser = await Storage.getItem('@auth_user');
      const storedToken = await Storage.getItem('@auth_token');
      const storedRefreshToken = await Storage.getItem('@auth_refresh_token');
      const storedPerms = await Storage.getItem('@auth_perms');
      const storedRestrictions = await Storage.getItem('@auth_restrictions');

      if (storedUser && storedToken) {
        const parsedUser = JSON.parse(storedUser);
        tokenRef.current = storedToken;
        if (storedRefreshToken) refreshTokenRef.current = storedRefreshToken;
        setUser(parsedUser);
        setToken(storedToken);
        if (storedRefreshToken) setRefreshToken(storedRefreshToken);
        if (storedPerms) setPermissions(JSON.parse(storedPerms));
        if (storedRestrictions) setRestrictions(JSON.parse(storedRestrictions));
        setIsLoading(false);
        return { success: true, user: parsedUser };
      }

      // 2. Otherwise log in using saved biometric credentials
      const savedU = await Storage.getItem('@biometric_saved_username');
      const savedP = await Storage.getItem('@biometric_saved_password');
      const savedPn = await Storage.getItem('@biometric_saved_pin');

      if (!savedU || (!savedP && !savedPn)) {
        setIsLoading(false);
        return {
          success: false,
          error: 'No account linked with biometrics on this device yet. Please sign in with your Username and Password first to enable biometric login.',
        };
      }

      const res = await login(savedU, savedP || undefined, savedPn || undefined);
      if (res.success) {
        setSavedBiometricUser(savedU);
      }
      setIsLoading(false);
      return res;
    } catch (err: any) {
      setIsLoading(false);
      return { success: false, error: err.message || 'Biometric authentication failed' };
    }
  };

  const logout = async () => {
    tokenRef.current = null;
    refreshTokenRef.current = null;
    setUser(null);
    setToken(null);
    setRefreshToken(null);
    setPermissions([]);
    setRestrictions(null);
    try {
      await Storage.removeItem('@auth_user');
      await Storage.removeItem('@auth_token');
      await Storage.removeItem('@auth_refresh_token');
      await Storage.removeItem('@auth_perms');
      await Storage.removeItem('@auth_restrictions');
    } catch (err) {
      console.warn('Storage removeItem failed:', err);
    }
  };

  const permEvaluator = evaluatePermissions({
    role: user?.role || 'SALESPERSON',
    permissions,
    restrictions,
    permissionsVersion: user?.permissionsVersion || 1,
  });

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        permissions,
        restrictions,
        isLoading,
        isInitialized,
        savedBiometricUser,
        isBiometricEnabled,
        setBiometricEnabled: updateBiometricEnabled,
        login,
        loginWithBiometrics,
        logout,
        hasPermission: permEvaluator.hasPermission,
        hasAnyPermission: permEvaluator.hasAnyPermission,
        isModuleBlocked: permEvaluator.isModuleBlocked,
        api,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

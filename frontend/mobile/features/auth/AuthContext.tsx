import React, { createContext, useContext, useState, useEffect } from 'react';
import { ApiClient } from '@shared/api-client/client';
import { evaluatePermissions } from '@shared/permissions/usePermissions';
import { DEFAULT_ROLE_PERMISSIONS, SystemRole } from '@shared/generated/permission-types';

import Storage from '../../db/storage';
import { CustomerStore } from '../customers/customerStore';

const LOCAL_STAFF_STORAGE_KEY = '@shri_amudha_local_staff_accounts';

export interface LocalStaffAccount {
  id: string;
  username: string;
  password: string;
  pin: string;
  fullName: string;
  email: string;
  mobile: string;
  isActive: boolean;
  createdAt: string;
}

function isSeededDemoUsername(u: string): boolean {
  const lower = u.toLowerCase().trim();
  return ['admin', 'manager1', 'manager2', 'sales1', 'sales2'].includes(lower);
}

export interface DummyAccountDefinition {
  id: string;
  username: string;
  password: string;
  pin: string;
  fullName: string;
  shortLabel: string;
  subtitle: string;
  mobile: string;
  role: SystemRole;
  badgeLabel: string;
  accentColor: string;
  restrictions?: {
    blockedModules: string[];
    blockedActions?: string[];
    blockedLoanTypes?: string[];
    presetName: string;
    reason: string;
    maxApprovalAmountPaise?: number;
  } | null;
}

export const DUMMY_LOGIN_ACCOUNTS: DummyAccountDefinition[] = [
  {
    id: 'demo-admin-01',
    username: 'admin',
    password: 'Admin@12345',
    pin: '1234',
    fullName: 'Devesh (Super Admin & Owner)',
    shortLabel: 'Super Admin',
    subtitle: 'Full Access • P&L, Staff & Controls',
    mobile: '9876543210',
    role: 'SUPER_ADMIN',
    badgeLabel: 'OWNER',
    accentColor: '#D4AF37',
    restrictions: null,
  },
  {
    id: 'demo-manager-01',
    username: 'manager1',
    password: 'Manager@12345',
    pin: '1234',
    fullName: 'Karthik Raja (Branch Manager)',
    shortLabel: 'Branch Manager',
    subtitle: 'Approvals, KYC, Handovers & Reports',
    mobile: '9876543211',
    role: 'MANAGER',
    badgeLabel: 'MANAGER',
    accentColor: '#0284C7',
    restrictions: null,
  },
  {
    id: 'demo-manager-02',
    username: 'manager2',
    password: 'Manager@12345',
    pin: '1234',
    fullName: 'Suresh Kumar (Ops Manager - Restricted P&L)',
    shortLabel: 'Ops Manager (No P&L)',
    subtitle: 'Operations Only • P&L & Expenses Blocked',
    mobile: '9876543212',
    role: 'MANAGER',
    badgeLabel: 'NO P&L',
    accentColor: '#EA580C',
    restrictions: {
      blockedModules: ['pnl', 'expenses'],
      blockedActions: [],
      blockedLoanTypes: [],
      presetName: 'NO_PNL_EXPENSES',
      reason: 'Demo preset: Operations Only (No P&L and Expenses)',
      maxApprovalAmountPaise: 10000000,
    },
  },
  {
    id: 'demo-sales-01',
    username: 'sales1',
    password: 'Sales@12345',
    pin: '1111',
    fullName: 'Muthuvel (Field Officer - Route 1)',
    shortLabel: 'Field Agent 1',
    subtitle: 'Route 1 • Add Customer & Collect Cash',
    mobile: '9876543213',
    role: 'SALESPERSON',
    badgeLabel: 'ROUTE 1',
    accentColor: '#10B981',
    restrictions: null,
  },
  {
    id: 'demo-sales-02',
    username: 'sales2',
    password: 'Sales@12345',
    pin: '2222',
    fullName: 'Anbarasu (Field Officer - Route 2)',
    shortLabel: 'Field Agent 2',
    subtitle: 'Route 2 • Add Customer & Collect Cash',
    mobile: '9876543214',
    role: 'SALESPERSON',
    badgeLabel: 'ROUTE 2',
    accentColor: '#0D9488',
    restrictions: null,
  },
];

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
  loginDemoAccount: (username: string) => Promise<{ success: boolean; mode?: 'live' | 'offline'; error?: string }>;
  registerLocalSalesperson: (staff: LocalStaffAccount) => Promise<void>;
  listLocalSalespersons: () => Promise<LocalStaffAccount[]>;
  updateLocalSalespersonStatus: (id: string, isActive: boolean) => Promise<void>;
  updateLocalSalespersonPassword: (id: string, newPassword: string, newPin: string) => Promise<void>;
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
        const storedDemoMode = await Storage.getItem('@auth_demo_mode');
        const storedBioUser = await Storage.getItem('@biometric_saved_username');
        const storedBioEnabled = await Storage.getItem('@biometric_enabled');

        if (storedBioUser) setSavedBiometricUser(storedBioUser);
        if (storedBioEnabled !== null) setIsBiometricEnabled(storedBioEnabled === 'true');

        if (isMounted && storedUser && (storedToken || storedDemoMode === 'true')) {
          if (storedToken) {
            tokenRef.current = storedToken;
            setToken(storedToken);
          }
          if (storedRefreshToken) {
            refreshTokenRef.current = storedRefreshToken;
            setRefreshToken(storedRefreshToken);
          }
          const parsedUser: UserSession = JSON.parse(storedUser);
          CustomerStore.setUserScope(
            parsedUser.username,
            parsedUser.role === 'SALESPERSON' && !isSeededDemoUsername(parsedUser.username)
          );
          setUser(parsedUser);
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

  const listLocalSalespersons = async (): Promise<LocalStaffAccount[]> => {
    try {
      const raw = await Storage.getItem(LOCAL_STAFF_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  };

  const registerLocalSalesperson = async (staff: LocalStaffAccount): Promise<void> => {
    const existing = await listLocalSalespersons();
    const filtered = existing.filter(
      (s) => s.username.toLowerCase() !== staff.username.toLowerCase() && s.id !== staff.id
    );
    await Storage.setItem(LOCAL_STAFF_STORAGE_KEY, JSON.stringify([staff, ...filtered]));
  };

  const updateLocalSalespersonStatus = async (id: string, isActive: boolean): Promise<void> => {
    const existing = await listLocalSalespersons();
    const updated = existing.map((s) => (s.id === id ? { ...s, isActive } : s));
    await Storage.setItem(LOCAL_STAFF_STORAGE_KEY, JSON.stringify(updated));
  };

  const updateLocalSalespersonPassword = async (
    id: string,
    newPassword: string,
    newPin: string
  ): Promise<void> => {
    const existing = await listLocalSalespersons();
    const updated = existing.map((s) =>
      s.id === id ? { ...s, password: newPassword, pin: newPin } : s
    );
    await Storage.setItem(LOCAL_STAFF_STORAGE_KEY, JSON.stringify(updated));
  };

  const login = async (username: string, password?: string, pin?: string) => {
    setIsLoading(true);
    const identifierClean = username.trim().toLowerCase();
    const digitsClean = identifierClean.replace(/[^0-9]/g, '');

    try {
      const endpoint = pin ? '/auth/pin-login' : '/auth/login';
      const body = pin ? { username: identifierClean, pin } : { username: identifierClean, password };

      const liveCall = api.post<any>(endpoint, body);
      const timeoutCall = new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000));
      const res = await Promise.race([liveCall, timeoutCall]);

      if (res && res.success && res.data) {
        const loggedUser: UserSession = res.data.user;
        CustomerStore.setUserScope(
          loggedUser.username,
          loggedUser.role === 'SALESPERSON' && !isSeededDemoUsername(loggedUser.username)
        );
        tokenRef.current = res.data.accessToken;
        refreshTokenRef.current = res.data.refreshToken;
        setToken(res.data.accessToken);
        setRefreshToken(res.data.refreshToken);
        setUser(loggedUser);
        setPermissions(res.data.permissions || []);
        setRestrictions(res.data.restrictions || null);

        try {
          await Storage.setItem('@auth_user', JSON.stringify(loggedUser));
          await Storage.setItem('@auth_token', res.data.accessToken);
          await Storage.removeItem('@auth_demo_mode');
          if (res.data.refreshToken) {
            await Storage.setItem('@auth_refresh_token', res.data.refreshToken);
          }
          if (res.data.permissions) {
            await Storage.setItem('@auth_perms', JSON.stringify(res.data.permissions));
          }
          if (res.data.restrictions) {
            await Storage.setItem('@auth_restrictions', JSON.stringify(res.data.restrictions));
          } else {
            await Storage.removeItem('@auth_restrictions');
          }
          await Storage.setItem('@biometric_saved_username', loggedUser.username);
          if (password) await Storage.setItem('@biometric_saved_password', password);
          if (pin) await Storage.setItem('@biometric_saved_pin', pin);
          setSavedBiometricUser(loggedUser.username);
        } catch (storageErr) {
          console.warn('Storage setItem failed:', storageErr);
        }

        setIsLoading(false);
        return { success: true };
      }

      // If backend responded explicitly with an auth error (401/403), don't bypass unless it was offline/network error
      if (res && res.error && res.error.statusCode > 0 && res.error.code !== 'NETWORK_ERROR') {
        setIsLoading(false);
        return { success: false, error: res.error.message || 'Invalid credentials' };
      }
    } catch {
      // Offline / unreachable backend -> evaluate local registered staff & demo accounts
    }

    // Fallback check against locally registered salespersons & seeded demo accounts when offline
    try {
      const localStaff = await listLocalSalespersons();
      const matchedStaff = localStaff.find((s) => {
        const sMobDigits = s.mobile.replace(/[^0-9]/g, '');
        return (
          s.username.toLowerCase() === identifierClean ||
          s.email.toLowerCase() === identifierClean ||
          (digitsClean.length >= 10 && sMobDigits.endsWith(digitsClean.slice(-10)))
        );
      });

      if (matchedStaff) {
        if (!matchedStaff.isActive) {
          setIsLoading(false);
          return {
            success: false,
            error: 'Your account has been deactivated. Please contact the Super Admin.',
          };
        }

        const passwordMatch = password !== undefined && password === matchedStaff.password;
        const pinMatch = pin !== undefined && pin === matchedStaff.pin;

        if (!passwordMatch && !pinMatch) {
          setIsLoading(false);
          return { success: false, error: 'Invalid password or PIN for this Salesperson ID.' };
        }

        const freshSession: UserSession = {
          id: matchedStaff.id,
          username: matchedStaff.username,
          email: matchedStaff.email,
          fullName: matchedStaff.fullName,
          mobile: matchedStaff.mobile,
          role: 'SALESPERSON',
          branch: { _id: 'branch-main', name: 'Shri Amudha Main Branch - Coimbatore', code: 'MAIN' },
          permissionsVersion: 1,
        };
        const rolePerms = [...(DEFAULT_ROLE_PERMISSIONS.SALESPERSON || [])];

        CustomerStore.setUserScope(matchedStaff.username, true);
        tokenRef.current = null;
        refreshTokenRef.current = null;
        setToken(null);
        setRefreshToken(null);
        setUser(freshSession);
        setPermissions(rolePerms);
        setRestrictions(null);

        await Storage.removeItem('@auth_token');
        await Storage.removeItem('@auth_refresh_token');
        await Storage.setItem('@auth_demo_mode', 'true');
        await Storage.setItem('@auth_user', JSON.stringify(freshSession));
        await Storage.setItem('@auth_perms', JSON.stringify(rolePerms));
        await Storage.removeItem('@auth_restrictions');
        await Storage.setItem('@biometric_saved_username', matchedStaff.username);
        await Storage.setItem('@biometric_saved_password', matchedStaff.password);
        await Storage.setItem('@biometric_saved_pin', matchedStaff.pin);
        setSavedBiometricUser(matchedStaff.username);

        setIsLoading(false);
        return { success: true };
      }

      // Check seeded demo accounts when offline
      const matchedDemo = DUMMY_LOGIN_ACCOUNTS.find((a) => a.username === identifierClean);
      if (matchedDemo) {
        const ok =
          (password !== undefined && password === matchedDemo.password) ||
          (pin !== undefined && pin === matchedDemo.pin);
        if (ok) {
          const demoRes = await loginDemoAccount(matchedDemo.username);
          setIsLoading(false);
          return { success: demoRes.success, error: demoRes.error };
        }
        setIsLoading(false);
        return { success: false, error: 'Invalid password or PIN.' };
      }
    } catch (err: any) {
      setIsLoading(false);
      return { success: false, error: err.message || 'Authentication error' };
    }

    setIsLoading(false);
    return { success: false, error: 'Unable to reach server or account not found on this device.' };
  };

  const loginDemoAccount = async (
    username: string
  ): Promise<{ success: boolean; mode?: 'live' | 'offline'; error?: string }> => {
    const account = DUMMY_LOGIN_ACCOUNTS.find((a) => a.username === username);
    if (!account) {
      return { success: false, error: `Unknown demo account: ${username}` };
    }

    setIsLoading(true);
    try {
      // Try live backend login first with a short timeout so offline APK testing doesn't hang
      const liveAttempt = api.post<any>('/auth/login', {
        username: account.username,
        password: account.password,
      });
      const timeoutPromise = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), 2500)
      );

      const res = await Promise.race([liveAttempt, timeoutPromise]);

      if (res && res.success && res.data) {
        CustomerStore.setUserScope(account.username, false);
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
          await Storage.removeItem('@auth_demo_mode');
          if (res.data.refreshToken) {
            await Storage.setItem('@auth_refresh_token', res.data.refreshToken);
          }
          await Storage.setItem('@auth_perms', JSON.stringify(res.data.permissions || []));
          if (res.data.restrictions) {
            await Storage.setItem('@auth_restrictions', JSON.stringify(res.data.restrictions));
          } else {
            await Storage.removeItem('@auth_restrictions');
          }
          await Storage.setItem('@biometric_saved_username', account.username);
          await Storage.setItem('@biometric_saved_password', account.password);
          await Storage.setItem('@biometric_saved_pin', account.pin);
          setSavedBiometricUser(account.username);
        } catch (storageErr) {
          console.warn('Storage setItem failed:', storageErr);
        }

        setIsLoading(false);
        return { success: true, mode: 'live' };
      }
    } catch {
      // Fall through cleanly to local dummy session
    }

    // Fallback: instant local dummy session when server is unreachable or unseeded
    const demoUser: UserSession = {
      id: account.id,
      username: account.username,
      email: `${account.username}@shriamudha.com`,
      fullName: account.fullName,
      mobile: account.mobile,
      role: account.role,
      branch: {
        _id: 'branch-main',
        name: 'Shri Amudha Main Branch - Coimbatore',
        code: 'MAIN',
      },
      permissionsVersion: 1,
    };

    const rolePerms = [...(DEFAULT_ROLE_PERMISSIONS[account.role] || [])];

    CustomerStore.setUserScope(account.username, false);
    tokenRef.current = null;
    refreshTokenRef.current = null;
    setToken(null);
    setRefreshToken(null);
    setUser(demoUser);
    setPermissions(rolePerms);
    setRestrictions(account.restrictions || null);

    try {
      await Storage.removeItem('@auth_token');
      await Storage.removeItem('@auth_refresh_token');
      await Storage.setItem('@auth_demo_mode', 'true');
      await Storage.setItem('@auth_user', JSON.stringify(demoUser));
      await Storage.setItem('@auth_perms', JSON.stringify(rolePerms));
      if (account.restrictions) {
        await Storage.setItem('@auth_restrictions', JSON.stringify(account.restrictions));
      } else {
        await Storage.removeItem('@auth_restrictions');
      }
      await Storage.setItem('@biometric_saved_username', account.username);
      await Storage.setItem('@biometric_saved_password', account.password);
      await Storage.setItem('@biometric_saved_pin', account.pin);
      setSavedBiometricUser(account.username);
    } catch (storageErr) {
      console.warn('Offline demo storage setItem failed:', storageErr);
    }

    setIsLoading(false);
    return { success: true, mode: 'offline' };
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
    CustomerStore.setUserScope(null, false);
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
      await Storage.removeItem('@auth_demo_mode');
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
        loginDemoAccount,
        registerLocalSalesperson,
        listLocalSalespersons,
        updateLocalSalespersonStatus,
        updateLocalSalespersonPassword,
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

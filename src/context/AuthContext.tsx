import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AccountStatus,
  AppRoute,
  AuthAccount,
  SavedAddress,
  UserRole,
} from '@/src/types/marketplace';
import {
  constantTimeEqual,
  generateDemoToken,
  generateSaltHex,
  generateSixDigitCode,
  hashPasswordSalted,
  verifyPasswordSalted,
} from '@/src/utils/authCrypto';

const ACCOUNTS_STORAGE_KEY = 'markethub_auth_accounts_v1';
const SESSION_STORAGE_KEY = 'markethub_auth_session_v1';
const VERIFICATION_STORAGE_KEY = 'markethub_auth_verify_v1';
const RESET_STORAGE_KEY = 'markethub_auth_resets_v1';

interface StoredAuthRecord extends AuthAccount {
  passwordSalt: string;
  passwordHash: string;
}

interface StoredSessionPayload {
  accountId: string;
  role: UserRole;
  rememberMe: boolean;
  supabaseAccessToken?: string;
  issuedAt: string;
}

interface DemoVerificationRecord {
  email: string;
  code: string;
  expiresAt: string;
}

interface DemoResetRecord {
  email: string;
  token: string;
  expiresAt: string;
}

export interface RegisterAccountInput {
  role: Exclude<UserRole, 'admin'>;
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
  rememberMe: boolean;
  expectedRole?: 'admin' | 'public';
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  user?: AuthAccount;
  redirectRoute?: AppRoute;
  demoVerificationCode?: string;
  demoResetToken?: string;
  requiresEmailVerification?: boolean;
}

interface AuthContextValue {
  authMode: 'supabase' | 'demo';
  currentUser: AuthAccount | null;
  accounts: AuthAccount[];
  hasDemoAdminAccount: boolean;
  isLoadingSession: boolean;
  registerAccount: (input: RegisterAccountInput) => Promise<AuthActionResult>;
  loginWithPassword: (input: LoginInput) => Promise<AuthActionResult>;
  initializeDemoAdmin: (input: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<AuthActionResult>;
  logout: () => Promise<void>;
  verifyEmailWithCode: (email: string, code: string) => AuthActionResult;
  resendVerificationCode: (email: string) => AuthActionResult;
  requestPasswordReset: (email: string) => Promise<AuthActionResult>;
  resetPasswordWithToken: (input: {
    email: string;
    token: string;
    newPassword: string;
  }) => Promise<AuthActionResult>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<AuthActionResult>;
  updateCustomerProfile: (updates: { fullName: string; phone: string }) => AuthActionResult;
  addSavedAddress: (input: Omit<SavedAddress, 'id'>) => AuthActionResult;
  updateSavedAddress: (addressId: string, updates: Omit<SavedAddress, 'id'>) => AuthActionResult;
  deleteSavedAddress: (addressId: string) => AuthActionResult;
  setDefaultSavedAddress: (addressId: string) => AuthActionResult;
  toggleFavoriteVendor: (vendorId: string) => void;
  toggleFavoriteProduct: (productId: string) => void;
  syncAccountApplicationState: (
    accountId: string,
    updates: Partial<
      Pick<
        AuthAccount,
        'status' | 'vendorApplicationId' | 'approvedVendorId' | 'riderApplicationId'
      >
    >
  ) => void;
  adminUpdateAccountStatus: (targetAccountId: string, status: AccountStatus) => AuthActionResult;
  getRedirectRouteForUser: (user: AuthAccount) => AppRoute;
}

function getSupabaseConfig(): { url: string; anonKey: string } | null {
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    const url = env?.VITE_SUPABASE_URL?.trim();
    const anonKey = env?.VITE_SUPABASE_ANON_KEY?.trim();
    if (url && anonKey && /^https?:\/\//i.test(url)) {
      return { url: url.replace(/\/+$/, ''), anonKey };
    }
  } catch {
    // Ignore env access errors in SSR contexts
  }
  return null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const VALID_ROLES = new Set<UserRole>(['customer', 'vendor', 'rider', 'admin']);
const VALID_STATUSES = new Set<AccountStatus>([
  'active',
  'pending',
  'approved',
  'rejected',
  'suspended',
]);

function stripSecretFields(record: StoredAuthRecord): AuthAccount {
  const { passwordSalt: _s, passwordHash: _h, ...publicAccount } = record;
  return publicAccount;
}

function readStoredAccounts(): StoredAuthRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      window.localStorage.removeItem(ACCOUNTS_STORAGE_KEY);
      return [];
    }
    return parsed.filter((entry): entry is StoredAuthRecord => {
      if (!isPlainObject(entry)) return false;
      return (
        typeof entry.id === 'string' &&
        typeof entry.email === 'string' &&
        typeof entry.fullName === 'string' &&
        typeof entry.role === 'string' &&
        VALID_ROLES.has(entry.role as UserRole) &&
        typeof entry.status === 'string' &&
        VALID_STATUSES.has(entry.status as AccountStatus) &&
        typeof entry.passwordSalt === 'string' &&
        typeof entry.passwordHash === 'string'
      );
    });
  } catch {
    return [];
  }
}

function readStoredSession(): StoredSessionPayload | null {
  if (typeof window === 'undefined') return null;
  const sources: Storage[] = [];
  try {
    if (window.sessionStorage) sources.push(window.sessionStorage);
  } catch {
    // ignore
  }
  try {
    if (window.localStorage) sources.push(window.localStorage);
  } catch {
    // ignore
  }

  for (const store of sources) {
    try {
      const raw = store.getItem(SESSION_STORAGE_KEY);
      if (!raw) continue;
      const parsed: unknown = JSON.parse(raw);
      if (
        isPlainObject(parsed) &&
        typeof parsed.accountId === 'string' &&
        typeof parsed.role === 'string' &&
        VALID_ROLES.has(parsed.role as UserRole)
      ) {
        return parsed as unknown as StoredSessionPayload;
      }
      store.removeItem(SESSION_STORAGE_KEY);
    } catch {
      try {
        store.removeItem(SESSION_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
  }
  return null;
}

function writeStoredSession(payload: StoredSessionPayload | null) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
  try {
    window.sessionStorage?.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
  if (!payload) return;
  try {
    const serialized = JSON.stringify(payload);
    if (payload.rememberMe) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, serialized);
    } else if (window.sessionStorage) {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, serialized);
    } else {
      window.localStorage.setItem(SESSION_STORAGE_KEY, serialized);
    }
  } catch {
    // ignore quota errors
  }
}

function readStorageArray<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeStorageArray<T>(key: string, data: T[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

export function getRedirectRouteForAccount(user: AuthAccount): AppRoute {
  if (user.status === 'suspended') {
    return { page: 'restricted' };
  }
  if (user.role === 'admin') {
    return { page: 'admin' };
  }
  if (user.role === 'customer') {
    return { page: 'account' };
  }
  if (user.role === 'vendor') {
    if (user.status === 'approved' && user.approvedVendorId) {
      return { page: 'vendor-portal' };
    }
    if (!user.vendorApplicationId && user.status === 'pending') {
      return { page: 'become-vendor' };
    }
    return { page: 'application-status' };
  }
  if (user.role === 'rider') {
    if (user.status === 'approved') {
      return { page: 'rider-dashboard' };
    }
    return { page: 'application-status' };
  }
  return { page: 'home' };
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabaseConfig = useMemo(getSupabaseConfig, []);
  const authMode: 'supabase' | 'demo' = supabaseConfig ? 'supabase' : 'demo';

  const [storedAccounts, setStoredAccounts] = useState<StoredAuthRecord[]>(readStoredAccounts);
  const [session, setSession] = useState<StoredSessionPayload | null>(readStoredSession);

  useEffect(() => {
    try {
      window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(storedAccounts));
    } catch {
      // ignore storage quota errors
    }
  }, [storedAccounts]);

  const accounts = useMemo<AuthAccount[]>(
    () => storedAccounts.map(stripSecretFields),
    [storedAccounts]
  );

  const hasDemoAdminAccount = useMemo(
    () => storedAccounts.some((a) => a.role === 'admin'),
    [storedAccounts]
  );

  const currentUser = useMemo<AuthAccount | null>(() => {
    if (!session) return null;
    const matched = storedAccounts.find((a) => a.id === session.accountId);
    return matched ? stripSecretFields(matched) : null;
  }, [session, storedAccounts]);

  const getRedirectRouteForUser = useCallback((user: AuthAccount): AppRoute => {
    return getRedirectRouteForAccount(user);
  }, []);

  const createDemoVerification = useCallback((email: string): string => {
    const code = generateSixDigitCode();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const existing = readStorageArray<DemoVerificationRecord>(VERIFICATION_STORAGE_KEY).filter(
      (r) => r.email !== email
    );
    writeStorageArray(VERIFICATION_STORAGE_KEY, [{ email, code, expiresAt }, ...existing]);
    return code;
  }, []);

  const registerAccount = useCallback(
    async (input: RegisterAccountInput): Promise<AuthActionResult> => {
      const normalizedEmail = input.email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }

      if ((input.role as string) === 'admin') {
        return { ok: false, error: 'Public registration is not permitted for administrator accounts.' };
      }

      const pwdError = validatePasswordStrength(input.password);
      if (pwdError) {
        return { ok: false, error: pwdError };
      }

      if (storedAccounts.some((a) => a.email.toLowerCase() === normalizedEmail)) {
        return { ok: false, error: 'An account with this email address already exists.' };
      }

      let supabaseAccessToken: string | undefined;
      let accountId = `usr-${Date.now().toString(36)}-${generateSaltHex(3)}`;
      let emailVerified = false;

      if (supabaseConfig) {
        try {
          const res = await fetch(`${supabaseConfig.url}/auth/v1/signup`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: supabaseConfig.anonKey,
            },
            body: JSON.stringify({
              email: normalizedEmail,
              password: input.password,
              data: {
                full_name: input.fullName.trim(),
                phone: input.phone.trim(),
                role: input.role,
              },
            }),
          });
          const body = (await res.json()) as Record<string, unknown>;
          if (!res.ok) {
            return {
              ok: false,
              error:
                (typeof body.msg === 'string' && body.msg) ||
                (typeof body.error_description === 'string' && body.error_description) ||
                'Supabase registration failed.',
            };
          }
          const supaUser = isPlainObject(body.user) ? body.user : isPlainObject(body) ? body : null;
          if (supaUser && typeof supaUser.id === 'string') {
            accountId = supaUser.id;
          }
          if (typeof body.access_token === 'string') {
            supabaseAccessToken = body.access_token;
            emailVerified = true;
          }
        } catch {
          return { ok: false, error: 'Unable to reach Supabase Auth service. Please try again.' };
        }
      }

      const salt = generateSaltHex(16);
      const hash = await hashPasswordSalted(input.password, salt);
      const now = new Date().toISOString();
      const initialStatus: AccountStatus = input.role === 'customer' ? 'active' : 'pending';

      const newRecord: StoredAuthRecord = {
        id: accountId,
        role: input.role,
        status: initialStatus,
        fullName: input.fullName.trim(),
        email: normalizedEmail,
        phone: input.phone.trim(),
        emailVerified,
        createdAt: now,
        updatedAt: now,
        savedAddresses: [],
        favoriteVendorIds: [],
        favoriteProductIds: [],
        passwordSalt: salt,
        passwordHash: hash,
      };

      setStoredAccounts((prev) => [newRecord, ...prev]);

      const publicAccount = stripSecretFields(newRecord);
      const newSession: StoredSessionPayload = {
        accountId: newRecord.id,
        role: newRecord.role,
        rememberMe: true,
        supabaseAccessToken,
        issuedAt: now,
      };
      writeStoredSession(newSession);
      setSession(newSession);

      const demoVerificationCode = !emailVerified
        ? createDemoVerification(normalizedEmail)
        : undefined;

      return {
        ok: true,
        user: publicAccount,
        redirectRoute: getRedirectRouteForAccount(publicAccount),
        demoVerificationCode,
        requiresEmailVerification: !emailVerified,
      };
    },
    [storedAccounts, supabaseConfig, createDemoVerification]
  );

  const loginWithPassword = useCallback(
    async (input: LoginInput): Promise<AuthActionResult> => {
      const normalizedEmail = input.email.trim().toLowerCase();
      if (!normalizedEmail || !input.password) {
        return { ok: false, error: 'Enter both your email address and password.' };
      }

      let matched = storedAccounts.find((a) => a.email.toLowerCase() === normalizedEmail);
      let supabaseAccessToken: string | undefined;

      if (supabaseConfig) {
        try {
          const res = await fetch(
            `${supabaseConfig.url}/auth/v1/token?grant_type=password`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                apikey: supabaseConfig.anonKey,
              },
              body: JSON.stringify({
                email: normalizedEmail,
                password: input.password,
              }),
            }
          );
          const body = (await res.json()) as Record<string, unknown>;
          if (!res.ok) {
            return {
              ok: false,
              error:
                (typeof body.error_description === 'string' && body.error_description) ||
                'Invalid email or password.',
            };
          }
          supabaseAccessToken =
            typeof body.access_token === 'string' ? body.access_token : undefined;
          const supaUser = isPlainObject(body.user) ? body.user : null;
          if (!matched && supaUser && typeof supaUser.id === 'string') {
            const meta = isPlainObject(supaUser.user_metadata) ? supaUser.user_metadata : {};
            const metaRole =
              typeof meta.role === 'string' && VALID_ROLES.has(meta.role as UserRole)
                ? (meta.role as UserRole)
                : 'customer';
            const salt = generateSaltHex(16);
            const hash = await hashPasswordSalted(input.password, salt);
            const now = new Date().toISOString();
            const hydrated: StoredAuthRecord = {
              id: supaUser.id,
              role: metaRole,
              status: metaRole === 'customer' || metaRole === 'admin' ? 'active' : 'pending',
              fullName:
                typeof meta.full_name === 'string' ? meta.full_name : normalizedEmail.split('@')[0],
              email: normalizedEmail,
              phone: typeof meta.phone === 'string' ? meta.phone : '',
              emailVerified: Boolean(supaUser.email_confirmed_at),
              createdAt: now,
              updatedAt: now,
              savedAddresses: [],
              favoriteVendorIds: [],
              favoriteProductIds: [],
              passwordSalt: salt,
              passwordHash: hash,
            };
            setStoredAccounts((prev) => [hydrated, ...prev]);
            matched = hydrated;
          }
        } catch {
          return { ok: false, error: 'Unable to connect to Supabase authentication service.' };
        }
      } else {
        if (!matched) {
          return { ok: false, error: 'Invalid email address or password.' };
        }
        const passwordValid = await verifyPasswordSalted(
          input.password,
          matched.passwordSalt,
          matched.passwordHash
        );
        if (!passwordValid) {
          return { ok: false, error: 'Invalid email address or password.' };
        }
      }

      if (!matched) {
        return { ok: false, error: 'Invalid email address or password.' };
      }

      if (input.expectedRole === 'admin' && matched.role !== 'admin') {
        return { ok: false, error: 'Invalid administrator credentials.' };
      }

      if (input.expectedRole !== 'admin' && matched.role === 'admin') {
        return {
          ok: false,
          error: 'Administrator accounts must sign in using the dedicated Administrator Login page.',
        };
      }

      const publicAccount = stripSecretFields(matched);
      const nextSession: StoredSessionPayload = {
        accountId: matched.id,
        role: matched.role,
        rememberMe: input.rememberMe,
        supabaseAccessToken,
        issuedAt: new Date().toISOString(),
      };
      writeStoredSession(nextSession);
      setSession(nextSession);

      return {
        ok: true,
        user: publicAccount,
        redirectRoute: getRedirectRouteForAccount(publicAccount),
      };
    },
    [storedAccounts, supabaseConfig]
  );

  const initializeDemoAdmin = useCallback(
    async (input: {
      fullName: string;
      email: string;
      password: string;
    }): Promise<AuthActionResult> => {
      if (hasDemoAdminAccount) {
        return {
          ok: false,
          error: 'An administrator account already exists. Please sign in with your password.',
        };
      }

      const normalizedEmail = input.email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return { ok: false, error: 'Enter a valid administrator email address.' };
      }

      const pwdError = validatePasswordStrength(input.password);
      if (pwdError) {
        return { ok: false, error: pwdError };
      }

      if (storedAccounts.some((a) => a.email.toLowerCase() === normalizedEmail)) {
        return { ok: false, error: 'That email is already registered to a non-admin account.' };
      }

      const salt = generateSaltHex(16);
      const hash = await hashPasswordSalted(input.password, salt);
      const now = new Date().toISOString();

      const adminRecord: StoredAuthRecord = {
        id: `adm-${Date.now().toString(36)}`,
        role: 'admin',
        status: 'active',
        fullName: input.fullName.trim() || 'Platform Administrator',
        email: normalizedEmail,
        phone: '',
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
        passwordSalt: salt,
        passwordHash: hash,
      };

      setStoredAccounts((prev) => [adminRecord, ...prev]);

      const publicAccount = stripSecretFields(adminRecord);
      const newSession: StoredSessionPayload = {
        accountId: adminRecord.id,
        role: 'admin',
        rememberMe: false,
        issuedAt: now,
      };
      writeStoredSession(newSession);
      setSession(newSession);

      return {
        ok: true,
        user: publicAccount,
        redirectRoute: { page: 'admin' },
      };
    },
    [hasDemoAdminAccount, storedAccounts]
  );

  const logout = useCallback(async () => {
    if (supabaseConfig && session?.supabaseAccessToken) {
      try {
        await fetch(`${supabaseConfig.url}/auth/v1/logout`, {
          method: 'POST',
          headers: {
            apikey: supabaseConfig.anonKey,
            Authorization: `Bearer ${session.supabaseAccessToken}`,
          },
        });
      } catch {
        // Ignore network errors during logout
      }
    }
    writeStoredSession(null);
    setSession(null);
  }, [supabaseConfig, session]);

  const verifyEmailWithCode = useCallback(
    (email: string, code: string): AuthActionResult => {
      const normalizedEmail = email.trim().toLowerCase();
      const cleanedCode = code.trim();
      const records = readStorageArray<DemoVerificationRecord>(VERIFICATION_STORAGE_KEY);
      const match = records.find((r) => r.email === normalizedEmail);

      if (!match || new Date(match.expiresAt).getTime() < Date.now()) {
        return { ok: false, error: 'Verification code is invalid or has expired. Request a new one.' };
      }
      if (!constantTimeEqual(match.code, cleanedCode)) {
        return { ok: false, error: 'Incorrect verification code. Please check and try again.' };
      }

      writeStorageArray(
        VERIFICATION_STORAGE_KEY,
        records.filter((r) => r.email !== normalizedEmail)
      );

      let updatedPublic: AuthAccount | undefined;
      setStoredAccounts((prev) =>
        prev.map((acc) => {
          if (acc.email.toLowerCase() === normalizedEmail) {
            const next = { ...acc, emailVerified: true, updatedAt: new Date().toISOString() };
            updatedPublic = stripSecretFields(next);
            return next;
          }
          return acc;
        })
      );

      return {
        ok: true,
        user: updatedPublic,
        redirectRoute: updatedPublic ? getRedirectRouteForAccount(updatedPublic) : { page: 'login' },
      };
    },
    []
  );

  const resendVerificationCode = useCallback(
    (email: string): AuthActionResult => {
      const normalizedEmail = email.trim().toLowerCase();
      const exists = storedAccounts.some((a) => a.email.toLowerCase() === normalizedEmail);
      if (!exists) {
        return { ok: false, error: 'No account found for that email address.' };
      }
      const code = createDemoVerification(normalizedEmail);
      return { ok: true, demoVerificationCode: code };
    },
    [storedAccounts, createDemoVerification]
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      const normalizedEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return { ok: false, error: 'Enter a valid email address.' };
      }

      if (supabaseConfig) {
        try {
          await fetch(`${supabaseConfig.url}/auth/v1/recover`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: supabaseConfig.anonKey,
            },
            body: JSON.stringify({ email: normalizedEmail }),
          });
          return { ok: true };
        } catch {
          return { ok: false, error: 'Unable to reach password recovery service.' };
        }
      }

      const exists = storedAccounts.some((a) => a.email.toLowerCase() === normalizedEmail);
      if (!exists) {
        // Return neutral success message without leaking whether email exists,
        // and omit demoResetToken when nonexistent.
        return { ok: true };
      }

      const token = generateDemoToken();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      const existing = readStorageArray<DemoResetRecord>(RESET_STORAGE_KEY).filter(
        (r) => r.email !== normalizedEmail
      );
      writeStorageArray(RESET_STORAGE_KEY, [{ email: normalizedEmail, token, expiresAt }, ...existing]);

      return { ok: true, demoResetToken: token };
    },
    [storedAccounts, supabaseConfig]
  );

  const resetPasswordWithToken = useCallback(
    async (input: {
      email: string;
      token: string;
      newPassword: string;
    }): Promise<AuthActionResult> => {
      const normalizedEmail = input.email.trim().toLowerCase();
      const pwdError = validatePasswordStrength(input.newPassword);
      if (pwdError) {
        return { ok: false, error: pwdError };
      }

      const records = readStorageArray<DemoResetRecord>(RESET_STORAGE_KEY);
      const match = records.find((r) => r.email === normalizedEmail);
      if (!match || new Date(match.expiresAt).getTime() < Date.now()) {
        return { ok: false, error: 'Password reset token is invalid or expired.' };
      }
      if (!constantTimeEqual(match.token, input.token.trim())) {
        return { ok: false, error: 'Password reset token does not match.' };
      }

      const newSalt = generateSaltHex(16);
      const newHash = await hashPasswordSalted(input.newPassword, newSalt);
      const now = new Date().toISOString();

      setStoredAccounts((prev) =>
        prev.map((acc) =>
          acc.email.toLowerCase() === normalizedEmail
            ? { ...acc, passwordSalt: newSalt, passwordHash: newHash, updatedAt: now }
            : acc
        )
      );

      writeStorageArray(
        RESET_STORAGE_KEY,
        records.filter((r) => r.email !== normalizedEmail)
      );

      return { ok: true };
    },
    []
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<AuthActionResult> => {
      if (!currentUser) {
        return { ok: false, error: 'You must be signed in to change your password.' };
      }
      const record = storedAccounts.find((a) => a.id === currentUser.id);
      if (!record) {
        return { ok: false, error: 'Account not found.' };
      }

      const matchesCurrent = await verifyPasswordSalted(
        currentPassword,
        record.passwordSalt,
        record.passwordHash
      );
      if (!matchesCurrent) {
        return { ok: false, error: 'Current password is incorrect.' };
      }

      const pwdError = validatePasswordStrength(newPassword);
      if (pwdError) {
        return { ok: false, error: pwdError };
      }

      const newSalt = generateSaltHex(16);
      const newHash = await hashPasswordSalted(newPassword, newSalt);
      setStoredAccounts((prev) =>
        prev.map((acc) =>
          acc.id === currentUser.id
            ? { ...acc, passwordSalt: newSalt, passwordHash: newHash, updatedAt: new Date().toISOString() }
            : acc
        )
      );
      return { ok: true };
    },
    [currentUser, storedAccounts]
  );

  const updateCustomerProfile = useCallback(
    (updates: { fullName: string; phone: string }): AuthActionResult => {
      if (!currentUser) {
        return { ok: false, error: 'Sign in required.' };
      }
      if (updates.fullName.trim().length < 2) {
        return { ok: false, error: 'Full name must be at least 2 characters.' };
      }
      setStoredAccounts((prev) =>
        prev.map((acc) =>
          acc.id === currentUser.id
            ? {
                ...acc,
                fullName: updates.fullName.trim(),
                phone: updates.phone.trim(),
                updatedAt: new Date().toISOString(),
              }
            : acc
        )
      );
      return { ok: true };
    },
    [currentUser]
  );

  const addSavedAddress = useCallback(
    (input: Omit<SavedAddress, 'id'>): AuthActionResult => {
      if (!currentUser) return { ok: false, error: 'Sign in required.' };
      const addrId = `addr-${Date.now().toString(36)}`;
      setStoredAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id !== currentUser.id) return acc;
          const existing = acc.savedAddresses ?? [];
          const shouldBeDefault = input.isDefault || existing.length === 0;
          const updatedList = shouldBeDefault
            ? existing.map((a) => ({ ...a, isDefault: false }))
            : existing;
          return {
            ...acc,
            savedAddresses: [
              ...updatedList,
              {
                id: addrId,
                label: input.label.trim(),
                streetAddress: input.streetAddress.trim(),
                area: input.area.trim(),
                isDefault: shouldBeDefault,
              },
            ],
            updatedAt: new Date().toISOString(),
          };
        })
      );
      return { ok: true };
    },
    [currentUser]
  );

  const updateSavedAddress = useCallback(
    (addressId: string, updates: Omit<SavedAddress, 'id'>): AuthActionResult => {
      if (!currentUser) return { ok: false, error: 'Sign in required.' };
      setStoredAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id !== currentUser.id) return acc;
          const existing = acc.savedAddresses ?? [];
          return {
            ...acc,
            savedAddresses: existing.map((addr) => {
              if (addr.id === addressId) {
                return {
                  id: addr.id,
                  label: updates.label.trim(),
                  streetAddress: updates.streetAddress.trim(),
                  area: updates.area.trim(),
                  isDefault: updates.isDefault,
                };
              }
              return updates.isDefault ? { ...addr, isDefault: false } : addr;
            }),
            updatedAt: new Date().toISOString(),
          };
        })
      );
      return { ok: true };
    },
    [currentUser]
  );

  const deleteSavedAddress = useCallback(
    (addressId: string): AuthActionResult => {
      if (!currentUser) return { ok: false, error: 'Sign in required.' };
      setStoredAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id !== currentUser.id) return acc;
          const filtered = (acc.savedAddresses ?? []).filter((a) => a.id !== addressId);
          if (filtered.length > 0 && !filtered.some((a) => a.isDefault)) {
            filtered[0] = { ...filtered[0], isDefault: true };
          }
          return {
            ...acc,
            savedAddresses: filtered,
            updatedAt: new Date().toISOString(),
          };
        })
      );
      return { ok: true };
    },
    [currentUser]
  );

  const setDefaultSavedAddress = useCallback(
    (addressId: string): AuthActionResult => {
      if (!currentUser) return { ok: false, error: 'Sign in required.' };
      setStoredAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id !== currentUser.id) return acc;
          return {
            ...acc,
            savedAddresses: (acc.savedAddresses ?? []).map((a) => ({
              ...a,
              isDefault: a.id === addressId,
            })),
            updatedAt: new Date().toISOString(),
          };
        })
      );
      return { ok: true };
    },
    [currentUser]
  );

  const toggleFavoriteVendor = useCallback(
    (vendorId: string) => {
      if (!currentUser) return;
      setStoredAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id !== currentUser.id) return acc;
          const current = acc.favoriteVendorIds ?? [];
          const next = current.includes(vendorId)
            ? current.filter((id) => id !== vendorId)
            : [...current, vendorId];
          return { ...acc, favoriteVendorIds: next, updatedAt: new Date().toISOString() };
        })
      );
    },
    [currentUser]
  );

  const toggleFavoriteProduct = useCallback(
    (productId: string) => {
      if (!currentUser) return;
      setStoredAccounts((prev) =>
        prev.map((acc) => {
          if (acc.id !== currentUser.id) return acc;
          const current = acc.favoriteProductIds ?? [];
          const next = current.includes(productId)
            ? current.filter((id) => id !== productId)
            : [...current, productId];
          return { ...acc, favoriteProductIds: next, updatedAt: new Date().toISOString() };
        })
      );
    },
    [currentUser]
  );

  const syncAccountApplicationState = useCallback(
    (
      accountId: string,
      updates: Partial<
        Pick<
          AuthAccount,
          'status' | 'vendorApplicationId' | 'approvedVendorId' | 'riderApplicationId'
        >
      >
    ) => {
      setStoredAccounts((prev) =>
        prev.map((acc) =>
          acc.id === accountId
            ? {
                ...acc,
                ...updates,
                updatedAt: new Date().toISOString(),
              }
            : acc
        )
      );
    },
    []
  );

  const adminUpdateAccountStatus = useCallback(
    (targetAccountId: string, status: AccountStatus): AuthActionResult => {
      if (!currentUser || currentUser.role !== 'admin') {
        return { ok: false, error: 'Administrator privileges required.' };
      }
      if (targetAccountId === currentUser.id && status === 'suspended') {
        return { ok: false, error: 'You cannot suspend your own active administrator session.' };
      }
      setStoredAccounts((prev) =>
        prev.map((acc) =>
          acc.id === targetAccountId
            ? { ...acc, status, updatedAt: new Date().toISOString() }
            : acc
        )
      );
      return { ok: true };
    },
    [currentUser]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      authMode,
      currentUser,
      accounts,
      hasDemoAdminAccount,
      isLoadingSession: false,
      registerAccount,
      loginWithPassword,
      initializeDemoAdmin,
      logout,
      verifyEmailWithCode,
      resendVerificationCode,
      requestPasswordReset,
      resetPasswordWithToken,
      changePassword,
      updateCustomerProfile,
      addSavedAddress,
      updateSavedAddress,
      deleteSavedAddress,
      setDefaultSavedAddress,
      toggleFavoriteVendor,
      toggleFavoriteProduct,
      syncAccountApplicationState,
      adminUpdateAccountStatus,
      getRedirectRouteForUser,
    }),
    [
      authMode,
      currentUser,
      accounts,
      hasDemoAdminAccount,
      registerAccount,
      loginWithPassword,
      initializeDemoAdmin,
      logout,
      verifyEmailWithCode,
      resendVerificationCode,
      requestPasswordReset,
      resetPasswordWithToken,
      changePassword,
      updateCustomerProfile,
      addSavedAddress,
      updateSavedAddress,
      deleteSavedAddress,
      setDefaultSavedAddress,
      toggleFavoriteVendor,
      toggleFavoriteProduct,
      syncAccountApplicationState,
      adminUpdateAccountStatus,
      getRedirectRouteForUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

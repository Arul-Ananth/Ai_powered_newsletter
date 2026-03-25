import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';

import { ApiError } from '../../services/http';
import { createExtensionToken as createExtensionTokenRequest, getAuthStatus, login as loginRequest, logout as logoutRequest, signup as signupRequest } from './api';
import { clearSessionToken, setSessionToken } from './storage';
import { buildOfflineAuthStatus, type AuthContextValue, type AuthStatusResponse } from './types';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function normalizeAuthBootstrapError(error: unknown): AuthStatusResponse {
    if (error instanceof ApiError && error.status === 0) {
        return buildOfflineAuthStatus(error.message);
    }
    if (error instanceof Error) {
        return buildOfflineAuthStatus(error.message);
    }
    return buildOfflineAuthStatus('Unable to determine backend auth status.');
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState<AuthStatusResponse | null>(null);

    const refreshStatus = useCallback(async () => {
        try {
            const nextStatus = await getAuthStatus();
            if (!nextStatus.authenticated) {
                clearSessionToken();
            }
            setStatus(nextStatus);
        } catch (error) {
            setStatus(normalizeAuthBootstrapError(error));
        }
    }, []);

    useEffect(() => {
        let active = true;
        (async () => {
            try {
                const nextStatus = await getAuthStatus();
                if (!nextStatus.authenticated) {
                    clearSessionToken();
                }
                if (active) {
                    setStatus(nextStatus);
                }
            } catch (error) {
                if (active) {
                    setStatus(normalizeAuthBootstrapError(error));
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        })();
        return () => {
            active = false;
        };
    }, []);

    const login = useCallback(async (email: string, password: string, rememberSession: boolean) => {
        const nextStatus = await loginRequest(email, password, rememberSession);
        if (nextStatus.session_token) {
            setSessionToken(nextStatus.session_token, rememberSession);
        }
        setStatus(nextStatus);
        return nextStatus;
    }, []);

    const signup = useCallback(async (fullName: string, email: string, password: string, rememberSession: boolean): Promise<AuthStatusResponse> => {
        const nextStatus = await signupRequest(fullName, email, password, rememberSession);
        if (nextStatus.session_token) {
            setSessionToken(nextStatus.session_token, rememberSession);
        }
        setStatus(nextStatus);
        return nextStatus;
    }, []);

    const logout = useCallback(async () => {
        try {
            await logoutRequest();
        } finally {
            clearSessionToken();
            try {
                const nextStatus = await getAuthStatus();
                setStatus(nextStatus);
            } catch (error) {
                setStatus(normalizeAuthBootstrapError(error));
            }
        }
    }, []);

    const createExtensionToken = useCallback(async () => {
        return createExtensionTokenRequest();
    }, []);

    const value = useMemo<AuthContextValue>(
        () => ({
            loading,
            status,
            refreshStatus,
            login,
            signup,
            logout,
            createExtensionToken,
        }),
        [loading, status, refreshStatus, login, signup, logout, createExtensionToken],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

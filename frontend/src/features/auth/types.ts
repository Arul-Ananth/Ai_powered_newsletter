export interface AuthStatusResponse {
    message: string;
    user_id?: number;
    full_name?: string | null;
    email?: string | null;
    trusted_lan_mode: boolean;
    auth_mode: string;
    authenticated: boolean;
    provider?: string | null;
    requires_login: boolean;
    session_token?: string | null;
}

export interface ExtensionTokenResponse {
    token: string;
    expires_at: string;
}

export interface AuthContextValue {
    loading: boolean;
    status: AuthStatusResponse | null;
    refreshStatus: () => Promise<void>;
    login: (email: string, password: string, rememberSession: boolean) => Promise<AuthStatusResponse>;
    signup: (fullName: string, email: string, password: string, rememberSession: boolean) => Promise<AuthStatusResponse>;
    logout: () => Promise<void>;
    createExtensionToken: () => Promise<ExtensionTokenResponse>;
}

export function buildOfflineAuthStatus(message: string): AuthStatusResponse {
    return {
        message,
        trusted_lan_mode: false,
        auth_mode: 'offline',
        authenticated: false,
        provider: null,
        requires_login: false,
        session_token: null,
    };
}

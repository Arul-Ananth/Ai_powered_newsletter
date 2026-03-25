const AUTH_SESSION_STORAGE_KEY = 'lumeward_session_token';
const AUTH_PERSISTENT_STORAGE_KEY = 'lumeward_persistent_session_token';

export function getSessionToken(): string | null {
    return localStorage.getItem(AUTH_PERSISTENT_STORAGE_KEY) || sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
}

export function setSessionToken(token: string, rememberSession: boolean): void {
    if (rememberSession) {
        localStorage.setItem(AUTH_PERSISTENT_STORAGE_KEY, token);
        sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
        return;
    }
    sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, token);
    localStorage.removeItem(AUTH_PERSISTENT_STORAGE_KEY);
}

export function clearSessionToken(): void {
    localStorage.removeItem(AUTH_PERSISTENT_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
}

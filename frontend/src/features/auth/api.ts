import type { AuthStatusResponse, ExtensionTokenResponse } from './types';
import { apiRequest } from '../../services/http';

export async function getAuthStatus(): Promise<AuthStatusResponse> {
    return apiRequest<AuthStatusResponse>('/auth/status');
}

export async function signup(fullName: string, email: string, password: string, rememberSession: boolean): Promise<AuthStatusResponse> {
    return apiRequest<AuthStatusResponse>('/auth/signup', {
        method: 'POST',
        body: {
            full_name: fullName,
            email,
            password,
            remember_session: rememberSession,
        },
    });
}

export async function login(email: string, password: string, rememberSession: boolean): Promise<AuthStatusResponse> {
    return apiRequest<AuthStatusResponse>('/auth/login', {
        method: 'POST',
        body: { email, password, remember_session: rememberSession },
    });
}

export async function logout(): Promise<void> {
    await apiRequest<{ message: string }>('/auth/logout', {
        method: 'POST',
    });
}

export async function createExtensionToken(): Promise<ExtensionTokenResponse> {
    return apiRequest<ExtensionTokenResponse>('/auth/extension-token', {
        method: 'POST',
    });
}

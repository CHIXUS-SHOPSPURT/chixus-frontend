/**
 * CHIXUS Unified Backend & WebSocket Configuration
 * 
 * Supports configurable endpoints via environment variables:
 * - VITE_BACKEND_URL or VITE_FASTAPI_URL or VITE_API_URL
 *   (e.g., http://localhost:8000 or https://api.chixus.network)
 * - VITE_WS_URL or VITE_FASTAPI_WS_URL
 *   (e.g., ws://localhost:8000/ws/rear-camera-stream or wss://api.chixus.network/ws/rear-camera-stream)
 * 
 * When variables are unset, requests use relative same-origin routing.
 */

export const DEFAULT_BACKEND_URL = 'https://chixus-backend.onrender.com';

function isProxiedPreviewOrigin(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const host = (window.location?.hostname || '').toLowerCase();
    // AI Studio / Cloud Run dev preview origins are rejected by external CORS allowlists,
    // so route through the same-origin Express proxy in server.ts.
    return /\.run\.app$/i.test(host);
  } catch {
    return false;
  }
}

function isSafeConfiguredEnvUrl(rawUrl?: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  // Ignore AI Studio Cloud Run container's built-in control-plane-api port 8000 env var
  if (/^(https?|wss?):\/\/(localhost|127\.0\.0\.1):8000(\/|$)/i.test(trimmed)) {
    return false;
  }
  // Never resolve loopback env URLs when hosted on a public HTTPS origin (e.g. Vercel)
  try {
    if (
      typeof window !== 'undefined' &&
      window.location?.protocol === 'https:' &&
      /^(https?|wss?):\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(trimmed)
    ) {
      return false;
    }
  } catch {}
  return true;
}

export function getBackendBaseUrl(): string {
  // Check user-configured override in localStorage first
  try {
    if (typeof localStorage !== 'undefined') {
      const custom = localStorage.getItem('chixus_custom_backend_url');
      if (custom && custom.trim()) {
        return custom.trim().replace(/\/+$/, '');
      }
    }
  } catch {}

  // Use same-origin server.ts proxy when running inside AI Studio preview hosts
  if (isProxiedPreviewOrigin()) {
    return '';
  }

  // Check Vite environment variables
  const metaEnv = (import.meta as { env?: Record<string, string | undefined> })?.env;
  const envUrl =
    metaEnv?.VITE_BACKEND_URL ||
    metaEnv?.VITE_RENDER_URL ||
    metaEnv?.VITE_FASTAPI_URL ||
    metaEnv?.VITE_API_URL ||
    '';

  if (isSafeConfiguredEnvUrl(envUrl)) {
    return envUrl.trim().replace(/\/+$/, '');
  }

  // Default to production Render FastAPI backend
  return DEFAULT_BACKEND_URL;
}

export function getWebSocketUrl(): string {
  // Check user-configured backend override first so WS stays aligned with custom backend
  const baseUrl = getBackendBaseUrl();
  if (baseUrl) {
    try {
      const parsed = new URL(baseUrl);
      const wsProto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${wsProto}//${parsed.host}/ws/rear-camera-stream`;
    } catch {}
  }

  // If on proxied preview origin, connect WebSocket via same-origin server.ts bridge
  if (isProxiedPreviewOrigin() && typeof window !== 'undefined') {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws/rear-camera-stream`;
  }

  // Check explicit environment variable
  const metaEnv = (import.meta as { env?: Record<string, string | undefined> })?.env;
  const envWs =
    metaEnv?.VITE_WS_URL ||
    metaEnv?.VITE_RENDER_WS_URL ||
    metaEnv?.VITE_FASTAPI_WS_URL ||
    '';
  if (isSafeConfiguredEnvUrl(envWs)) {
    return envWs.trim();
  }

  return 'wss://chixus-backend.onrender.com/ws/rear-camera-stream';
}

export const AUTH_TOKEN_STORAGE_KEY = 'chixus_auth_token_v1';

export function getAuthToken(): string {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || '';
    }
  } catch {}
  return '';
}

export function setAuthToken(token: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      if (token && token.trim()) {
        localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token.trim());
      } else {
        localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      }
    }
  } catch {}
}

export function clearAuthToken(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {}
}

export function getAuthHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extraHeaders
  };
}

export function getAuthMultipartHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
  const token = getAuthToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extraHeaders
  };
}

export const API_ENDPOINTS = {
  HEALTH: () => `${getBackendBaseUrl()}/health`,
  STATUS: () => `${getBackendBaseUrl()}/api/status`,
  INSPECT_SCAN: () => `${getBackendBaseUrl()}/api/v1/inspect-scan`,
  INSPECT_LAB_GALLERY_UPLOAD: () => `${getBackendBaseUrl()}/api/v1/inspect-lab/gallery-upload`,
  INSPECT_LAB_CASE: (caseId: string) => `${getBackendBaseUrl()}/api/v1/inspect-lab/cases/${encodeURIComponent(caseId)}`,
  INSPECT_LAB_MEASUREMENTS: (caseId: string) => `${getBackendBaseUrl()}/api/v1/inspect-lab/cases/${encodeURIComponent(caseId)}/measurements`,
  INSPECT_LAB_ASSESS: (caseId: string) => `${getBackendBaseUrl()}/api/v1/inspect-lab/cases/${encodeURIComponent(caseId)}/assess`,
  VERIFY_SAFETY: () => `${getBackendBaseUrl()}/inspect/verify-safety`,
  WS_TICKET: () => `${getBackendBaseUrl()}/api/ws/ticket`,
  INSPECTIONS_MEDIA_DELETE: (mediaId: string) =>
    `${getBackendBaseUrl()}/api/inspections/media/${encodeURIComponent(mediaId)}`,
  USER_SEARCH: (query: string) => `${getBackendBaseUrl()}/api/users/search?q=${encodeURIComponent(query)}`,
  USERS_LIST: () => `${getBackendBaseUrl()}/api/users`,
  OPERATORS: () => `${getBackendBaseUrl()}/api/operators`,
  USER_PROFILE: (userId: string) => `${getBackendBaseUrl()}/api/users/profile/${encodeURIComponent(userId)}`,
  USERS_PROFILE_UPDATE: () => `${getBackendBaseUrl()}/api/users/profile`,
  CONNECTIONS: () => `${getBackendBaseUrl()}/api/connections`,
  CONNECTIONS_ALL: () => `${getBackendBaseUrl()}/api/connections/all`,
  CONNECTIONS_REQUEST: () => `${getBackendBaseUrl()}/api/connections/request`,
  CONNECTIONS_STATUS: (requestId: string | number) =>
    `${getBackendBaseUrl()}/api/connections/${encodeURIComponent(String(requestId))}/status`,
  AUTH_LOGIN: () => `${getBackendBaseUrl()}/api/auth/login`,
  AUTH_REGISTER: () => `${getBackendBaseUrl()}/api/auth/register`,
  AUTH_LOGOUT: () => `${getBackendBaseUrl()}/api/auth/logout`,
  AUTH_SEND_CODE: () => `${getBackendBaseUrl()}/api/auth/send-verification-code`,
  AUTH_VERIFY_CODE: () => `${getBackendBaseUrl()}/api/auth/verify-code`,
  AUTH_RECOVER_ID: () => `${getBackendBaseUrl()}/api/auth/recover-id`,
  AUTH_FORGOT_PASSWORD_REQUEST: () => `${getBackendBaseUrl()}/api/auth/forgot-password/request`,
  AUTH_FORGOT_PASSWORD_CONFIRM: () => `${getBackendBaseUrl()}/api/auth/forgot-password/confirm`,
  ACCOUNT_ME: () => `${getBackendBaseUrl()}/api/account/me`,
  SETTINGS_PREFERENCES: () => `${getBackendBaseUrl()}/api/settings/preferences`,
  ACCOUNT_CHANGE_PHONE_REQUEST: () => `${getBackendBaseUrl()}/api/account/change-phone/request`,
  ACCOUNT_CHANGE_PHONE_CONFIRM: () => `${getBackendBaseUrl()}/api/account/change-phone/confirm`,
  ACCOUNT_CHANGE_EMAIL_REQUEST: () => `${getBackendBaseUrl()}/api/account/change-email/request`,
  ACCOUNT_CHANGE_EMAIL_CONFIRM: () => `${getBackendBaseUrl()}/api/account/change-email/confirm`,
  ACCOUNT_CHANGE_PASSWORD: () => `${getBackendBaseUrl()}/api/account/change-password`,
  POSTS: () => `${getBackendBaseUrl()}/api/posts`,
  FEED_POSTS: () => `${getBackendBaseUrl()}/api/feed/posts`,
  POST_BY_ID: (postId: string | number) => `${getBackendBaseUrl()}/api/posts/${encodeURIComponent(String(postId))}`,
  POST_REPOST: (postId: string | number) => `${getBackendBaseUrl()}/api/posts/${encodeURIComponent(String(postId))}/repost`,
  POST_LIKE: (postId: string | number) => `${getBackendBaseUrl()}/api/posts/${encodeURIComponent(String(postId))}/like`,
  NOTIFICATIONS: (operatorId?: string) =>
    operatorId
      ? `${getBackendBaseUrl()}/api/notifications?operator_id=${encodeURIComponent(operatorId)}`
      : `${getBackendBaseUrl()}/api/notifications`,
  NOTIFICATIONS_MARK_READ: () => `${getBackendBaseUrl()}/api/notifications/mark-read`,
  NOTIFICATIONS_READ_ONE: (notifId: string | number) =>
    `${getBackendBaseUrl()}/api/notifications/${encodeURIComponent(String(notifId))}/read`,
  PRESENCE_HEARTBEAT: () => `${getBackendBaseUrl()}/api/presence/heartbeat`,
  PRESENCE_ONLINE_USERS: () => `${getBackendBaseUrl()}/api/presence/online-users`,
  MESSAGES_SEND: () => `${getBackendBaseUrl()}/api/direct-messages/send`,
  MESSAGES_HISTORY: () => `${getBackendBaseUrl()}/api/direct-messages/history`,
  SCANS: () => `${getBackendBaseUrl()}/api/scans`,
  INSPECTIONS: () => `${getBackendBaseUrl()}/api/inspections`,
  METRICS_SUMMARY: () => `${getBackendBaseUrl()}/api/metrics/summary`,
  METRICS_DASHBOARD: (nodeId?: string) =>
    nodeId
      ? `${getBackendBaseUrl()}/api/metrics/dashboard?node_id=${encodeURIComponent(nodeId)}`
      : `${getBackendBaseUrl()}/api/metrics/dashboard`,
  POLICIES: () => `${getBackendBaseUrl()}/api/policies`,
  AI_CHAT: () => `${getBackendBaseUrl()}/api/ai/chixus-chat`,
  AI_QORVEX_CHAT: () => `${getBackendBaseUrl()}/api/ai/qorvex-chat`,
  AI_SCAN_ANALYZE: () => `${getBackendBaseUrl()}/api/ai/scan-analyze`,
  SUPPORT_TICKET: () => `${getBackendBaseUrl()}/api/support/ticket`,
  SUPPORT_CONTACT: () => `${getBackendBaseUrl()}/api/support/contact`
};

const INTERNAL_ERROR_PATTERN =
  /traceback|exception|typeerror|referenceerror|syntaxerror|econnrefused|enotfound|etimedout|sqlite|postgres|prisma|drizzle|sqlstate|stack\s*trace|undefined is not|cannot read propert|unexpected token|internal server error|http\s*50\d|127\.0\.0\.1|localhost:\d+/i;

/**
 * Ensures users only see clean, human-readable cloud disconnect reasons — never raw internal errors.
 */
export function sanitizeCloudFallbackReason(rawReason?: unknown, statusCode?: number): string {
  const candidate = typeof rawReason === 'string' ? rawReason.trim() : '';
  if (candidate && candidate.length <= 260 && !INTERNAL_ERROR_PATTERN.test(candidate)) {
    return candidate;
  }
  if (statusCode === 503) {
    return 'CHIXUS Cloud is temporarily paused for maintenance or high load. Please retry in a moment.';
  }
  if (statusCode === 429) {
    return 'CHIXUS Cloud is receiving high traffic right now. Please wait a few seconds and try again.';
  }
  if (statusCode === 401 || statusCode === 403) {
    return 'Your cloud session could not be verified or has expired. Please sign in again to continue.';
  }
  if (typeof statusCode === 'number' && statusCode >= 500) {
    return 'CHIXUS Cloud services are temporarily unavailable. Your workspace remains safe in the cloud — please retry shortly.';
  }
  return 'Unable to establish a live sync link with CHIXUS Cloud. Please check your internet connection and try again.';
}



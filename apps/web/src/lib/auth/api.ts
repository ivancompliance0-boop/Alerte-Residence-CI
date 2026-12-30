const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  const token = typeof window !== 'undefined' ? localStorage.getItem('ar_access_token') : null;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response = await fetch(url, {
    ...options,
    headers,
  });

  // Gestion du renouvellement de token transparent sur 401
  if (response.status === 401 && typeof window !== 'undefined') {
    const refreshToken = localStorage.getItem('ar_refresh_token');
    if (refreshToken) {
      try {
        const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });

        if (refreshRes.ok) {
          const data = await refreshRes.json();
          localStorage.setItem('ar_access_token', data.accessToken);
          localStorage.setItem('ar_refresh_token', data.refreshToken);

          // Rejouer la requête d'origine avec le nouveau token
          headers['Authorization'] = `Bearer ${data.accessToken}`;
          response = await fetch(url, {
            ...options,
            headers,
          });
        } else {
          // Token expiré définitivement
          localStorage.removeItem('ar_access_token');
          localStorage.removeItem('ar_refresh_token');
          localStorage.removeItem('ar_user');
        }
      } catch (e) {
        // En cas d'échec réseau, on continue
      }
    }
  }

  if (!response.ok) {
    let errorMsg = `Erreur ${response.status}`;
    try {
      const errorJson = await response.json();
      errorMsg = errorJson.message || errorJson.error || errorMsg;
    } catch (e) {
      errorMsg = await response.text();
    }
    const error = new Error(Array.isArray(errorMsg) ? errorMsg.join(' ') : errorMsg) as Error & { status?: number };
    error.status = response.status;
    throw error;
  }

  return response.json();
}

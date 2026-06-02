const CIPHERNET_ACCESS_TOKEN_KEY = 'token';

export function setToken(token: string) {
  localStorage.setItem(CIPHERNET_ACCESS_TOKEN_KEY, token);
}

export function getToken(): string | null {
  return localStorage.getItem(CIPHERNET_ACCESS_TOKEN_KEY);
}

export function removeToken() {
  localStorage.removeItem(CIPHERNET_ACCESS_TOKEN_KEY);
}

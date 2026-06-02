import { removeToken } from './token';

export interface AuthUser {
  id: number;
  username: string;
  display_name: string;
  created_at: string;
  public_key?: string | null;
}

const CIPHERNET_CURRENT_USER_KEY = 'ciphernet_current_user';

let currentUser: AuthUser | null = null;

export function getCurrentUser(): AuthUser | null {
  if (currentUser) {
    return currentUser;
  }

  const storedUser = localStorage.getItem(CIPHERNET_CURRENT_USER_KEY);

  if (!storedUser) {
    return null;
  }

  try {
    currentUser = JSON.parse(storedUser) as AuthUser;
    return currentUser;
  } catch {
    localStorage.removeItem(CIPHERNET_CURRENT_USER_KEY);
    return null;
  }
}

export function setCurrentUser(user: AuthUser) {
  currentUser = user;
  localStorage.setItem(CIPHERNET_CURRENT_USER_KEY, JSON.stringify(user));
}

export function removeCurrentUser() {
  currentUser = null;
  localStorage.removeItem(CIPHERNET_CURRENT_USER_KEY);
}

export function logout() {
  removeToken();
  removeCurrentUser();
  window.location.replace('/login');
}

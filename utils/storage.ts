import * as SecureStore from 'expo-secure-store';

export type StoredUser = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  isAdmin?: boolean;
};

const TOKEN_KEY = 'mytraAuthToken';
const USER_KEY = 'mytraAuthUser';
const ACTIVITY_KEY = 'mytraRecentProductViews';
const memoryStore = new Map<string, string>();

const canUseSecureStore = async () => {
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
};

const setItem = async (key: string, value: string) => {
  if (await canUseSecureStore()) {
    await SecureStore.setItemAsync(key, value);
    return;
  }

  memoryStore.set(key, value);
};

const getItem = async (key: string) => {
  if (await canUseSecureStore()) {
    return SecureStore.getItemAsync(key);
  }

  return memoryStore.get(key) ?? null;
};

const deleteItem = async (key: string) => {
  if (await canUseSecureStore()) {
    await SecureStore.deleteItemAsync(key);
    return;
  }

  memoryStore.delete(key);
};

export const saveAuthData = async (token: string, user: StoredUser) => {
  await setItem(TOKEN_KEY, token);
  await setItem(USER_KEY, JSON.stringify(user));
};

export const getAuthToken = async () => {
  return getItem(TOKEN_KEY);
};

export const getStoredUser = async () => {
  const userJson = await getItem(USER_KEY);

  if (!userJson) {
    return null;
  }

  try {
    return JSON.parse(userJson) as StoredUser;
  } catch {
    await deleteItem(USER_KEY);
    return null;
  }
};

export const getStoredAuth = async () => {
  const [token, user] = await Promise.all([getAuthToken(), getStoredUser()]);

  if (!token || !user) {
    return null;
  }

  return { token, user };
};

export const removeAuthData = async () => {
  await Promise.all([deleteItem(TOKEN_KEY), deleteItem(USER_KEY)]);
};

export type LocalProductView = { productId: string; viewedAt: string };

export const getLocalProductViews = async (): Promise<LocalProductView[]> => {
  const stored = await getItem(ACTIVITY_KEY);
  if (!stored) return [];

  try {
    const views = JSON.parse(stored) as LocalProductView[];
    return Array.isArray(views) ? views.slice(0, 20) : [];
  } catch {
    await deleteItem(ACTIVITY_KEY);
    return [];
  }
};

export const saveLocalProductView = async (productId: string, viewedAt = new Date()) => {
  const existing = await getLocalProductViews();
  const next = [
    { productId, viewedAt: viewedAt.toISOString() },
    ...existing.filter((view) => view.productId !== productId),
  ].slice(0, 20);
  await setItem(ACTIVITY_KEY, JSON.stringify(next));
  return next;
};

export const clearLocalProductViews = async () => deleteItem(ACTIVITY_KEY);

import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { getAuthToken } from './storage';

export type User = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  isAdmin?: boolean;
};

export type Product = {
  _id: string;
  legacyId?: number;
  name: string;
  brand: string;
  category: string;
  subcategory: string;
  price: number;
  originalPrice: number;
  discount: string;
  description: string;
  sizes: string[];
  colors?: string[];
  images: string[];
  stock: number;
  rating: number;
  featured: boolean;
};

export type Category = {
  id: string;
  name: string;
  image: string;
  subcategories: string[];
  productCount: number;
};

export type CartItem = {
  _id: string;
  product: Product;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  priceChanged: boolean;
  unavailable: boolean;
};

export type CartResponse = {
  items: CartItem[];
  savedForLater: CartItem[];
  issues: Array<{ itemId: string; type: 'price_changed' | 'unavailable'; message: string }>;
  summary: {
    subtotal: number;
    delivery: number;
    total: number;
    count: number;
  };
};

const normalizeCartResponse = (payload: Partial<CartResponse>): CartResponse => ({
  items: payload.items ?? [],
  savedForLater: payload.savedForLater ?? [],
  issues: payload.issues ?? [],
  summary: payload.summary ?? { subtotal: 0, delivery: 0, total: 0, count: 0 },
});

export type WishlistItem = {
  _id: string;
  product: Product;
};

export type ProductActivity = { _id: string; product: Product; viewedAt: string };
export type ActivityResponse = {
  recent: ProductActivity[];
  continueShopping: ProductActivity[];
};

export type Order = {
  _id: string;
  orderNumber: string;
  items: Array<{
    product?: string;
    name: string;
    brand: string;
    image: string;
    size: string;
    price: number;
    quantity: number;
  }>;
  shippingAddress: {
    name: string;
    address: string;
    apartment?: string;
    city: string;
    state: string;
    zipcode: string;
    country: string;
  };
  paymentMethod: {
    type: string;
    label: string;
    last4: string;
  };
  subtotal: number;
  delivery: number;
  total: number;
  status: string;
  tracking: Array<{
    status: string;
    location: string;
    timestamp: string;
  }>;
  createdAt: string;
};

const defaultBaseUrl = () => {
  if (Platform.OS === 'android') {
    return 'https://mytra-clone.onrender.com/api';
  }

  return 'https://mytra-clone.onrender.com/api';
};

export const API_BASE_URL =
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ?? defaultBaseUrl();

// Enable after the backend containing /api/activity has been deployed.
export const ACTIVITY_API_ENABLED =
  Constants.expoConfig?.extra?.activityApiEnabled === true;

type RequestOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
};

const apiRequest = async <T>(path: string, options: RequestOptions = {}) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (options.auth) {
    const token = await getAuthToken();

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  let data: unknown = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      const hint = text.trimStart().startsWith('<')
        ? 'The configured API returned an HTML page. Make sure the backend is deployed and API URL is correct.'
        : 'The configured API returned an invalid response.';
      throw new Error(`${hint} (${response.status} from ${API_BASE_URL}${path})`);
    }
  }

  if (!response.ok) {
    const message = typeof data === 'object' && data && 'message' in data
      ? String(data.message)
      : 'Request failed';
    throw new Error(message);
  }

  return data as T;
};

export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    apiRequest<{ token: string; user: User }>('/users/register', {
      method: 'POST',
      body,
    }),
  login: (body: { email: string; password: string }) =>
    apiRequest<{ token: string; user: User }>('/users/login', {
      method: 'POST',
      body,
    }),
  profile: () => apiRequest<{ user: User }>('/users/profile', { auth: true }),
  updateProfile: (body: Partial<User> & { password?: string }) =>
    apiRequest<{ user: User }>('/users/profile', {
      method: 'PUT',
      body,
      auth: true,
    }),
};

export const productApi = {
  list: (params: { search?: string; category?: string; featured?: boolean } = {}) => {
    const query = new URLSearchParams();

    if (params.search) query.set('search', params.search);
    if (params.category) query.set('category', params.category);
    if (params.featured) query.set('featured', 'true');

    const suffix = query.toString() ? `?${query.toString()}` : '';
    return apiRequest<Product[]>(`/products${suffix}`);
  },
  get: (id: string) => apiRequest<Product>(`/products/${id}`),
  categories: () => apiRequest<Category[]>('/products/categories'),
};

export const cartApi = {
  get: () => apiRequest<Partial<CartResponse>>('/cart', { auth: true }).then(normalizeCartResponse),
  add: (body: { productId: string; size: string; color?: string; quantity?: number }) =>
    apiRequest<Partial<CartResponse>>('/cart', { method: 'POST', body, auth: true }).then(normalizeCartResponse),
  update: (itemId: string, quantity: number) =>
    apiRequest<Partial<CartResponse>>(`/cart/${itemId}`, {
      method: 'PUT',
      body: { quantity },
      auth: true,
    }).then(normalizeCartResponse),
  remove: (itemId: string) =>
    apiRequest<Partial<CartResponse>>(`/cart/${itemId}`, { method: 'DELETE', auth: true }).then(normalizeCartResponse),
  clear: () => apiRequest<Partial<CartResponse>>('/cart', { method: 'DELETE', auth: true }).then(normalizeCartResponse),
  validate: () => apiRequest<Partial<CartResponse> & { valid?: boolean }>('/cart/validate', { method: 'POST', auth: true }).then((payload) => ({ ...normalizeCartResponse(payload), valid: payload.valid ?? true })),
  acceptPriceChanges: () => apiRequest<Partial<CartResponse>>('/cart/accept-price-changes', { method: 'POST', auth: true }).then(normalizeCartResponse),
  saveForLater: (itemId: string) => apiRequest<Partial<CartResponse>>(`/cart/${itemId}/save`, { method: 'POST', auth: true }).then(normalizeCartResponse),
  moveToCart: (itemId: string) => apiRequest<Partial<CartResponse>>(`/cart/saved/${itemId}/move-to-cart`, { method: 'POST', auth: true }).then(normalizeCartResponse),
  removeSaved: (itemId: string) => apiRequest<Partial<CartResponse>>(`/cart/saved/${itemId}`, { method: 'DELETE', auth: true }).then(normalizeCartResponse),
};

export const wishlistApi = {
  get: () => apiRequest<{ items: WishlistItem[] }>('/wishlist', { auth: true }),
  add: (productId: string) =>
    apiRequest<{ items: WishlistItem[] }>(`/wishlist/${productId}`, {
      method: 'POST',
      auth: true,
    }),
  remove: (productId: string) =>
    apiRequest<{ items: WishlistItem[] }>(`/wishlist/${productId}`, {
      method: 'DELETE',
      auth: true,
    }),
};

export const activityApi = {
  get: () => apiRequest<ActivityResponse>('/activity', { auth: true }),
  view: (productId: string, viewedAt: string) =>
    apiRequest<ActivityResponse>('/activity/view', {
      method: 'POST', body: { productId, viewedAt }, auth: true,
    }),
  merge: (views: Array<{ productId: string; viewedAt: string }>) =>
    apiRequest<ActivityResponse>('/activity/merge', {
      method: 'POST', body: { views }, auth: true,
    }),
};

export const orderApi = {
  list: () => apiRequest<Order[]>('/orders', { auth: true }),
  create: (body: {
    shippingAddress: Order['shippingAddress'];
    paymentMethod: Partial<Order['paymentMethod']>;
  }) =>
    apiRequest<Order>('/orders', {
      method: 'POST',
      body,
      auth: true,
    }),
};

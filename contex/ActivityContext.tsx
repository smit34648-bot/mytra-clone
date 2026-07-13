import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useAuth } from '@/contex/AuthContext';
import { ACTIVITY_API_ENABLED, activityApi, productApi, type Product, type ProductActivity } from '@/utils/api';
import {
  clearLocalProductViews,
  getLocalProductViews,
  saveLocalProductView,
  type LocalProductView,
} from '@/utils/storage';

type ActivityContextType = {
  recent: ProductActivity[];
  continueShopping: ProductActivity[];
  isLoading: boolean;
  recordView: (product: Product) => Promise<void>;
  refreshActivity: () => Promise<void>;
};

const ActivityContext = createContext<ActivityContextType | undefined>(undefined);

const localViewsToActivity = async (views: LocalProductView[]): Promise<ProductActivity[]> => {
  const products = await Promise.all(
    views.map(async (view) => {
      try {
        return { product: await productApi.get(view.productId), viewedAt: view.viewedAt };
      } catch {
        return null;
      }
    })
  );

  return products
    .filter((entry): entry is { product: Product; viewedAt: string } => Boolean(entry))
    .map((entry) => ({ _id: entry.product._id, ...entry }));
};

export const ActivityProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [recent, setRecent] = useState<ProductActivity[]>([]);
  const [continueShopping, setContinueShopping] = useState<ProductActivity[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const applyPayload = useCallback((payload: { recent: ProductActivity[]; continueShopping: ProductActivity[] }) => {
    setRecent(payload.recent);
    setContinueShopping(payload.continueShopping);
  }, []);

  const refreshActivity = useCallback(async () => {
    if (!isAuthenticated || !ACTIVITY_API_ENABLED) {
      const local = await localViewsToActivity(await getLocalProductViews());
      setRecent(local);
      setContinueShopping(local);
      return;
    }

    try {
      applyPayload(await activityApi.get());
    } catch {
      // A previous app version may point at a backend that has not deployed
      // activity routes yet. Keep the app functional with device history.
      const local = await localViewsToActivity(await getLocalProductViews());
      setRecent(local);
      setContinueShopping(local);
    }
  }, [applyPayload, isAuthenticated]);

  useEffect(() => {
    if (isAuthLoading) return;
    let active = true;

    const load = async () => {
      try {
        if (isAuthenticated && ACTIVITY_API_ENABLED) {
          const localViews = await getLocalProductViews();
          const payload = localViews.length
            ? await activityApi.merge(localViews)
            : await activityApi.get();
          if (localViews.length) await clearLocalProductViews();
          if (active) applyPayload(payload);
        } else {
          const local = await localViewsToActivity(await getLocalProductViews());
          if (active) {
            setRecent(local);
            setContinueShopping(local);
          }
        }
      } catch {
        // Offline users retain their local history and it will merge on the next login.
      } finally {
        if (active) setIsLoading(false);
      }
    };

    setIsLoading(true);
    void load();
    return () => { active = false; };
  }, [applyPayload, isAuthenticated, isAuthLoading]);

  useEffect(() => {
    if (!isAuthenticated || !ACTIVITY_API_ENABLED) return;
    // Keep device histories fresh without requiring a WebSocket service.
    const timer = setInterval(() => { void refreshActivity(); }, 5000);
    return () => clearInterval(timer);
  }, [isAuthenticated, refreshActivity]);

  const recordView = useCallback(async (product: Product) => {
    const viewedAt = new Date();
    await saveLocalProductView(product._id, viewedAt);
    const optimistic: ProductActivity = { _id: product._id, product, viewedAt: viewedAt.toISOString() };
    setRecent((current) => [optimistic, ...current.filter((entry) => entry.product._id !== product._id)].slice(0, 20));
    setContinueShopping((current) => [optimistic, ...current.filter((entry) => entry.product._id !== product._id)].slice(0, 20));

    if (!isAuthenticated || !ACTIVITY_API_ENABLED) return;
    try {
      applyPayload(await activityApi.view(product._id, viewedAt.toISOString()));
    } catch {
      // The local record is intentionally retained for the next synchronization.
    }
  }, [applyPayload, isAuthenticated]);

  const value = useMemo(() => ({ recent, continueShopping, isLoading, recordView, refreshActivity }), [continueShopping, isLoading, recent, recordView, refreshActivity]);
  return <ActivityContext.Provider value={value}>{children}</ActivityContext.Provider>;
};

export const useActivity = () => {
  const context = useContext(ActivityContext);
  if (!context) throw new Error('useActivity must be used inside ActivityProvider');
  return context;
};

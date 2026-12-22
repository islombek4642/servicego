import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { storage } from '@/lib/storage';
import { INITIAL_PROVIDERS, INITIAL_REQUESTS, INITIAL_REVIEWS } from '@/lib/mockData';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  DistrictKey,
  Provider,
  RequestStatus,
  Review,
  ServiceCategory,
  ServiceRequest,
  UserSession,
} from '@/lib/types';

const DEMO_STORAGE_KEY = 'service_go_demo_state_v1';

interface CreateRequestInput {
  providerId: string;
  providerName: string;
  category: ServiceCategory;
  title: string;
  description: string;
  district: DistrictKey;
  address: string;
  clientPhone: string;
  preferredDate: string;
}

interface UpsertProviderInput {
  fullName: string;
  category: ServiceCategory;
  district: DistrictKey;
  phone: string;
  hourlyRateUzs: number;
  bio: string;
  skills: string[];
  isAvailable: boolean;
}

interface AddReviewInput {
  requestId?: string;
  providerId: string;
  rating: number;
  comment: string;
}

interface AppDataContextValue {
  providers: Provider[];
  requests: ServiceRequest[];
  reviews: Review[];
  session: UserSession;
  myProviderId: string | null;
  loading: boolean;
  isSupabaseLive: boolean;
  createRequest: (input: CreateRequestInput) => Promise<void>;
  updateRequestStatus: (id: string, status: RequestStatus) => Promise<void>;
  upsertProviderProfile: (input: UpsertProviderInput) => Promise<void>;
  addReview: (input: AddReviewInput) => Promise<void>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, fullName: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const DEMO_USER: UserSession = {
  id: 'demo-client',
  email: 'demo@servicego.uz',
  fullName: 'Mehmon / Guest',
  isDemo: true,
};

const AVATAR_COLORS = ['#0284C7', '#D97706', '#4F46E5', '#059669', '#DC2626', '#7C3AED'];

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [providers, setProviders] = useState<Provider[]>(INITIAL_PROVIDERS);
  const [requests, setRequests] = useState<ServiceRequest[]>(INITIAL_REQUESTS);
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [session, setSession] = useState<UserSession>(DEMO_USER);
  const [myProviderId, setMyProviderId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const persistDemo = useCallback(
    (nextProviders: Provider[], nextRequests: ServiceRequest[], nextReviews: Review[], nextMyProviderId: string | null) => {
      storage.setItem(
        DEMO_STORAGE_KEY,
        JSON.stringify({
          providers: nextProviders,
          requests: nextRequests,
          reviews: nextReviews,
          myProviderId: nextMyProviderId,
        })
      ).catch(() => {});
    },
    []
  );

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      if (isSupabaseConfigured && supabase) {
        try {
          const [{ data: authData }, { data: provRows }, { data: revRows }] = await Promise.all([
            supabase.auth.getUser(),
            supabase.from('providers').select('*').order('rating_avg', { ascending: false }),
            supabase.from('reviews').select('*').order('created_at', { ascending: false }),
          ]);

          if (!active) return;

          if (authData.user) {
            setSession({
              id: authData.user.id,
              email: authData.user.email ?? '',
              fullName: (authData.user.user_metadata?.full_name as string) || authData.user.email || 'User',
              isDemo: false,
            });
          }

          if (provRows && provRows.length > 0) {
            const mapped: Provider[] = provRows.map((r, idx) => ({
              id: r.id,
              userId: r.user_id,
              fullName: r.full_name,
              category: r.category,
              district: r.district,
              phone: r.phone,
              hourlyRateUzs: r.hourly_rate_uzs,
              bio: r.bio,
              skills: Array.isArray(r.skills) ? r.skills : [],
              responseMinutes: r.response_minutes ?? 15,
              completedJobs: r.completed_jobs ?? 0,
              ratingAvg: Number(r.rating_avg ?? 5),
              reviewsCount: r.reviews_count ?? 0,
              isVerified: Boolean(r.is_verified),
              isAvailable: Boolean(r.is_available),
              avatarColor: AVATAR_COLORS[idx % AVATAR_COLORS.length],
            }));
            setProviders(mapped);

            if (authData.user) {
              const mine = mapped.find((p) => p.userId === authData.user?.id);
              if (mine) setMyProviderId(mine.id);
            }
          }

          if (revRows && revRows.length > 0) {
            setReviews(
              revRows.map((r) => ({
                id: r.id,
                requestId: r.request_id ?? undefined,
                providerId: r.provider_id,
                authorName: r.author_name,
                rating: r.rating,
                comment: r.comment,
                createdAt: r.created_at,
              }))
            );
          }

          if (authData.user) {
            const { data: reqRows } = await supabase
              .from('service_requests')
              .select('*, providers(full_name)')
              .order('created_at', { ascending: false });

            if (reqRows && active) {
              setRequests(
                reqRows.map((r) => ({
                  id: r.id,
                  clientId: r.client_id,
                  providerId: r.provider_id,
                  providerName:
                    (r.providers as { full_name?: string } | null)?.full_name ?? 'Service Pro',
                  category: r.category,
                  title: r.title,
                  description: r.description,
                  district: r.district,
                  address: r.address,
                  clientPhone: r.client_phone,
                  preferredDate: r.preferred_date,
                  status: r.status,
                  createdAt: r.created_at,
                }))
              );
            }
          }
          setLoading(false);
          return;
        } catch {
          // Fall back to demo state if Supabase project isn't initialized yet
        }
      }

      try {
        const raw = await storage.getItem(DEMO_STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.providers)) setProviders(parsed.providers);
          if (Array.isArray(parsed.requests)) setRequests(parsed.requests);
          if (Array.isArray(parsed.reviews)) setReviews(parsed.reviews);
          if (typeof parsed.myProviderId === 'string') setMyProviderId(parsed.myProviderId);
        }
      } catch {
        // Ignore corrupted local cache
      } finally {
        if (active) setLoading(false);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const createRequest = useCallback(
    async (input: CreateRequestInput) => {
      const nextItem: ServiceRequest = {
        id: `req-${Date.now()}`,
        clientId: session.id,
        providerId: input.providerId,
        providerName: input.providerName,
        category: input.category,
        title: input.title,
        description: input.description,
        district: input.district,
        address: input.address,
        clientPhone: input.clientPhone,
        preferredDate: input.preferredDate,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      if (isSupabaseConfigured && supabase && !session.isDemo) {
        const { data, error } = await supabase
          .from('service_requests')
          .insert({
            client_id: session.id,
            provider_id: input.providerId,
            category: input.category,
            title: input.title,
            description: input.description,
            district: input.district,
            address: input.address,
            client_phone: input.clientPhone,
            preferred_date: input.preferredDate,
          })
          .select('id, created_at')
          .single();

        if (!error && data) {
          nextItem.id = data.id;
          nextItem.createdAt = data.created_at;
        }
      }

      setRequests((prev) => {
        const updated = [nextItem, ...prev];
        if (session.isDemo) persistDemo(providers, updated, reviews, myProviderId);
        return updated;
      });
    },
    [myProviderId, persistDemo, providers, reviews, session]
  );

  const updateRequestStatus = useCallback(
    async (id: string, status: RequestStatus) => {
      if (isSupabaseConfigured && supabase && !session.isDemo) {
        await supabase
          .from('service_requests')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', id);
      }

      setRequests((prev) => {
        const updated = prev.map((r) => (r.id === id ? { ...r, status } : r));
        if (session.isDemo) persistDemo(providers, updated, reviews, myProviderId);
        return updated;
      });
    },
    [myProviderId, persistDemo, providers, reviews, session.isDemo]
  );

  const upsertProviderProfile = useCallback(
    async (input: UpsertProviderInput) => {
      const existing = providers.find((p) => p.id === myProviderId);
      const nextId = existing?.id ?? `prov-${Date.now()}`;
      const nextProvider: Provider = {
        id: nextId,
        userId: session.id,
        fullName: input.fullName,
        category: input.category,
        district: input.district,
        phone: input.phone,
        hourlyRateUzs: input.hourlyRateUzs,
        bio: input.bio,
        skills: input.skills,
        responseMinutes: existing?.responseMinutes ?? 15,
        completedJobs: existing?.completedJobs ?? 0,
        ratingAvg: existing?.ratingAvg ?? 5.0,
        reviewsCount: existing?.reviewsCount ?? 0,
        isVerified: existing?.isVerified ?? false,
        isAvailable: input.isAvailable,
        avatarColor: existing?.avatarColor ?? '#2563EB',
      };

      if (isSupabaseConfigured && supabase && !session.isDemo) {
        if (existing) {
          await supabase
            .from('providers')
            .update({
              full_name: input.fullName,
              category: input.category,
              district: input.district,
              phone: input.phone,
              hourly_rate_uzs: input.hourlyRateUzs,
              bio: input.bio,
              skills: input.skills,
              is_available: input.isAvailable,
            })
            .eq('id', existing.id);
        } else {
          const { data } = await supabase
            .from('providers')
            .insert({
              user_id: session.id,
              full_name: input.fullName,
              category: input.category,
              district: input.district,
              phone: input.phone,
              hourly_rate_uzs: input.hourlyRateUzs,
              bio: input.bio,
              skills: input.skills,
              is_available: input.isAvailable,
            })
            .select('id')
            .single();
          if (data) nextProvider.id = data.id;
        }
      }

      setMyProviderId(nextProvider.id);
      setProviders((prev) => {
        const exists = prev.some((p) => p.id === nextProvider.id);
        const updated = exists
          ? prev.map((p) => (p.id === nextProvider.id ? nextProvider : p))
          : [nextProvider, ...prev];
        if (session.isDemo) persistDemo(updated, requests, reviews, nextProvider.id);
        return updated;
      });
    },
    [myProviderId, persistDemo, providers, requests, reviews, session]
  );

  const addReview = useCallback(
    async (input: AddReviewInput) => {
      const nextReview: Review = {
        id: `rev-${Date.now()}`,
        requestId: input.requestId,
        providerId: input.providerId,
        authorName: session.fullName,
        rating: input.rating,
        comment: input.comment,
        createdAt: new Date().toISOString(),
      };

      if (isSupabaseConfigured && supabase && !session.isDemo) {
        await supabase.from('reviews').insert({
          request_id: input.requestId ?? null,
          provider_id: input.providerId,
          client_id: session.id,
          author_name: session.fullName,
          rating: input.rating,
          comment: input.comment,
        });
      }

      const nextReviews = [nextReview, ...reviews];
      const providerReviews = nextReviews.filter((r) => r.providerId === input.providerId);
      const avg =
        providerReviews.reduce((acc, r) => acc + r.rating, 0) / Math.max(providerReviews.length, 1);

      const nextProviders = providers.map((p) =>
        p.id === input.providerId
          ? {
              ...p,
              ratingAvg: Number(avg.toFixed(1)),
              reviewsCount: p.reviewsCount + 1,
            }
          : p
      );

      const nextRequests = input.requestId
        ? requests.map((r) => (r.id === input.requestId ? { ...r, hasReview: true } : r))
        : requests;

      setReviews(nextReviews);
      setProviders(nextProviders);
      setRequests(nextRequests);

      if (session.isDemo) {
        persistDemo(nextProviders, nextRequests, nextReviews, myProviderId);
      }
    },
    [myProviderId, persistDemo, providers, requests, reviews, session]
  );

  const signIn = useCallback(async (email: string, password: string): Promise<string | null> => {
    if (!isSupabaseConfigured || !supabase) {
      setSession({
        id: 'demo-client',
        email: email.trim() || 'demo@servicego.uz',
        fullName: email.split('@')[0] || 'Client',
        isDemo: true,
      });
      return null;
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return error.message;
    if (data.user) {
      setSession({
        id: data.user.id,
        email: data.user.email ?? email,
        fullName: (data.user.user_metadata?.full_name as string) || email.split('@')[0],
        isDemo: false,
      });
    }
    return null;
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, fullName: string): Promise<string | null> => {
      if (!isSupabaseConfigured || !supabase) {
        setSession({
          id: 'demo-client',
          email: email.trim() || 'demo@servicego.uz',
          fullName: fullName.trim() || 'Client',
          isDemo: true,
        });
        return null;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) return error.message;
      if (data.user) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          full_name: fullName,
        });
        setSession({
          id: data.user.id,
          email: data.user.email ?? email,
          fullName,
          isDemo: false,
        });
      }
      return null;
    },
    []
  );

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setSession(DEMO_USER);
  }, []);

  return (
    <AppDataContext.Provider
      value={{
        providers,
        requests,
        reviews,
        session,
        myProviderId,
        loading,
        isSupabaseLive: isSupabaseConfigured,
        createRequest,
        updateRequestStatus,
        upsertProviderProfile,
        addReview,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside AppDataProvider');
  return ctx;
}


import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { storage } from '@/lib/storage';
import { INITIAL_PROVIDERS, INITIAL_REQUESTS, INITIAL_REVIEWS, SAMPLE_PROVIDER_AVATARS } from '@/lib/mockData';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { notifyLocal, requestNotificationPermissions } from '@/lib/notifications';
import type {
  AdminUserProfile,
  DistrictKey,
  LanguageCode,
  OrderMessage,
  Provider,
  Report,
  ReportStatus,
  RequestStatus,
  Review,
  ServiceCategory,
  ServiceRequest,
  UserRole,
  UserSession,
  VerificationStatus,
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
  latitude?: number;
  longitude?: number;
  issuePhotoUrl?: string;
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
  portfolioUrls?: string[];
  verificationStatus?: VerificationStatus;
  verificationDocUrl?: string;
  latitude?: number;
  longitude?: number;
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
  reports: Report[];
  adminUsers: AdminUserProfile[];
  orderMessages: Record<string, OrderMessage[]>;
  session: UserSession;
  myProviderId: string | null;
  loading: boolean;
  isSupabaseLive: boolean;
  createRequest: (input: CreateRequestInput) => Promise<ServiceRequest | null>;
  updateRequestStatus: (id: string, status: RequestStatus) => Promise<void>;
  upsertProviderProfile: (input: UpsertProviderInput) => Promise<void>;
  addReview: (input: AddReviewInput) => Promise<void>;
  updateProfileAvatar: (avatarUrl: string) => Promise<void>;
  updateProfile: (input: { fullName?: string; avatarUrl?: string }) => Promise<void>;
  refreshData: () => Promise<void>;
  submitReport: (input: { providerId: string; requestId?: string; reason: string; details?: string }) => Promise<void>;
  verifyProvider: (providerId: string, status: VerificationStatus) => Promise<void>;
  toggleProviderFeatured: (providerId: string, isFeatured: boolean) => Promise<void>;
  updateUserRole: (userId: string, role: UserRole) => Promise<void>;
  resolveReport: (reportId: string, status: ReportStatus) => Promise<void>;
  loadOrderMessages: (requestId: string) => Promise<void>;
  sendOrderMessage: (requestId: string, text?: string, imageUrl?: string) => Promise<void>;
  updateAgreedPrice: (requestId: string, priceUzs: number) => Promise<void>;
  activateFeaturedBoost: (days: number) => Promise<void>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, fullName: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const DEMO_USER: UserSession = {
  id: 'demo-client',
  email: 'demo@servicego.uz',
  fullName: 'Mehmon / Guest',
  role: 'client',
  isDemo: true,
};

const AVATAR_COLORS = ['#0284C7', '#D97706', '#4F46E5', '#059669', '#DC2626', '#7C3AED'];

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [providers, setProviders] = useState<Provider[]>(INITIAL_PROVIDERS);
  const [requests, setRequests] = useState<ServiceRequest[]>(INITIAL_REQUESTS);
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [reports, setReports] = useState<Report[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserProfile[]>([]);
  const [orderMessages, setOrderMessages] = useState<Record<string, OrderMessage[]>>({});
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

  const loadUserScopedData = useCallback(async (userId: string) => {
    if (!isSupabaseConfigured || !supabase) return;
    const [{ data: reqRows }, { data: reportRows }, { data: myProvRow }, { data: profileRows }] = await Promise.all([
      supabase
        .from('service_requests')
        .select('*, providers(full_name)')
        .order('created_at', { ascending: false }),
      supabase
        .from('reports')
        .select('*, providers(full_name)')
        .order('created_at', { ascending: false }),
      supabase
        .from('providers')
        .select('id')
        .eq('user_id', userId)
        .maybeSingle(),
      supabase
        .from('profiles')
        .select('id, full_name, phone, preferred_language, role, avatar_url, created_at')
        .order('created_at', { ascending: false }),
    ]);

    if (profileRows) {
      setAdminUsers(
        profileRows.map((pr) => ({
          id: pr.id,
          fullName: pr.full_name,
          phone: pr.phone ?? undefined,
          preferredLanguage: (pr.preferred_language as LanguageCode) ?? 'uz',
          role: (pr.role as UserRole) ?? 'client',
          avatarUrl: pr.avatar_url ?? undefined,
          createdAt: pr.created_at,
        }))
      );
    }

    if (myProvRow?.id) setMyProviderId(myProvRow.id);

    if (reportRows) {
      setReports(
        reportRows.map((rp) => ({
          id: rp.id,
          reporterId: rp.reporter_id ?? '',
          providerId: rp.provider_id ?? '',
          providerName: (rp.providers as { full_name?: string } | null)?.full_name ?? undefined,
          requestId: rp.request_id ?? undefined,
          reason: rp.reason,
          details: rp.details ?? '',
          status: rp.status as ReportStatus,
          createdAt: rp.created_at,
        }))
      );
    }

    if (reqRows) {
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
          latitude: typeof r.latitude === 'number' ? r.latitude : undefined,
          longitude: typeof r.longitude === 'number' ? r.longitude : undefined,
          issuePhotoUrl: r.issue_photo_url ?? undefined,
          agreedPriceUzs: typeof r.agreed_price_uzs === 'number' ? r.agreed_price_uzs : undefined,
          createdAt: r.created_at,
        }))
      );
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      if (isSupabaseConfigured && supabase) {
        try {
          const [{ data: authData }, { data: provRows }, { data: revRows }] = await Promise.all([
            supabase.auth.getUser(),
            supabase
              .from('providers')
              .select('*')
              .order('is_featured', { ascending: false })
              .order('rating_avg', { ascending: false }),
            supabase.from('reviews').select('*').order('created_at', { ascending: false }),
          ]);

          if (!active) return;

          if (authData.user) {
            const { data: profileRow } = await supabase
              .from('profiles')
              .select('role, avatar_url')
              .eq('id', authData.user.id)
              .maybeSingle();

            if (!active) return;

            if (!profileRow) {
              await supabase.from('profiles').upsert({
                id: authData.user.id,
                full_name:
                  (authData.user.user_metadata?.full_name as string) ||
                  authData.user.email ||
                  'User',
              });
            }

            setSession({
              id: authData.user.id,
              email: authData.user.email ?? '',
              fullName: (authData.user.user_metadata?.full_name as string) || authData.user.email || 'User',
              avatarUrl: profileRow?.avatar_url ?? undefined,
              role: (profileRow?.role as UserRole) ?? 'client',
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
              verificationStatus: (r.verification_status as VerificationStatus) ?? (r.is_verified ? 'verified' : 'unverified'),
              verificationDocUrl: r.verification_doc_url ?? undefined,
              portfolioUrls: Array.isArray(r.portfolio_urls) ? r.portfolio_urls : [],
              latitude: typeof r.latitude === 'number' ? r.latitude : undefined,
              longitude: typeof r.longitude === 'number' ? r.longitude : undefined,
              isFeatured: Boolean(r.is_featured),
              featuredUntil: r.featured_until ?? undefined,
              isAvailable: Boolean(r.is_available),
              avatarUrl:
                typeof r.avatar_url === 'string' && r.avatar_url
                  ? r.avatar_url
                  : SAMPLE_PROVIDER_AVATARS[idx % SAMPLE_PROVIDER_AVATARS.length],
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
                authorAvatarUrl: r.author_avatar_url ?? undefined,
                rating: r.rating,
                comment: r.comment,
                createdAt: r.created_at,
              }))
            );
          }

          if (authData.user) {
            const [{ data: reqRows }, { data: reportRows }] = await Promise.all([
              supabase
                .from('service_requests')
                .select('*, providers(full_name)')
                .order('created_at', { ascending: false }),
              supabase
                .from('reports')
                .select('*, providers(full_name)')
                .order('created_at', { ascending: false }),
            ]);

            if (reportRows && active) {
              setReports(
                reportRows.map((rp) => ({
                  id: rp.id,
                  reporterId: rp.reporter_id ?? '',
                  providerId: rp.provider_id ?? '',
                  providerName: (rp.providers as { full_name?: string } | null)?.full_name ?? undefined,
                  requestId: rp.request_id ?? undefined,
                  reason: rp.reason,
                  details: rp.details ?? '',
                  status: rp.status as ReportStatus,
                  createdAt: rp.created_at,
                }))
              );
            }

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
                  latitude: typeof r.latitude === 'number' ? r.latitude : undefined,
                  longitude: typeof r.longitude === 'number' ? r.longitude : undefined,
                  issuePhotoUrl: r.issue_photo_url ?? undefined,
                  agreedPriceUzs: typeof r.agreed_price_uzs === 'number' ? r.agreed_price_uzs : undefined,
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
        latitude: input.latitude,
        longitude: input.longitude,
        issuePhotoUrl: input.issuePhotoUrl,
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
            latitude: input.latitude ?? null,
            longitude: input.longitude ?? null,
            issue_photo_url: input.issuePhotoUrl ?? null,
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
      return nextItem;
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
        verificationStatus: input.verificationStatus ?? existing?.verificationStatus ?? 'unverified',
        verificationDocUrl: input.verificationDocUrl ?? existing?.verificationDocUrl,
        portfolioUrls: input.portfolioUrls ?? existing?.portfolioUrls ?? [],
        latitude: input.latitude ?? existing?.latitude,
        longitude: input.longitude ?? existing?.longitude,
        isFeatured: existing?.isFeatured ?? false,
        featuredUntil: existing?.featuredUntil,
        isAvailable: input.isAvailable,
        avatarColor: existing?.avatarColor ?? '#2563EB',
      };

      if (isSupabaseConfigured && supabase && !session.isDemo) {
        const payload = {
          full_name: input.fullName,
          category: input.category,
          district: input.district,
          phone: input.phone,
          hourly_rate_uzs: input.hourlyRateUzs,
          bio: input.bio,
          skills: input.skills,
          is_available: input.isAvailable,
          portfolio_urls: nextProvider.portfolioUrls ?? [],
          verification_status: nextProvider.verificationStatus ?? 'unverified',
          verification_doc_url: nextProvider.verificationDocUrl ?? null,
          latitude: nextProvider.latitude ?? null,
          longitude: nextProvider.longitude ?? null,
        };
        if (existing) {
          await supabase
            .from('providers')
            .update(payload)
            .eq('id', existing.id);
        } else {
          const { data } = await supabase
            .from('providers')
            .insert({
              user_id: session.id,
              ...payload,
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
        authorAvatarUrl: session.avatarUrl,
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
          author_avatar_url: session.avatarUrl ?? null,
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
      const { data: profileRow } = await supabase
        .from('profiles')
        .select('role, avatar_url')
        .eq('id', data.user.id)
        .maybeSingle();

      if (!profileRow) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          full_name:
            (data.user.user_metadata?.full_name as string) || email.split('@')[0],
        });
      }

      setSession({
        id: data.user.id,
        email: data.user.email ?? email,
        fullName: (data.user.user_metadata?.full_name as string) || email.split('@')[0],
        avatarUrl: profileRow?.avatar_url ?? undefined,
        role: (profileRow?.role as UserRole) ?? 'client',
        isDemo: false,
      });
      await loadUserScopedData(data.user.id);
    }
    return null;
  }, [loadUserScopedData]);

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
          role: 'client',
          isDemo: false,
        });
        await loadUserScopedData(data.user.id);
      }
      return null;
    },
    [loadUserScopedData]
  );

  const loadOrderMessages = useCallback(
    async (requestId: string) => {
      if (isSupabaseConfigured && supabase && !session.isDemo) {
        const { data, error } = await supabase
          .from('order_messages')
          .select('*')
          .eq('request_id', requestId)
          .order('created_at', { ascending: true });
        if (!error && data) {
          setOrderMessages((prev) => ({
            ...prev,
            [requestId]: data.map((m) => ({
              id: m.id,
              requestId: m.request_id,
              senderId: m.sender_id,
              senderName: m.sender_name,
              body: m.body ?? '',
              imageUrl: m.image_url ?? undefined,
              createdAt: m.created_at,
            })),
          }));
        }
      }
    },
    [session.isDemo]
  );

  const sendOrderMessage = useCallback(
    async (requestId: string, text?: string, imageUrl?: string) => {
      const cleanText = text?.trim();
      if (!cleanText && !imageUrl) return;
      const newMsg: OrderMessage = {
        id: `msg-${Date.now()}`,
        requestId,
        senderId: session.id,
        senderName: session.fullName,
        body: cleanText ?? '',
        imageUrl,
        createdAt: new Date().toISOString(),
      };

      if (isSupabaseConfigured && supabase && !session.isDemo) {
        const { data, error } = await supabase
          .from('order_messages')
          .insert({
            request_id: requestId,
            sender_id: session.id,
            sender_name: session.fullName,
            body: cleanText ?? '',
            image_url: imageUrl ?? null,
          })
          .select('id, created_at')
          .single();
        if (!error && data) {
          newMsg.id = data.id;
          newMsg.createdAt = data.created_at;
        }
      }

      setOrderMessages((prev) => ({
        ...prev,
        [requestId]: [...(prev[requestId] ?? []), newMsg],
      }));
    },
    [session.fullName, session.id, session.isDemo]
  );

  const updateAgreedPrice = useCallback(
    async (requestId: string, priceUzs: number) => {
      if (isSupabaseConfigured && supabase && !session.isDemo) {
        await supabase
          .from('service_requests')
          .update({ agreed_price_uzs: priceUzs, updated_at: new Date().toISOString() })
          .eq('id', requestId);
      }

      setRequests((prev) => {
        const updated = prev.map((r) => (r.id === requestId ? { ...r, agreedPriceUzs: priceUzs } : r));
        if (session.isDemo) persistDemo(providers, updated, reviews, myProviderId);
        return updated;
      });
    },
    [myProviderId, persistDemo, providers, reviews, session.isDemo]
  );

  const activateFeaturedBoost = useCallback(
    async (days: number) => {
      if (!myProviderId) return;
      const featuredUntil = new Date(Date.now() + days * 86400_000).toISOString();

      if (isSupabaseConfigured && supabase && !session.isDemo) {
        await supabase
          .from('providers')
          .update({ is_featured: true, featured_until: featuredUntil })
          .eq('id', myProviderId);
      }

      setProviders((prev) => {
        const updated = prev.map((p) =>
          p.id === myProviderId ? { ...p, isFeatured: true, featuredUntil } : p
        );
        if (session.isDemo) persistDemo(updated, requests, reviews, myProviderId);
        return updated;
      });
    },
    [myProviderId, persistDemo, requests, reviews, session.isDemo]
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || session.isDemo) return;

    requestNotificationPermissions().catch(() => {});

    const channel = supabase
      .channel('service-go-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'service_requests' },
        (payload) => {
          const row = payload.new as Record<string, unknown> | null;
          if (!row || typeof row.id !== 'string') return;

          if (payload.eventType === 'INSERT') {
            const prov = providers.find((p) => p.id === row.provider_id);
            const nextReq: ServiceRequest = {
              id: row.id,
              clientId: String(row.client_id ?? ''),
              providerId: String(row.provider_id ?? ''),
              providerName: prov?.fullName ?? 'Service Pro',
              category: String(row.category ?? 'other'),
              title: String(row.title ?? ''),
              description: String(row.description ?? ''),
              district: String(row.district ?? ''),
              address: String(row.address ?? ''),
              clientPhone: String(row.client_phone ?? ''),
              preferredDate: String(row.preferred_date ?? ''),
              status: (row.status as RequestStatus) ?? 'pending',
              latitude: typeof row.latitude === 'number' ? row.latitude : undefined,
              longitude: typeof row.longitude === 'number' ? row.longitude : undefined,
              issuePhotoUrl: typeof row.issue_photo_url === 'string' ? row.issue_photo_url : undefined,
              agreedPriceUzs: typeof row.agreed_price_uzs === 'number' ? row.agreed_price_uzs : undefined,
              createdAt: String(row.created_at ?? new Date().toISOString()),
            };
            setRequests((prev) => (prev.some((r) => r.id === nextReq.id) ? prev : [nextReq, ...prev]));
            if (row.client_id !== session.id) {
              notifyLocal('Service Go', nextReq.title || 'New service request').catch(() => {});
            }
          } else if (payload.eventType === 'UPDATE') {
            setRequests((prev) =>
              prev.map((r) =>
                r.id === row.id
                  ? {
                      ...r,
                      status: (row.status as RequestStatus) ?? r.status,
                      agreedPriceUzs:
                        typeof row.agreed_price_uzs === 'number' ? row.agreed_price_uzs : r.agreedPriceUzs,
                    }
                  : r
              )
            );
            notifyLocal('Service Go', `Status: ${String(row.status ?? '')}`).catch(() => {});
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'order_messages' },
        (payload) => {
          const row = payload.new as Record<string, unknown> | null;
          if (!row || typeof row.id !== 'string' || typeof row.request_id !== 'string') return;
          const msg: OrderMessage = {
            id: row.id,
            requestId: row.request_id,
            senderId: String(row.sender_id ?? ''),
            senderName: String(row.sender_name ?? 'User'),
            body: String(row.body ?? ''),
            imageUrl: typeof row.image_url === 'string' ? row.image_url : undefined,
            createdAt: String(row.created_at ?? new Date().toISOString()),
          };
          setOrderMessages((prev) => {
            const existing = prev[msg.requestId] ?? [];
            if (existing.some((m) => m.id === msg.id)) return prev;
            return { ...prev, [msg.requestId]: [...existing, msg] };
          });
          if (msg.senderId !== session.id) {
            notifyLocal(msg.senderName, msg.body || 'New photo').catch(() => {});
          }
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [providers, session.id, session.isDemo]);

  const submitReport = useCallback(
    async (input: { providerId: string; requestId?: string; reason: string; details?: string }) => {
      const prov = providers.find((p) => p.id === input.providerId);
      const nextReport: Report = {
        id: `rep-${Date.now()}`,
        reporterId: session.id,
        providerId: input.providerId,
        providerName: prov?.fullName,
        requestId: input.requestId,
        reason: input.reason.trim(),
        details: input.details?.trim() ?? '',
        status: 'open',
        createdAt: new Date().toISOString(),
      };

      if (isSupabaseConfigured && supabase && !session.isDemo) {
        const { data } = await supabase
          .from('reports')
          .insert({
            reporter_id: session.id,
            provider_id: input.providerId,
            request_id: input.requestId ?? null,
            reason: nextReport.reason,
            details: nextReport.details,
          })
          .select('id, created_at')
          .single();
        if (data) {
          nextReport.id = data.id;
          nextReport.createdAt = data.created_at;
        }
      }

      setReports((prev) => [nextReport, ...prev]);
    },
    [providers, session.id, session.isDemo]
  );

  const verifyProvider = useCallback(
    async (providerId: string, status: VerificationStatus) => {
      const isVerified = status === 'verified';
      if (isSupabaseConfigured && supabase && !session.isDemo) {
        await supabase
          .from('providers')
          .update({ verification_status: status, is_verified: isVerified })
          .eq('id', providerId);
      }

      setProviders((prev) => {
        const updated = prev.map((p) =>
          p.id === providerId ? { ...p, verificationStatus: status, isVerified } : p
        );
        if (session.isDemo) persistDemo(updated, requests, reviews, myProviderId);
        return updated;
      });
    },
    [myProviderId, persistDemo, requests, reviews, session.isDemo]
  );

  const toggleProviderFeatured = useCallback(
    async (providerId: string, isFeatured: boolean) => {
      if (isSupabaseConfigured && supabase && !session.isDemo) {
        await supabase
          .from('providers')
          .update({ is_featured: isFeatured })
          .eq('id', providerId);
      }
      setProviders((prev) =>
        prev.map((p) => (p.id === providerId ? { ...p, isFeatured } : p))
      );
    },
    [session.isDemo]
  );

  const updateUserRole = useCallback(
    async (userId: string, role: UserRole) => {
      if (isSupabaseConfigured && supabase && !session.isDemo) {
        await supabase.from('profiles').update({ role }).eq('id', userId);
      }
      setAdminUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
    },
    [session.isDemo]
  );

  const resolveReport = useCallback(
    async (reportId: string, status: ReportStatus) => {
      if (isSupabaseConfigured && supabase && !session.isDemo) {
        await supabase.from('reports').update({ status }).eq('id', reportId);
      }
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status } : r)));
    },
    [session.isDemo]
  );

  const updateProfileAvatar = useCallback(
    async (avatarUrl: string) => {
      if (isSupabaseConfigured && supabase && !session.isDemo) {
        await supabase.from('profiles').update({ avatar_url: avatarUrl }).eq('id', session.id);
      }
      setSession((prev) => ({ ...prev, avatarUrl }));
    },
    [session.id, session.isDemo]
  );

  const updateProfile = useCallback(
    async (input: { fullName?: string; avatarUrl?: string }) => {
      const patch: Record<string, string> = {};
      if (typeof input.fullName === 'string' && input.fullName.trim()) {
        patch.full_name = input.fullName.trim();
      }
      if (typeof input.avatarUrl === 'string') {
        patch.avatar_url = input.avatarUrl;
      }
      if (Object.keys(patch).length === 0) return;
      if (isSupabaseConfigured && supabase && !session.isDemo) {
        await supabase.from('profiles').update(patch).eq('id', session.id);
      }
      setSession((prev) => ({
        ...prev,
        fullName: patch.full_name ?? prev.fullName,
        avatarUrl: patch.avatar_url ?? prev.avatarUrl,
      }));
    },
    [session.id, session.isDemo]
  );

  const refreshData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    try {
      const [{ data: provRows }, { data: revRows }] = await Promise.all([
        supabase
          .from('providers')
          .select('*')
          .order('is_featured', { ascending: false })
          .order('rating_avg', { ascending: false }),
        supabase.from('reviews').select('*').order('created_at', { ascending: false }),
      ]);

      if (provRows && provRows.length > 0) {
        setProviders(
          provRows.map((r, idx) => ({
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
            verificationStatus:
              (r.verification_status as VerificationStatus) ??
              (r.is_verified ? 'verified' : 'unverified'),
            verificationDocUrl: r.verification_doc_url ?? undefined,
            portfolioUrls: Array.isArray(r.portfolio_urls) ? r.portfolio_urls : [],
            latitude: typeof r.latitude === 'number' ? r.latitude : undefined,
            longitude: typeof r.longitude === 'number' ? r.longitude : undefined,
            isFeatured: Boolean(r.is_featured),
            featuredUntil: r.featured_until ?? undefined,
            isAvailable: Boolean(r.is_available),
            avatarUrl:
              typeof r.avatar_url === 'string' && r.avatar_url
                ? r.avatar_url
                : SAMPLE_PROVIDER_AVATARS[idx % SAMPLE_PROVIDER_AVATARS.length],
            avatarColor: AVATAR_COLORS[idx % AVATAR_COLORS.length],
          }))
        );
      }

      if (revRows && revRows.length > 0) {
        setReviews(
          revRows.map((r) => ({
            id: r.id,
            requestId: r.request_id ?? undefined,
            providerId: r.provider_id,
            authorName: r.author_name,
            authorAvatarUrl: r.author_avatar_url ?? undefined,
            rating: r.rating,
            comment: r.comment,
            createdAt: r.created_at,
          }))
        );
      }

      if (!session.isDemo && session.id) {
        await loadUserScopedData(session.id);
      }
    } catch {
      // Ignore transient network errors during pull-to-refresh
    }
  }, [loadUserScopedData, session.id, session.isDemo]);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setMyProviderId(null);
    setReports([]);
    setSession(DEMO_USER);
  }, []);

  return (
    <AppDataContext.Provider
      value={{
        providers,
        requests,
        reviews,
        reports,
        adminUsers,
        orderMessages,
        session,
        myProviderId,
        loading,
        isSupabaseLive: isSupabaseConfigured,
        createRequest,
        updateRequestStatus,
        upsertProviderProfile,
        addReview,
        updateProfileAvatar,
        updateProfile,
        refreshData,
        submitReport,
        verifyProvider,
        toggleProviderFeatured,
        updateUserRole,
        resolveReport,
        loadOrderMessages,
        sendOrderMessage,
        updateAgreedPrice,
        activateFeaturedBoost,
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


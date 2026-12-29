export type LanguageCode = 'uz' | 'ru' | 'en';

export type ServiceCategory = string;

export type RegionKey = string;
export type DistrictKey = string;

export type RequestStatus =
  | 'pending'
  | 'accepted'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type VerificationStatus = 'unverified' | 'pending' | 'verified';

export type UserRole = 'client' | 'provider' | 'both' | 'admin';

export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface Report {
  id: string;
  reporterId: string;
  providerId: string;
  providerName?: string;
  requestId?: string;
  reason: string;
  details: string;
  status: ReportStatus;
  createdAt: string;
}

export interface Provider {
  id: string;
  userId: string | null;
  fullName: string;
  category: ServiceCategory;
  district: DistrictKey;
  phone: string;
  hourlyRateUzs: number;
  bio: Record<LanguageCode, string> | string;
  skills: string[];
  responseMinutes: number;
  completedJobs: number;
  ratingAvg: number;
  reviewsCount: number;
  isVerified: boolean;
  verificationStatus?: VerificationStatus;
  verificationDocUrl?: string;
  portfolioUrls?: string[];
  latitude?: number;
  longitude?: number;
  isFeatured?: boolean;
  featuredUntil?: string;
  isAvailable: boolean;
  avatarUrl?: string;
  avatarColor: string;
}

export interface ServiceRequest {
  id: string;
  clientId: string;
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
  agreedPriceUzs?: number;
  status: RequestStatus;
  hasReview?: boolean;
  createdAt: string;
}

export interface OrderMessage {
  id: string;
  requestId: string;
  senderId: string;
  senderName: string;
  body: string;
  imageUrl?: string;
  createdAt: string;
}

export interface Review {
  id: string;
  requestId?: string;
  providerId: string;
  authorName: string;
  authorAvatarUrl?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface UserSession {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  role?: UserRole;
  isDemo: boolean;
}

export interface AdminUserProfile {
  id: string;
  fullName: string;
  phone?: string;
  preferredLanguage: LanguageCode;
  role: UserRole;
  avatarUrl?: string;
  createdAt: string;
}

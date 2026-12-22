export type LanguageCode = 'uz' | 'ru' | 'en';

export type ServiceCategory =
  | 'plumbing'
  | 'electrical'
  | 'computer'
  | 'cleaning'
  | 'appliance'
  | 'handyman';

export type DistrictKey =
  | 'chilonzor'
  | 'yunusobod'
  | 'mirzo_ulugbek'
  | 'shayxontohur'
  | 'yakkasaroy'
  | 'olmazor';

export type RequestStatus =
  | 'pending'
  | 'accepted'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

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
  isAvailable: boolean;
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
  status: RequestStatus;
  hasReview?: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  requestId?: string;
  providerId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface UserSession {
  id: string;
  email: string;
  fullName: string;
  isDemo: boolean;
}


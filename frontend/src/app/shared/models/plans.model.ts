export type PlanId = 'FREE' | 'PRO' | 'TEAM';

export type PlanStatus = 'LIVE' | 'WAITLIST';

export type FeatureStatus = 'LIVE' | 'COMING_SOON';

export type FeatureKey =
  | 'globe.core'
  | 'layer.aircraft'
  | 'layer.cameras'
  | 'dashboards.basic'
  | 'country.intel'
  | 'watchlist.local'
  | 'watchlist.sync'
  | 'markets.realtime'
  | 'alerts'
  | 'history'
  | 'export'
  | 'briefing.ai'
  | 'layouts'
  | 'api'
  | 'license.commercial'
  | 'support';

export interface PlanDto {
  readonly id: PlanId;
  readonly priceMonthly: number;
  readonly priceYearly: number;
  readonly purchasable: boolean;
  readonly highlighted: boolean;
  readonly status: PlanStatus;
  readonly seats?: number | null;
}

export interface FeatureTierDto {
  readonly included: boolean;
  readonly limit: string | null;
}

export interface FeatureMatrixItemDto {
  readonly key: string;
  readonly status: FeatureStatus;
  readonly tiers: Readonly<Record<PlanId, FeatureTierDto>>;
}

export interface PlansCatalogData {
  readonly currency: string;
  readonly plans: readonly PlanDto[];
  readonly features: readonly FeatureMatrixItemDto[];
}

export interface EntitlementLimits {
  readonly aircraftRefreshSeconds?: number;
  readonly historyHours?: number;
  readonly watchlistSymbols?: number;
  readonly [key: string]: number | undefined;
}

export interface EntitlementsData {
  readonly plan: PlanId;
  readonly anonymous: boolean;
  readonly features: Readonly<Record<string, boolean>>;
  readonly limits: EntitlementLimits;
}

export interface WaitlistRequest {
  readonly email: string;
  readonly plan: Extract<PlanId, 'PRO' | 'TEAM'>;
  readonly locale: 'tr' | 'en';
  readonly consent: true;
}

export interface WaitlistResponseData {
  readonly accepted: boolean;
}

export type WaitlistSubmitOutcome =
  | { readonly kind: 'accepted' }
  | { readonly kind: 'validation_error'; readonly message?: string }
  | { readonly kind: 'rate_limited'; readonly retryAfterSeconds?: number }
  | { readonly kind: 'unavailable'; readonly status?: number };

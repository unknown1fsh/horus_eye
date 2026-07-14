import type { Locale } from '../../shared/i18n/dictionary';

export type DashboardId = 'world' | 'finance' | 'commodity' | 'tech';

export type DashboardStatus = 'live' | 'preview' | 'coming-soon';

export interface Dashboard {
  readonly id: DashboardId;
  readonly route: string;
  readonly nameTr: string;
  readonly nameEn: string;
  readonly taglineTr: string;
  readonly taglineEn: string;
  readonly icon: string;
  readonly accentColor: string;
  readonly status: DashboardStatus;
}

export function dashboardName(dashboard: Dashboard, locale: Locale): string {
  return locale === 'en' ? dashboard.nameEn : dashboard.nameTr;
}

export function dashboardTagline(dashboard: Dashboard, locale: Locale): string {
  return locale === 'en' ? dashboard.taglineEn : dashboard.taglineTr;
}

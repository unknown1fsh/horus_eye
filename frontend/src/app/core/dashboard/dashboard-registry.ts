import { Dashboard } from './dashboard.model';

export const DASHBOARDS: readonly Dashboard[] = [
  {
    id: 'world',
    route: '/world',
    nameTr: 'Dünya',
    nameEn: 'World',
    taglineTr: 'Jeopolitik · Çevre · Altyapı',
    taglineEn: 'Geopolitical · Environment · Infrastructure',
    icon: '🌍',
    accentColor: '#0ea5e9',
    status: 'live'
  },
  {
    id: 'finance',
    route: '/finance',
    nameTr: 'Finans',
    nameEn: 'Finance',
    taglineTr: 'Piyasalar · Forex · Kripto · Makro',
    taglineEn: 'Markets · Forex · Crypto · Macro',
    icon: '📊',
    accentColor: '#22c55e',
    status: 'live'
  },
  {
    id: 'commodity',
    route: '/commodity',
    nameTr: 'Emtia',
    nameEn: 'Commodity',
    taglineTr: 'Enerji · Madencilik · Tedarik Zinciri',
    taglineEn: 'Energy · Mining · Supply Chain',
    icon: '⛽',
    accentColor: '#f59e0b',
    status: 'live'
  },
  {
    id: 'tech',
    route: '/tech',
    nameTr: 'Teknoloji',
    nameEn: 'Tech',
    taglineTr: 'AI · Bulut · Siber Güvenlik',
    taglineEn: 'AI · Cloud · Cybersecurity',
    icon: '💻',
    accentColor: '#a855f7',
    status: 'live'
  }
] as const;

export function findDashboardByRoute(url: string): Dashboard | undefined {
  return DASHBOARDS.find(d => url.startsWith(d.route));
}

export function findDashboardById(id: string): Dashboard | undefined {
  return DASHBOARDS.find(d => d.id === id);
}

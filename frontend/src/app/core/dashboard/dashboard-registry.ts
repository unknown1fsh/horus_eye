import { Dashboard } from './dashboard.model';

export const DASHBOARDS: readonly Dashboard[] = [
  {
    id: 'world',
    route: '/app/world',
    nameTr: 'Dünya',
    nameEn: 'World',
    taglineTr: 'Jeopolitik · Çevre · Altyapı',
    taglineEn: 'Geopolitical · Environment · Infrastructure',
    icon: 'world',
    accentColor: '#5b93ff',
    status: 'live'
  },
  {
    id: 'finance',
    route: '/app/finance',
    nameTr: 'Finans',
    nameEn: 'Finance',
    taglineTr: 'Piyasalar · Forex · Kripto · Makro',
    taglineEn: 'Markets · Forex · Crypto · Macro',
    icon: 'finance',
    accentColor: '#2ea072',
    status: 'live'
  },
  {
    id: 'commodity',
    route: '/app/commodity',
    nameTr: 'Emtia',
    nameEn: 'Commodity',
    taglineTr: 'Enerji · Madencilik · Tedarik Zinciri',
    taglineEn: 'Energy · Mining · Supply Chain',
    icon: 'commodity',
    accentColor: '#d4a537',
    status: 'live'
  },
  {
    id: 'tech',
    route: '/app/tech',
    nameTr: 'Teknoloji',
    nameEn: 'Tech',
    taglineTr: 'AI · Bulut · Siber Güvenlik',
    taglineEn: 'AI · Cloud · Cybersecurity',
    icon: 'tech',
    accentColor: '#8b7cf6',
    status: 'live'
  }
] as const;

export function findDashboardByRoute(url: string): Dashboard | undefined {
  const cleanUrl = url.split('?')[0].split('#')[0];
  return DASHBOARDS.find(d => cleanUrl.startsWith(d.route) || cleanUrl.startsWith(`/${d.id}`));
}

export function findDashboardById(id: string): Dashboard | undefined {
  return DASHBOARDS.find(d => d.id === id);
}

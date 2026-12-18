import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/landing/landing-page.component').then(m => m.LandingPageComponent)
  },
  {
    path: 'app',
    loadComponent: () =>
      import('./core/dashboard/dashboard-shell.component').then(m => m.DashboardShellComponent),
    children: [
      { path: '', redirectTo: 'world', pathMatch: 'full' },
      {
        path: 'world',
        loadComponent: () =>
          import('./features/world/world-page.component').then(m => m.WorldPageComponent)
      },
      {
        path: 'finance',
        loadComponent: () =>
          import('./features/finance/finance-page.component').then(m => m.FinancePageComponent)
      },
      {
        path: 'commodity',
        loadComponent: () =>
          import('./features/commodity/commodity-page.component').then(m => m.CommodityPageComponent)
      },
      {
        path: 'tech',
        loadComponent: () =>
          import('./features/tech/tech-page.component').then(m => m.TechPageComponent)
      }
    ]
  },
  // Legacy dashboard path redirects
  { path: 'world', redirectTo: '/app/world', pathMatch: 'full' },
  { path: 'finance', redirectTo: '/app/finance', pathMatch: 'full' },
  { path: 'commodity', redirectTo: '/app/commodity', pathMatch: 'full' },
  { path: 'tech', redirectTo: '/app/tech', pathMatch: 'full' },
  {
    path: 'pricing',
    loadComponent: () =>
      import('./features/pricing/pricing-page.component').then(m => m.PricingPageComponent)
  },
  {
    path: 'legal/privacy',
    data: { doc: 'privacy' },
    loadComponent: () =>
      import('./features/legal/legal-page.component').then(m => m.LegalPageComponent)
  },
  {
    path: 'legal/terms',
    data: { doc: 'terms' },
    loadComponent: () =>
      import('./features/legal/legal-page.component').then(m => m.LegalPageComponent)
  },
  {
    path: 'legal/kvkk',
    data: { doc: 'kvkk' },
    loadComponent: () =>
      import('./features/legal/legal-page.component').then(m => m.LegalPageComponent)
  },
  {
    path: 'legal/sources',
    data: { doc: 'sources' },
    loadComponent: () =>
      import('./features/legal/legal-page.component').then(m => m.LegalPageComponent)
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/not-found/not-found-page.component').then(m => m.NotFoundPageComponent)
  }
];

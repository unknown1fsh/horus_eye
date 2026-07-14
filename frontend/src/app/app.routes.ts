import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: '/world', pathMatch: 'full' },
  {
    path: '',
    loadComponent: () =>
      import('./core/dashboard/dashboard-shell.component').then(m => m.DashboardShellComponent),
    children: [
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
  { path: '**', redirectTo: '/world' }
];

import { Injectable, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { DASHBOARDS, findDashboardByRoute, findDashboardById } from './dashboard-registry';
import { Dashboard, DashboardId } from './dashboard.model';

@Injectable({ providedIn: 'root' })
export class ActiveDashboardService {
  private readonly router = inject(Router);

  readonly all = DASHBOARDS;

  private readonly _activeId = signal<DashboardId>('world');
  readonly activeId = this._activeId.asReadonly();
  readonly active = computed<Dashboard>(
    () => findDashboardById(this._activeId()) ?? DASHBOARDS[0]
  );

  constructor() {
    // Hydrate from initial URL synchronously so the first paint matches the route.
    const initial = findDashboardByRoute(this.router.url);
    if (initial) this._activeId.set(initial.id);

    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe(e => {
        const match = findDashboardByRoute(e.urlAfterRedirects);
        if (match && match.id !== this._activeId()) this._activeId.set(match.id);
      });
  }

  navigateTo(id: DashboardId): void {
    const target = findDashboardById(id);
    if (!target) return;
    void this.router.navigateByUrl(target.route);
  }
}

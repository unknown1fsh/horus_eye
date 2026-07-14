import { DashboardId } from '../../core/dashboard/dashboard.model';
import { LayerId } from '../../shared/models/layer.model';

/**
 * Static configuration for the World dashboard.
 * Lists the layers that belong to this dashboard so the layer panel can
 * filter accordingly when navigating between dashboards.
 */
export const WORLD_DASHBOARD_ID: DashboardId = 'world';

export const WORLD_LAYERS: readonly LayerId[] = [
  'cameras',
  'earthquakes',
  'wildfires',
  'storms',
  'aircraft',
  'iss',
  'gdelt',
  'cities'
] as const;

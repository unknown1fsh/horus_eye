import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { GlobeViewerComponent } from '../../shared/components/globe-viewer/globe-viewer.component';
import { CountryInfoPanelComponent } from '../../shared/components/country-info-panel/country-info-panel.component';
import { SearchBarComponent } from '../../shared/components/search-bar/search-bar.component';
import { LoadingStateComponent } from '../../shared/components/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../shared/components/error-state/error-state.component';
import { LayerPanelComponent } from '../../shared/components/layer-panel/layer-panel.component';
import { CameraPopupComponent } from '../../shared/components/camera-popup/camera-popup.component';
import { EarthquakePopupComponent } from '../../shared/components/earthquake-popup/earthquake-popup.component';
import { WildfirePopupComponent } from '../../shared/components/wildfire-popup/wildfire-popup.component';
import { StormPopupComponent } from '../../shared/components/storm-popup/storm-popup.component';
import { AircraftPopupComponent } from '../../shared/components/feed-popups/aircraft-popup.component';
import { IssPopupComponent } from '../../shared/components/feed-popups/iss-popup.component';
import { GdeltPopupComponent } from '../../shared/components/feed-popups/gdelt-popup.component';
import { CityPopupComponent } from '../../shared/components/feed-popups/city-popup.component';
import { AirQualityPopupComponent } from '../../shared/components/feed-popups/air-quality-popup.component';
import { HudOverlayComponent } from '../../shared/components/hud/hud-overlay.component';
import { IntelFeedPanelComponent } from '../../shared/components/intel-feed/intel-feed-panel.component';
import { WorldMetricsComponent } from '../../shared/components/world-metrics/world-metrics.component';
import { HeadlineTickerComponent } from '../../shared/components/headline-ticker/headline-ticker.component';
import { CountryService } from '../../shared/services/country.service';
import { GlobeDataService } from '../../shared/services/globe-data.service';
import { GeoLoaderService } from '../../shared/services/geo-loader.service';
import { CameraFeedService } from '../../shared/services/camera-feed.service';
import { EarthquakeFeedService } from '../../shared/services/earthquake-feed.service';
import { WildfireFeedService } from '../../shared/services/wildfire-feed.service';
import { StormFeedService } from '../../shared/services/storm-feed.service';
import { AircraftFeedService } from '../../shared/services/aircraft-feed.service';
import { IssFeedService } from '../../shared/services/iss-feed.service';
import { GdeltFeedService } from '../../shared/services/gdelt-feed.service';
import { AirQualityFeedService } from '../../shared/services/air-quality-feed.service';
import { LayerStateService } from '../../shared/services/layer-state.service';
import { RealtimeStreamService } from '../../shared/services/realtime-stream.service';
import { LocaleService } from '../../shared/services/locale.service';
import { TranslatePipe } from '../../shared/i18n/t.pipe';
import { DialogTrapDirective } from '../../shared/directives/dialog-trap.directive';
import { GlobeData } from '../../shared/models/globe-data.model';
import { Country, CountryDetail } from '../../shared/models/country.model';
import { CameraFeedItem } from '../../shared/models/camera-feed.model';
import { EarthquakeItem } from '../../shared/models/earthquake.model';
import { WildfireItem } from '../../shared/models/wildfire.model';
import { StormItem } from '../../shared/models/storm.model';
import { AircraftItem } from '../../shared/models/aircraft.model';
import { IssPosition } from '../../shared/models/iss.model';
import { GdeltEvent } from '../../shared/models/gdelt.model';
import { CityItem } from '../../shared/models/city.model';
import { AirQualityItem } from '../../shared/models/air-quality.model';
import { SearchItem } from '../../shared/models/search-item.model';
import { IntelEvent } from '../../shared/models/intel-event.model';
import { WORLD_DASHBOARD_ID } from './world.config';

interface IndexedCountry {
  readonly country: Country;
  readonly normName: string;
  readonly normIso: string;
}

interface IndexedCity {
  readonly city: CityItem;
  readonly normName: string;
  readonly normNameTr: string;
}

type MobileDrawerTab = 'layers' | 'metrics' | 'intel';

function normalizeSearch(value: string): string {
  return value
    .trim()
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

@Component({
  selector: 'app-world-page',
  standalone: true,
  imports: [
    GlobeViewerComponent,
    CountryInfoPanelComponent,
    SearchBarComponent,
    LoadingStateComponent,
    ErrorStateComponent,
    LayerPanelComponent,
    CameraPopupComponent,
    EarthquakePopupComponent,
    WildfirePopupComponent,
    StormPopupComponent,
    AircraftPopupComponent,
    IssPopupComponent,
    GdeltPopupComponent,
    CityPopupComponent,
    AirQualityPopupComponent,
    HudOverlayComponent,
    IntelFeedPanelComponent,
    WorldMetricsComponent,
    HeadlineTickerComponent,
    TranslatePipe,
    DialogTrapDirective
  ],
  templateUrl: './world-page.component.html',
  styleUrl: './world-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WorldPageComponent implements OnInit {
  protected readonly dashboardId = WORLD_DASHBOARD_ID;

  private readonly globeViewer = viewChild<GlobeViewerComponent>('globeViewer');
  protected readonly countryService = inject(CountryService);
  protected readonly globeDataService = inject(GlobeDataService);
  private readonly geoLoader = inject(GeoLoaderService);
  protected readonly cameraFeedService = inject(CameraFeedService);
  protected readonly earthquakeFeedService = inject(EarthquakeFeedService);
  protected readonly wildfireFeedService = inject(WildfireFeedService);
  protected readonly stormFeedService = inject(StormFeedService);
  protected readonly aircraftFeedService = inject(AircraftFeedService);
  protected readonly issFeedService = inject(IssFeedService);
  protected readonly gdeltFeedService = inject(GdeltFeedService);
  protected readonly airQualityFeedService = inject(AirQualityFeedService);
  private readonly layerState = inject(LayerStateService);
  private readonly realtimeStream = inject(RealtimeStreamService);
  private readonly localeService = inject(LocaleService);

  protected readonly globeData = signal<GlobeData[]>([]);
  protected readonly selectedIsoCode = signal<string | null>(null);
  protected readonly selectedCountry = signal<CountryDetail | null>(null);
  protected readonly countryError = signal<string | null>(null);
  protected readonly selectedCamera = signal<CameraFeedItem | null>(null);
  protected readonly selectedEarthquake = signal<EarthquakeItem | null>(null);
  protected readonly selectedWildfire = signal<WildfireItem | null>(null);
  protected readonly selectedStorm = signal<StormItem | null>(null);
  protected readonly selectedAircraft = signal<AircraftItem | null>(null);
  protected readonly selectedIss = signal<IssPosition | null>(null);
  protected readonly selectedGdelt = signal<GdeltEvent | null>(null);
  protected readonly selectedCity = signal<CityItem | null>(null);
  protected readonly selectedAirQuality = signal<AirQualityItem | null>(null);

  protected readonly mobileDrawer = signal<MobileDrawerTab | null>(null);
  protected readonly searchResults = signal<SearchItem[]>([]);
  protected readonly searchLoading = signal(false);

  // Normalized Map-based search index built once per dataset load (C04)
  private readonly countryByIso = new Map<string, Country>();
  private readonly countryIndex = new Map<string, IndexedCountry>();
  private readonly cityIndex = new Map<string, IndexedCity>();
  private countrySelectSeq = 0;

  protected readonly showCityNames = computed(() => this.layerState.state()['cities']?.enabled ?? false);
  protected readonly citiesOpacity = computed(() => this.layerState.state()['cities']?.opacity ?? 0.95);
  protected readonly camerasVisible = computed(() => this.layerState.state()['cameras'].enabled);
  protected readonly cameraOpacity = computed(() => this.layerState.state()['cameras'].opacity);
  protected readonly earthquakesVisible = computed(() => this.layerState.state()['earthquakes'].enabled);
  protected readonly earthquakeOpacity = computed(() => this.layerState.state()['earthquakes'].opacity);
  protected readonly wildfiresVisible = computed(() => this.layerState.state()['wildfires'].enabled);
  protected readonly wildfireOpacity = computed(() => this.layerState.state()['wildfires'].opacity);
  protected readonly stormsVisible = computed(() => this.layerState.state()['storms'].enabled);
  protected readonly stormOpacity = computed(() => this.layerState.state()['storms'].opacity);
  protected readonly aircraftVisible = computed(() => this.layerState.state()['aircraft'].enabled);
  protected readonly aircraftOpacity = computed(() => this.layerState.state()['aircraft'].opacity);
  protected readonly issVisible = computed(() => this.layerState.state()['iss'].enabled);
  protected readonly issOpacity = computed(() => this.layerState.state()['iss'].opacity);
  protected readonly gdeltVisible = computed(() => this.layerState.state()['gdelt'].enabled);
  protected readonly gdeltOpacity = computed(() => this.layerState.state()['gdelt'].opacity);
  protected readonly airQualityVisible = computed(() => this.layerState.state()['airQuality']?.enabled ?? false);
  protected readonly airQualityOpacity = computed(() => this.layerState.state()['airQuality']?.opacity ?? 0.9);

  ngOnInit(): void {
    void this.reloadWorld();
  }

  protected async reloadWorld(): Promise<void> {
    this.realtimeStream.start();
    void this.cameraFeedService.load();

    const citiesPromise = this.loadCachedCities();
    await this.countryService.loadAll();
    this.buildCountryIndex(this.countryService.countries());

    await this.globeDataService.loadCoordinates();
    this.globeData.set(this.globeDataService.coordinates());
    await citiesPromise;
  }

  private async loadCachedCities(): Promise<void> {
    this.layerState.setLoading('cities', true);
    try {
      const data = await this.geoLoader.loadCities();
      this.buildCityIndex(data);
      this.layerState.setCount('cities', data.length);
      this.layerState.setLoading('cities', false);
    } catch {
      this.layerState.setError('cities', this.localeService.t('panel.layers.error'));
    }
  }

  private buildCountryIndex(countries: readonly Country[]): void {
    this.countryByIso.clear();
    this.countryIndex.clear();
    for (const country of countries) {
      const isoKey = country.isoCode.toUpperCase();
      this.countryByIso.set(isoKey, country);
      this.countryIndex.set(isoKey, {
        country,
        normName: normalizeSearch(country.name),
        normIso: normalizeSearch(country.isoCode)
      });
    }
  }

  private buildCityIndex(cities: readonly CityItem[]): void {
    this.cityIndex.clear();
    for (const city of cities) {
      const key = `${city.name}-${city.countryCode}`;
      if (this.cityIndex.has(key)) continue;
      this.cityIndex.set(key, {
        city,
        normName: normalizeSearch(city.name),
        normNameTr: normalizeSearch(city.nameTr || city.name)
      });
    }
  }

  protected onSearch(term: string): void {
    const query = normalizeSearch(term);
    if (query.length < 2) {
      this.searchResults.set([]);
      return;
    }

    this.searchLoading.set(true);
    const matchedCountries: SearchItem[] = [];
    for (const entry of this.countryIndex.values()) {
      if (entry.normName.includes(query) || entry.normIso.includes(query)) {
        const c = entry.country;
        matchedCountries.push({
          type: 'country',
          id: c.isoCode,
          name: c.name,
          nameTr: c.name,
          meta: `${c.isoCode} · ${c.continentName}`,
          lat: c.latitude || 0,
          lng: c.longitude || 0,
          original: c
        });
      }
    }

    const cityLabel = this.localeService.t('search.cityMeta');
    const matchedCities: SearchItem[] = [];
    for (const [id, entry] of this.cityIndex.entries()) {
      if (entry.normName.includes(query) || entry.normNameTr.includes(query)) {
        const c = entry.city;
        const countryName = this.countryByIso.get(c.countryCode.toUpperCase())?.name ?? c.countryCode;
        matchedCities.push({
          type: 'city',
          id,
          name: c.name,
          nameTr: c.nameTr,
          meta: `${cityLabel} · ${countryName}`,
          lat: c.lat,
          lng: c.lng,
          original: c
        });
        if (matchedCities.length >= 15) break;
      }
    }

    this.searchResults.set([...matchedCountries, ...matchedCities]);
    this.searchLoading.set(false);
  }

  protected async onSearchResultSelect(item: SearchItem): Promise<void> {
    if (item.type === 'country') {
      const country = item.original as Country;
      await this.selectCountryByCode(country.isoCode, country.latitude, country.longitude, 1.8);
    } else if (item.type === 'city') {
      this.onCitySelect(item.original as CityItem);
    }
  }

  protected async onCountrySelect(event: { isoCode: string; name: string }): Promise<void> {
    await this.selectCountryByCode(event.isoCode);
  }

  private async selectCountryByCode(
    isoCode: string,
    fallbackLat?: number | null,
    fallbackLng?: number | null,
    zoomDistance?: number
  ): Promise<void> {
    const seq = ++this.countrySelectSeq;
    this.clearPopups();
    this.mobileDrawer.set(null);
    this.countryError.set(null);
    this.selectedCountry.set(null);
    this.selectedIsoCode.set(isoCode);

    const detail = await this.countryService.loadByCode(isoCode);
    if (seq !== this.countrySelectSeq) return;

    if (!detail) {
      this.selectedCountry.set(null);
      this.countryError.set(this.countryService.detailError() ?? this.localeService.t('world.countryError'));
      return;
    }

    this.selectedCountry.set(detail);
    this.layerState.setEnabled('cities', false);

    const lat = fallbackLat ?? detail.latitude;
    const lng = fallbackLng ?? detail.longitude;
    if (lat != null && lng != null) {
      if (zoomDistance != null) {
        this.globeViewer()?.flyTo(lat, lng, zoomDistance);
      } else {
        this.globeViewer()?.flyTo(lat, lng);
      }
    }
  }

  protected dismissCountryError(): void {
    this.countryError.set(null);
  }

  protected toggleMobileDrawer(tab: MobileDrawerTab): void {
    this.mobileDrawer.update(cur => (cur === tab ? null : tab));
  }

  protected closeMobileDrawer(): void {
    this.mobileDrawer.set(null);
  }

  protected onCameraSelect(cam: CameraFeedItem): void {
    this.clearPopups();
    this.mobileDrawer.set(null);
    this.selectedCamera.set(cam);
    this.globeViewer()?.flyTo(cam.lat, cam.lng, 1.8);
  }

  protected onCloseCamera(): void {
    this.selectedCamera.set(null);
  }

  protected onEarthquakeSelect(eq: EarthquakeItem): void {
    this.clearPopups();
    this.mobileDrawer.set(null);
    this.selectedEarthquake.set(eq);
    this.globeViewer()?.flyTo(eq.lat, eq.lng, 2.2);
  }

  protected onCloseEarthquake(): void {
    this.selectedEarthquake.set(null);
  }

  protected onWildfireSelect(fire: WildfireItem): void {
    this.clearPopups();
    this.mobileDrawer.set(null);
    this.selectedWildfire.set(fire);
    this.globeViewer()?.flyTo(fire.lat, fire.lng, 2.2);
  }

  protected onCloseWildfire(): void {
    this.selectedWildfire.set(null);
  }

  protected onStormSelect(storm: StormItem): void {
    this.clearPopups();
    this.mobileDrawer.set(null);
    this.selectedStorm.set(storm);
    this.globeViewer()?.flyTo(storm.lat, storm.lng, 2.2);
  }

  protected onCloseStorm(): void {
    this.selectedStorm.set(null);
  }

  protected onAircraftSelect(ac: AircraftItem): void {
    this.clearPopups();
    this.mobileDrawer.set(null);
    this.selectedAircraft.set(ac);
    this.globeViewer()?.flyTo(ac.lat, ac.lng, 1.8);
  }

  protected onCloseAircraft(): void {
    this.selectedAircraft.set(null);
  }

  protected onIssSelect(iss: IssPosition): void {
    this.clearPopups();
    this.mobileDrawer.set(null);
    this.selectedIss.set(iss);
  }

  protected onCloseIss(): void {
    this.selectedIss.set(null);
  }

  protected onGdeltSelect(ev: GdeltEvent): void {
    this.clearPopups();
    this.mobileDrawer.set(null);
    this.selectedGdelt.set(ev);
    this.globeViewer()?.flyTo(ev.lat, ev.lng, 2.0);
  }

  protected onCloseGdelt(): void {
    this.selectedGdelt.set(null);
  }

  protected onCitySelect(city: CityItem): void {
    this.clearPopups();
    this.mobileDrawer.set(null);
    this.selectedCountry.set(null);
    this.selectedIsoCode.set(null);

    const countryName = this.countryByIso.get(city.countryCode.toUpperCase())?.name ?? city.countryCode;
    this.selectedCity.set({
      ...city,
      country: countryName,
      countryTr: countryName
    });
    this.globeViewer()?.flyTo(city.lat, city.lng, 1.8);
  }

  protected onCloseCity(): void {
    this.selectedCity.set(null);
  }

  protected onAirQualitySelect(item: AirQualityItem): void {
    this.clearPopups();
    this.mobileDrawer.set(null);
    this.selectedAirQuality.set(item);
    this.globeViewer()?.flyTo(item.lat, item.lng, 2.0);
  }

  protected onCloseAirQuality(): void {
    this.selectedAirQuality.set(null);
  }

  protected onClosePanel(): void {
    this.countrySelectSeq++;
    this.selectedCountry.set(null);
    this.selectedIsoCode.set(null);
    this.countryError.set(null);
    this.countryService.clearSelection();
  }

  protected onShowCitiesChange(enabled: boolean): void {
    this.layerState.setEnabled('cities', enabled);
  }

  protected onIntelSelect(event: IntelEvent): void {
    this.mobileDrawer.set(null);
    switch (event.kind) {
      case 'earthquake':
        this.onEarthquakeSelect(event.original as EarthquakeItem);
        break;
      case 'wildfire':
        this.onWildfireSelect(event.original as WildfireItem);
        break;
      case 'storm':
        this.onStormSelect(event.original as StormItem);
        break;
      case 'gdelt':
        this.onGdeltSelect(event.original as GdeltEvent);
        break;
    }
  }

  private clearPopups(): void {
    this.selectedCamera.set(null);
    this.selectedEarthquake.set(null);
    this.selectedWildfire.set(null);
    this.selectedStorm.set(null);
    this.selectedAircraft.set(null);
    this.selectedIss.set(null);
    this.selectedGdelt.set(null);
    this.selectedCity.set(null);
    this.selectedAirQuality.set(null);
  }
}

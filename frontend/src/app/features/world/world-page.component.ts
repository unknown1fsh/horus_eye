import { Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { GlobeViewerComponent } from '../../shared/components/globe-viewer/globe-viewer.component';
import { CountryInfoPanelComponent } from '../../shared/components/country-info-panel/country-info-panel.component';
import { SearchBarComponent } from '../../shared/components/search-bar/search-bar.component';
import { LoadingStateComponent } from '../../shared/components/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../shared/components/error-state/error-state.component';
import { LayerPanelComponent } from '../../shared/components/layer-panel/layer-panel.component';
import { CameraPopupComponent } from '../../shared/components/camera-popup/camera-popup.component';
import { EarthquakePopupComponent } from '../../shared/components/earthquake-popup/earthquake-popup.component';
import { CountryService } from '../../shared/services/country.service';
import { GlobeDataService } from '../../shared/services/globe-data.service';
import { CameraFeedService } from '../../shared/services/camera-feed.service';
import { EarthquakeFeedService } from '../../shared/services/earthquake-feed.service';
import { WildfireFeedService } from '../../shared/services/wildfire-feed.service';
import { StormFeedService } from '../../shared/services/storm-feed.service';
import { AircraftFeedService } from '../../shared/services/aircraft-feed.service';
import { IssFeedService } from '../../shared/services/iss-feed.service';
import { GdeltFeedService } from '../../shared/services/gdelt-feed.service';
import { LayerStateService } from '../../shared/services/layer-state.service';
import { GlobeData } from '../../shared/models/globe-data.model';
import { Country, CountryDetail } from '../../shared/models/country.model';
import { CameraFeedItem } from '../../shared/models/camera-feed.model';
import { EarthquakeItem } from '../../shared/models/earthquake.model';
import { WildfireItem } from '../../shared/models/wildfire.model';
import { WildfirePopupComponent } from '../../shared/components/wildfire-popup/wildfire-popup.component';
import { StormItem } from '../../shared/models/storm.model';
import { StormPopupComponent } from '../../shared/components/storm-popup/storm-popup.component';
import { AircraftItem } from '../../shared/models/aircraft.model';
import { AircraftPopupComponent } from '../../shared/components/feed-popups/aircraft-popup.component';
import { IssPosition } from '../../shared/models/iss.model';
import { IssPopupComponent } from '../../shared/components/feed-popups/iss-popup.component';
import { GdeltEvent } from '../../shared/models/gdelt.model';
import { GdeltPopupComponent } from '../../shared/components/feed-popups/gdelt-popup.component';
import { CityItem } from '../../shared/models/city.model';
import { CityPopupComponent } from '../../shared/components/feed-popups/city-popup.component';
import { AirQualityItem } from '../../shared/models/air-quality.model';
import { AirQualityFeedService } from '../../shared/services/air-quality-feed.service';
import { AirQualityPopupComponent } from '../../shared/components/feed-popups/air-quality-popup.component';
import { SearchItem } from '../../shared/models/search-item.model';
import { RealtimeStreamService } from '../../shared/services/realtime-stream.service';
import { HudOverlayComponent } from '../../shared/components/hud/hud-overlay.component';
import { IntelFeedPanelComponent } from '../../shared/components/intel-feed/intel-feed-panel.component';
import { WorldMetricsComponent } from '../../shared/components/world-metrics/world-metrics.component';
import { HeadlineTickerComponent } from '../../shared/components/headline-ticker/headline-ticker.component';
import { IntelEvent } from '../../shared/models/intel-event.model';
import { WORLD_DASHBOARD_ID } from './world.config';

@Component({
  selector: 'app-world-page',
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
    HeadlineTickerComponent
  ],
  template: `
    <div class="world-page">
      <app-hud-overlay />

      <app-search-bar
        [results]="searchResults()"
        [loading]="searchLoading()"
        (searchChange)="onSearch($event)"
        (itemSelected)="onSearchResultSelect($event)"
      />

      <app-globe-viewer
        #globeViewer
        [coordinates]="globeData()"
        [selectedIsoCode]="selectedIsoCode()"
        [showCities]="showCityNames()"
        [citiesOpacity]="citiesOpacity()"
        [cameras]="cameraFeedService.items()"
        [camerasVisible]="camerasVisible()"
        [cameraOpacity]="cameraOpacity()"
        [earthquakes]="earthquakeFeedService.items()"
        [earthquakesVisible]="earthquakesVisible()"
        [earthquakeOpacity]="earthquakeOpacity()"
        [wildfires]="wildfireFeedService.items()"
        [wildfiresVisible]="wildfiresVisible()"
        [wildfireOpacity]="wildfireOpacity()"
        [storms]="stormFeedService.items()"
        [stormsVisible]="stormsVisible()"
        [stormOpacity]="stormOpacity()"
        [aircraft]="aircraftFeedService.items()"
        [aircraftVisible]="aircraftVisible()"
        [aircraftOpacity]="aircraftOpacity()"
        [issPosition]="issFeedService.position()"
        [issTrail]="issFeedService.trail()"
        [issVisible]="issVisible()"
        [issOpacity]="issOpacity()"
        [gdeltEvents]="gdeltFeedService.items()"
        [gdeltVisible]="gdeltVisible()"
        [gdeltOpacity]="gdeltOpacity()"
        [airQualityItems]="airQualityFeedService.items()"
        [airQualityVisible]="airQualityVisible()"
        [airQualityOpacity]="airQualityOpacity()"
        (countrySelect)="onCountrySelect($event)"
        (cameraSelect)="onCameraSelect($event)"
        (earthquakeSelect)="onEarthquakeSelect($event)"
        (wildfireSelect)="onWildfireSelect($event)"
        (stormSelect)="onStormSelect($event)"
        (aircraftSelect)="onAircraftSelect($event)"
        (issSelect)="onIssSelect($event)"
        (gdeltSelect)="onGdeltSelect($event)"
        (citySelect)="onCitySelect($event)"
        (airQualitySelect)="onAirQualitySelect($event)"
        class="globe-viewer"
      />

      @if (globeDataService.loading()) {
        <div class="status-overlay loading">
          <app-loading-state />
        </div>
      } @else if (globeDataService.error(); as error) {
        <div class="status-overlay error">
          <app-error-state [message]="error" (retry)="ngOnInit()" />
        </div>
      }

      <app-layer-panel [dashboardId]="dashboardId" />

      <div class="right-rail">
        <app-world-metrics />
        <app-intel-feed-panel (select)="onIntelSelect($event)" />
      </div>
      <app-headline-ticker />

      <app-camera-popup
        [camera]="selectedCamera()"
        (close)="onCloseCamera()"
      />

      <app-earthquake-popup
        [event]="selectedEarthquake()"
        (close)="onCloseEarthquake()"
      />

      <app-wildfire-popup
        [event]="selectedWildfire()"
        (close)="onCloseWildfire()"
      />

      <app-storm-popup
        [event]="selectedStorm()"
        (close)="onCloseStorm()"
      />

      <app-aircraft-popup
        [event]="selectedAircraft()"
        (close)="onCloseAircraft()"
      />

      <app-iss-popup
        [event]="selectedIss()"
        (close)="onCloseIss()"
      />

      <app-gdelt-popup
        [event]="selectedGdelt()"
        (close)="onCloseGdelt()"
      />

      <app-city-popup
        [city]="selectedCity()"
        (close)="onCloseCity()"
      />

      <app-air-quality-popup
        [event]="selectedAirQuality()"
        (close)="onCloseAirQuality()"
      />

      @if (selectedCountry(); as country) {
        <app-country-info-panel
          [country]="country"
          [showCities]="showCityNames()"
          (showCitiesChange)="onShowCitiesChange($event)"
          (close)="onClosePanel()"
        />
      }
    </div>
  `,
  styles: [`
    .world-page {
      width: 100%;
      height: 100%;
      position: relative;
      overflow: hidden;
    }
    .globe-viewer {
      width: 100%;
      height: 100%;
      display: block;
    }
    .right-rail {
      position: absolute;
      top: 78px;
      right: 16px;
      bottom: 46px;
      width: 320px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      z-index: 12;
      pointer-events: none;
    }
    .right-rail > app-world-metrics {
      display: block;
      flex: 0 0 auto;
      pointer-events: auto;
    }
    .right-rail > app-intel-feed-panel {
      display: block;
      flex: 1 1 auto;
      min-height: 0;
      pointer-events: auto;
    }
    @media (max-width: 820px) {
      .right-rail { display: none; }
    }
    .status-overlay {
      position: absolute;
      top: 80px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 11;
      pointer-events: none;
      background: rgba(8, 14, 26, 0.86);
      backdrop-filter: blur(14px);
      border: 1px solid rgba(0, 212, 255, 0.15);
      border-radius: 12px;
      padding: 12px 18px;
      max-width: 360px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
    }
    .status-overlay.error {
      border-color: rgba(255, 82, 82, 0.3);
    }
    .status-overlay :is(button, a, app-error-state) {
      pointer-events: auto;
    }
  `]
})
export class WorldPageComponent implements OnInit {
  protected readonly dashboardId = WORLD_DASHBOARD_ID;

  private readonly globeViewer = viewChild<GlobeViewerComponent>('globeViewer');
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

  protected readonly globeData = signal<GlobeData[]>([]);
  protected readonly selectedIsoCode = signal<string | null>(null);
  protected readonly selectedCountry = signal<CountryDetail | null>(null);
  protected readonly selectedCamera = signal<CameraFeedItem | null>(null);
  protected readonly selectedEarthquake = signal<EarthquakeItem | null>(null);
  protected readonly selectedWildfire = signal<WildfireItem | null>(null);
  protected readonly selectedStorm = signal<StormItem | null>(null);
  protected readonly selectedAircraft = signal<AircraftItem | null>(null);
  protected readonly selectedIss = signal<IssPosition | null>(null);
  protected readonly selectedGdelt = signal<GdeltEvent | null>(null);
  protected readonly selectedCity = signal<CityItem | null>(null);
  protected readonly selectedAirQuality = signal<AirQualityItem | null>(null);
  protected readonly showCityNames = computed(() => this.layerState.state()['cities']?.enabled ?? false);
  protected readonly citiesOpacity = computed(() => this.layerState.state()['cities']?.opacity ?? 0.95);
  protected readonly searchResults = signal<SearchItem[]>([]);
  protected readonly searchLoading = signal(false);
  private allCities: CityItem[] = [];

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

  constructor(
    protected readonly countryService: CountryService,
    protected readonly globeDataService: GlobeDataService
  ) {}

  async ngOnInit(): Promise<void> {
    this.realtimeStream.start();
    void this.cameraFeedService.load();
    await this.countryService.loadAll();
    await this.globeDataService.loadCoordinates();
    this.globeData.set(this.globeDataService.coordinates());

    this.layerState.setLoading('cities', true);
    fetch('geo/cities.json')
      .then(res => {
        if (!res.ok) throw new Error('Failed to load cities JSON');
        return res.json() as Promise<CityItem[]>;
      })
      .then(data => {
        this.allCities = data;
        this.layerState.setCount('cities', data.length);
        this.layerState.setLoading('cities', false);
      })
      .catch(err => {
        console.error('Geospatial cities list load error:', err);
        this.layerState.setError('cities', 'Failed to load cities');
      });
  }

  protected onSearch(term: string): void {
    if (!term || term.trim().length < 2) {
      this.searchResults.set([]);
      return;
    }

    this.searchLoading.set(true);
    const upper = term.trim().toUpperCase();

    const matchedCountries = this.countryService.countries()
      .filter(c => c.name.toUpperCase().includes(upper) || c.isoCode.toUpperCase().includes(upper))
      .map(c => ({
        type: 'country' as const,
        id: c.isoCode,
        name: c.name,
        nameTr: c.name,
        meta: `${c.isoCode} · ${c.continentName}`,
        lat: c.latitude || 0,
        lng: c.longitude || 0,
        original: c
      }));

    const matchedCities = this.allCities
      .filter(c => c.name.toUpperCase().includes(upper) || c.nameTr.toUpperCase().includes(upper))
      .slice(0, 15)
      .map(c => {
        const countryObj = this.countryService.countries().find(co => co.isoCode === c.countryCode);
        const countryName = countryObj ? countryObj.name : c.countryCode;
        return {
          type: 'city' as const,
          id: c.name + '-' + c.countryCode,
          name: c.name,
          nameTr: c.nameTr,
          meta: `Şehir / City · ${countryName}`,
          lat: c.lat,
          lng: c.lng,
          original: c
        };
      });

    this.searchResults.set([...matchedCountries, ...matchedCities]);
    this.searchLoading.set(false);
  }

  protected async onSearchResultSelect(item: SearchItem): Promise<void> {
    if (item.type === 'country') {
      const country = item.original as Country;
      this.selectedCity.set(null);
      this.selectedIsoCode.set(country.isoCode);
      await this.countryService.loadByCode(country.isoCode);
      this.selectedCountry.set(this.countryService.selectedCountry());
      this.layerState.setEnabled('cities', false);

      const lat = country.latitude ?? this.selectedCountry()?.latitude;
      const lng = country.longitude ?? this.selectedCountry()?.longitude;
      if (lat != null && lng != null) {
        this.globeViewer()?.flyTo(lat, lng, 1.8);
      }
    } else if (item.type === 'city') {
      const city = item.original as CityItem;
      this.onCitySelect(city);
    }
  }

  protected async onCountrySelect(event: { isoCode: string; name: string }): Promise<void> {
    this.selectedCity.set(null);
    this.selectedIsoCode.set(event.isoCode);
    await this.countryService.loadByCode(event.isoCode);
    this.selectedCountry.set(this.countryService.selectedCountry());
    this.layerState.setEnabled('cities', false);

    const detail = this.selectedCountry();
    if (detail?.latitude != null && detail.longitude != null) {
      this.globeViewer()?.flyTo(detail.latitude, detail.longitude);
    }
  }

  protected onCameraSelect(cam: CameraFeedItem): void {
    this.selectedCity.set(null);
    this.selectedCamera.set(cam);
    this.globeViewer()?.flyTo(cam.lat, cam.lng, 1.8);
  }

  protected onCloseCamera(): void {
    this.selectedCamera.set(null);
  }

  protected onEarthquakeSelect(eq: EarthquakeItem): void {
    this.selectedCity.set(null);
    this.selectedEarthquake.set(eq);
    this.globeViewer()?.flyTo(eq.lat, eq.lng, 2.2);
  }

  protected onCloseEarthquake(): void {
    this.selectedEarthquake.set(null);
  }

  protected onWildfireSelect(fire: WildfireItem): void {
    this.selectedCity.set(null);
    this.selectedWildfire.set(fire);
    this.globeViewer()?.flyTo(fire.lat, fire.lng, 2.2);
  }

  protected onCloseWildfire(): void {
    this.selectedWildfire.set(null);
  }

  protected onStormSelect(storm: StormItem): void {
    this.selectedCity.set(null);
    this.selectedStorm.set(storm);
    this.globeViewer()?.flyTo(storm.lat, storm.lng, 2.2);
  }

  protected onCloseStorm(): void {
    this.selectedStorm.set(null);
  }

  protected onAircraftSelect(ac: AircraftItem): void {
    this.selectedCity.set(null);
    this.selectedAircraft.set(ac);
    this.globeViewer()?.flyTo(ac.lat, ac.lng, 1.8);
  }

  protected onCloseAircraft(): void {
    this.selectedAircraft.set(null);
  }

  protected onIssSelect(iss: IssPosition): void {
    this.selectedCity.set(null);
    this.selectedIss.set(iss);
  }

  protected onCloseIss(): void {
    this.selectedIss.set(null);
  }

  protected onGdeltSelect(ev: GdeltEvent): void {
    this.selectedCity.set(null);
    this.selectedGdelt.set(ev);
    this.globeViewer()?.flyTo(ev.lat, ev.lng, 2.0);
  }

  protected onCloseGdelt(): void {
    this.selectedGdelt.set(null);
  }

  protected onCitySelect(city: CityItem): void {
    this.selectedCamera.set(null);
    this.selectedEarthquake.set(null);
    this.selectedWildfire.set(null);
    this.selectedStorm.set(null);
    this.selectedAircraft.set(null);
    this.selectedIss.set(null);
    this.selectedGdelt.set(null);
    this.selectedCountry.set(null);
    this.selectedIsoCode.set(null);

    const countryObj = this.countryService.countries().find(co => co.isoCode === city.countryCode);
    const countryName = countryObj ? countryObj.name : city.countryCode;
    city.country = countryName;
    city.countryTr = countryName;

    this.selectedCity.set(city);
    this.globeViewer()?.flyTo(city.lat, city.lng, 1.8);
  }

  protected onCloseCity(): void {
    this.selectedCity.set(null);
  }

  protected onAirQualitySelect(item: AirQualityItem): void {
    this.selectedCity.set(null);
    this.selectedAirQuality.set(item);
    this.globeViewer()?.flyTo(item.lat, item.lng, 2.0);
  }

  protected onCloseAirQuality(): void {
    this.selectedAirQuality.set(null);
  }

  protected onClosePanel(): void {
    this.selectedCountry.set(null);
    this.selectedIsoCode.set(null);
    this.countryService.clearSelection();
  }

  protected onShowCitiesChange(enabled: boolean): void {
    this.layerState.setEnabled('cities', enabled);
  }

  /** Route a click in the live intelligence feed to the matching detail popup. */
  protected onIntelSelect(event: IntelEvent): void {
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
}

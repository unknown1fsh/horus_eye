import {
  Component,
  ElementRef,
  inject,
  input,
  output,
  OnDestroy,
  OnInit,
  NgZone,
  OutputEmitterRef,
  untracked,
  viewChild,
  effect
} from '@angular/core';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GlobeData } from '../../models/globe-data.model';
import { GeoLoaderService } from '../../services/geo-loader.service';
import { ThemeService } from '../../services/theme.service';
import { LocaleService } from '../../services/locale.service';
import { CountryFeature, GeoLod } from '../../models/geo-feature.model';
import { buildCountryMesh, buildCountryOutline, CountryMeshUserData } from '../../utils/country-polygon.util';
import { CameraFeedItem } from '../../models/camera-feed.model';
import { EarthquakeItem } from '../../models/earthquake.model';
import { WildfireItem } from '../../models/wildfire.model';
import { StormItem } from '../../models/storm.model';
import { AircraftItem } from '../../models/aircraft.model';
import { IssPosition } from '../../models/iss.model';
import { GdeltEvent } from '../../models/gdelt.model';
import { CityItem } from '../../models/city.model';
import { AirQualityItem, aqiColor } from '../../models/air-quality.model';

interface MarkerUserData {
  isoCode: string;
  name: string;
  baseSize: number;
  baseColor: THREE.Color;
  baseOpacity: number;
}

interface CityLocation {
  city: CityItem;
  position: THREE.Vector3;
}

const CITY_RADIUS = 1.004;
const CITY_DIRECTION_THRESHOLD_SQ = THREE.MathUtils.degToRad(1) ** 2;
const Y_AXIS = new THREE.Vector3(0, 1, 0);

const LOD_OPACITY: Record<GeoLod, { outline: number; fill: number }> = {
  '110m': { outline: 0.55, fill: 0 },
  '50m': { outline: 0.65, fill: 0.2 },
  '10m': { outline: 0.85, fill: 0.3 }
};

@Component({
  selector: 'app-globe-viewer',
  imports: [],
  template: '<div #canvasContainer class="globe-container"></div>',
  styles: [`
    .globe-container {
      width: 100%;
      height: 100%;
      cursor: grab;
    }
    .globe-container:active {
      cursor: grabbing;
    }
  `]
})
export class GlobeViewerComponent implements OnInit, OnDestroy {
  readonly coordinates = input<GlobeData[]>([]);
  readonly selectedIsoCode = input<string | null>(null);
  readonly countrySelect = output<{ isoCode: string; name: string }>();

  readonly cameras = input<readonly CameraFeedItem[]>([]);
  readonly camerasVisible = input(false);
  readonly cameraOpacity = input(1);
  readonly cameraSelect = output<CameraFeedItem>();

  readonly earthquakes = input<readonly EarthquakeItem[]>([]);
  readonly earthquakesVisible = input(false);
  readonly earthquakeOpacity = input(1);
  readonly earthquakeSelect = output<EarthquakeItem>();

  readonly wildfires = input<readonly WildfireItem[]>([]);
  readonly wildfiresVisible = input(false);
  readonly wildfireOpacity = input(1);
  readonly wildfireSelect = output<WildfireItem>();

  readonly storms = input<readonly StormItem[]>([]);
  readonly stormsVisible = input(false);
  readonly stormOpacity = input(1);
  readonly stormSelect = output<StormItem>();

  readonly aircraft = input<readonly AircraftItem[]>([]);
  readonly aircraftVisible = input(false);
  readonly aircraftOpacity = input(1);
  readonly aircraftSelect = output<AircraftItem>();

  readonly issPosition = input<IssPosition | null>(null);
  readonly issTrail = input<readonly { lat: number; lng: number }[]>([]);
  readonly issVisible = input(false);
  readonly issOpacity = input(1);
  readonly issSelect = output<IssPosition>();

  readonly gdeltEvents = input<readonly GdeltEvent[]>([]);
  readonly gdeltVisible = input(false);
  readonly gdeltOpacity = input(1);
  readonly gdeltSelect = output<GdeltEvent>();
  readonly citySelect = output<CityItem>();
  readonly showCities = input(false);
  readonly citiesOpacity = input(1);

  readonly airQualityItems = input<readonly AirQualityItem[]>([]);
  readonly airQualityVisible = input(false);
  readonly airQualityOpacity = input(1);
  readonly airQualitySelect = output<AirQualityItem>();

  readonly isCyberTheme = input(false);
  readonly cyberThreats = input<readonly any[]>([]);

  readonly canvasContainer = viewChild.required<ElementRef<HTMLDivElement>>('canvasContainer');

  private readonly geoLoader = inject(GeoLoaderService);
  private readonly themeService = inject(ThemeService);
  private readonly localeService = inject(LocaleService);
  private readonly ngZone = inject(NgZone);
  private readonly listeners = new AbortController();
  private readonly earthTextures = new Set<THREE.Texture>();

  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private controls!: OrbitControls;
  private controlsRoot: Node | null = null;
  private earth!: THREE.Mesh;
  private earthShader: THREE.ShaderMaterial | null = null;
  private atmosphere!: THREE.Mesh;
  private atmosphereShader: THREE.ShaderMaterial | null = null;
  private stars: THREE.Points | null = null;
  private destroyed = false;
  private reducedMotion = false;
  private idleTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private markerGroup!: THREE.Group;
  private countryPolygonGroup!: THREE.Group;
  private countryOutlineGroup!: THREE.Group;
  private cameraGroup!: THREE.Group;
  private earthquakeGroup!: THREE.Group;
  private wildfireGroup!: THREE.Group;
  private stormGroup!: THREE.Group;
  private aircraftGroup!: THREE.Group;
  private issGroup!: THREE.Group;
  private issTrailLine: THREE.Line | null = null;
  private gdeltGroup!: THREE.Group;
  private citiesGroup!: THREE.Group;
  private airQualityGroup!: THREE.Group;
  private countryLabelsGroup!: THREE.Group;
  private cyberThreatGroup!: THREE.Group;
  private cityLocations: CityLocation[] | null = null;
  private citiesLoadPending = false;
  private readonly cityViewDirection = new THREE.Vector3();
  private readonly lastCityViewDirection = new THREE.Vector3();
  private cityFilter: { iso: string | null; population: number } | null = null;
  private cityLabelOpacity = -1;
  private labelGeometry: THREE.BufferGeometry | null = null;
  private readonly activeCitySprites = new Map<string, THREE.Sprite>();
  private raycaster = new THREE.Raycaster();
  private mouse = new THREE.Vector2();
  private animationId: number | null = null;
  private flyAnimation: { start: THREE.Vector3; target: THREE.Vector3; startTime: number } | null = null;
  private activeLod: GeoLod | null = null;
  private lodRequest: { lod: GeoLod; controller: AbortController } | null = null;
  private markerScaleFactor = 1;

  constructor() {
    effect(() => {
      const coords = this.coordinates();
      if (coords.length > 0 && this.markerGroup) {
        untracked(() => this.addMarkers(coords));
      }
    });
    effect(() => {
      const code = this.selectedIsoCode();
      if (code && this.markerGroup) {
        this.highlightCountry(code);
      } else if (this.markerGroup) {
        this.clearHighlight();
      }
    });
    effect(() => {
      const visible = this.camerasVisible();
      const items = visible ? this.cameras() : [];
      if (!this.cameraGroup) return;
      this.cameraGroup.visible = visible;
      untracked(() => this.rebuildCameras(items));
    });
    effect(() => {
      const opacity = this.cameraOpacity();
      if (this.cameraGroup) this.applyCameraOpacity(opacity);
    });
    effect(() => {
      const list = this.earthquakes();
      if (this.earthquakeGroup) this.rebuildEarthquakes(list);
    });
    effect(() => {
      const visible = this.earthquakesVisible();
      if (this.earthquakeGroup) this.earthquakeGroup.visible = visible;
    });
    effect(() => {
      const opacity = this.earthquakeOpacity();
      if (this.earthquakeGroup) this.applyEarthquakeOpacity(opacity);
    });
    effect(() => {
      const list = this.wildfires();
      if (this.wildfireGroup) this.rebuildWildfires(list);
    });
    effect(() => {
      const visible = this.wildfiresVisible();
      if (this.wildfireGroup) this.wildfireGroup.visible = visible;
    });
    effect(() => {
      const opacity = this.wildfireOpacity();
      if (this.wildfireGroup) this.applyWildfireOpacity(opacity);
    });
    effect(() => {
      const list = this.storms();
      if (this.stormGroup) this.rebuildStorms(list);
    });
    effect(() => {
      const visible = this.stormsVisible();
      if (this.stormGroup) this.stormGroup.visible = visible;
    });
    effect(() => {
      const opacity = this.stormOpacity();
      if (this.stormGroup) this.applyStormOpacity(opacity);
    });
    effect(() => {
      const list = this.aircraft();
      if (this.aircraftGroup) this.rebuildAircraft(list);
    });
    effect(() => {
      const visible = this.aircraftVisible();
      if (this.aircraftGroup) this.aircraftGroup.visible = visible;
    });
    effect(() => {
      const opacity = this.aircraftOpacity();
      if (this.aircraftGroup) this.applyAircraftOpacity(opacity);
    });
    effect(() => {
      const pos = this.issPosition();
      const trail = this.issTrail();
      if (this.issGroup) this.rebuildIss(pos, trail);
    });
    effect(() => {
      const visible = this.issVisible();
      if (this.issGroup) this.issGroup.visible = visible;
    });
    effect(() => {
      const opacity = this.issOpacity();
      if (this.issGroup) this.applyIssOpacity(opacity);
    });
    effect(() => {
      const list = this.gdeltEvents();
      if (this.gdeltGroup) this.rebuildGdelt(list);
    });
    effect(() => {
      const visible = this.gdeltVisible();
      if (this.gdeltGroup) this.gdeltGroup.visible = visible;
    });
    effect(() => {
      const opacity = this.gdeltOpacity();
      if (this.gdeltGroup) this.applyGdeltOpacity(opacity);
    });
    effect(() => {
      const theme = this.themeService.theme();
      this.applyThemeToScene(theme);
    });
    effect(() => {
      const show = this.showCities();
      this.localeService.locale();
      this.clearCities();
      if (show) {
        this.ngZone.runOutsideAngular(() => this.ensureCitiesLoaded());
      }
    });
    effect(() => {
      const coords = this.coordinates();
      if (coords.length > 0 && this.countryLabelsGroup) {
        this.createCountryLabels(coords);
      }
    });
    effect(() => {
      const list = this.airQualityItems();
      if (this.airQualityGroup) this.rebuildAirQuality(list);
    });
    effect(() => {
      const visible = this.airQualityVisible();
      if (this.airQualityGroup) this.airQualityGroup.visible = visible;
    });
    effect(() => {
      const opacity = this.airQualityOpacity();
      if (this.airQualityGroup) this.applyAirQualityOpacity(opacity);
    });
    effect(() => {
      const list = this.cyberThreats();
      if (this.isCyberTheme() && this.cyberThreatGroup) {
        this.rebuildCyberThreats(list);
      }
    });
  }

  ngOnInit(): void {
    this.ngZone.runOutsideAngular(() => {
      this.initScene();
      this.createStars();
      this.createEarth();
      this.createAtmosphere();
      this.setupEventListeners();
      this.onControlsChange();
      this.onVisibilityChange();
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.listeners.abort();
    this.cancelRenderFrame();
    this.flyAnimation = null;
    this.lodRequest?.controller.abort();
    this.lodRequest = null;
    this.cancelIdleTimer();
    this.disposeControls();
    if (this.scene) {
      disposeHierarchy(this.scene, this.earthTextures);
      this.scene.clear();
    }
    this.earthTextures.clear();
    this.activeCitySprites.clear();
    this.labelGeometry?.dispose();
    this.labelGeometry = null;
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    this.renderer?.domElement.remove();
  }

  flyTo(lat: number, lng: number, distance = 2.0): void {
    if (this.destroyed || !this.camera || !this.controls) return;

    this.controls.autoRotate = false;
    this.flyAnimation = {
      start: this.camera.position.clone(),
      target: this.latLngToVector3(lat, lng, distance),
      startTime: performance.now()
    };
  }

  private initScene(): void {
    const container = this.canvasContainer().nativeElement;
    const width = container.clientWidth;
    const height = container.clientHeight;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.005, 1000);
    this.camera.position.set(0, 0, 3.5);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(width, height);
    // Cap pixel ratio at 2 — Retina/4K still look crisp, fragment cost stays sane.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(this.themeService.isDark() ? 0x050510 : 0xeaf1f8);
    container.appendChild(this.renderer.domElement);

    this.controlsRoot = this.renderer.domElement.getRootNode();
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.rotateSpeed = 0.45;
    this.controls.minDistance = 1.04;
    this.controls.maxDistance = 8;
    this.controls.autoRotateSpeed = 0.3;
    this.controls.enablePan = false;
    this.controls.addEventListener('change', this.onControlsChange);

    const ambientLight = new THREE.AmbientLight(0x404060, 0.5);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
    directionalLight.position.set(5, 3, 5);
    this.scene.add(directionalLight);

    const backLight = new THREE.DirectionalLight(0x4466ff, 0.3);
    backLight.position.set(-3, -1, -5);
    this.scene.add(backLight);

    this.markerGroup = new THREE.Group();
    this.countryPolygonGroup = new THREE.Group();
    this.countryOutlineGroup = new THREE.Group();
    this.cameraGroup = new THREE.Group();
    this.cameraGroup.visible = this.camerasVisible();
    this.earthquakeGroup = new THREE.Group();
    this.earthquakeGroup.visible = this.earthquakesVisible();
    this.wildfireGroup = new THREE.Group();
    this.wildfireGroup.visible = this.wildfiresVisible();
    this.stormGroup = new THREE.Group();
    this.stormGroup.visible = this.stormsVisible();
    this.aircraftGroup = new THREE.Group();
    this.aircraftGroup.visible = this.aircraftVisible();
    this.issGroup = new THREE.Group();
    this.issGroup.visible = this.issVisible();
    this.gdeltGroup = new THREE.Group();
    this.gdeltGroup.visible = this.gdeltVisible();
    this.citiesGroup = new THREE.Group();
    this.airQualityGroup = new THREE.Group();
    this.airQualityGroup.visible = this.airQualityVisible();
    this.countryLabelsGroup = new THREE.Group();
    this.cyberThreatGroup = new THREE.Group();
    this.scene.add(this.markerGroup);
    this.scene.add(this.countryPolygonGroup);
    this.scene.add(this.countryOutlineGroup);
    this.scene.add(this.cameraGroup);
    this.scene.add(this.earthquakeGroup);
    this.scene.add(this.wildfireGroup);
    this.scene.add(this.stormGroup);
    this.scene.add(this.aircraftGroup);
    this.scene.add(this.issGroup);
    this.scene.add(this.gdeltGroup);
    this.scene.add(this.citiesGroup);
    this.scene.add(this.airQualityGroup);
    this.scene.add(this.countryLabelsGroup);
    this.scene.add(this.cyberThreatGroup);
  }

  private disposeControls(): void {
    if (!this.controls) return;
    this.controls.removeEventListener('change', this.onControlsChange);
    this.controls.dispose();

    // In r174 the Ctrl keyup listener survives dispose while Ctrl is held.
    // Use the original root because the canvas may already be detached.
    const controls = this.controls as OrbitControls & {
      _interceptControlDown?: EventListener;
      _interceptControlUp?: EventListener;
    };
    if (controls._interceptControlDown) this.controlsRoot?.removeEventListener('keydown', controls._interceptControlDown, true);
    if (controls._interceptControlUp) this.controlsRoot?.removeEventListener('keyup', controls._interceptControlUp, true);
    this.controlsRoot = null;
  }

  private createStars(): void {
    const geometry = new THREE.BufferGeometry();
    const count = 6000;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) {
      positions[i] = (Math.random() - 0.5) * 200;
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.15,
      transparent: true,
      opacity: 0.8
    });
    this.stars = new THREE.Points(geometry, material);
    this.scene.add(this.stars);
  }

  /**
   * Apply theme-driven changes to the renderer + scene without rebuilding meshes.
   * Called from a constructor effect() so any setTheme() flip propagates instantly.
   */
  private applyThemeToScene(theme: 'dark' | 'light'): void {
    const isDark = theme === 'dark';
    const isCyber = this.isCyberTheme();
    if (this.renderer) {
      if (isCyber) {
        this.renderer.setClearColor(0x000000);
      } else {
        this.renderer.setClearColor(isDark ? 0x060813 : 0xeaf1f8);
      }
    }
    if (this.stars) {
      this.stars.visible = isDark || isCyber;
    }
    if (this.earthShader) {
      this.earthShader.uniforms['themeMode'].value = isDark ? 1.0 : 0.0;
      this.earthShader.uniforms['bumpScale'].value = isDark ? 0.0 : 0.005;
      this.earthShader.uniformsNeedUpdate = true;
    }
    if (this.atmosphereShader) {
      const c = this.atmosphereShader.uniforms['glowColor'].value as THREE.Color;
      if (isCyber) {
        c.setHex(0xd4af37);
      } else if (isDark) {
        c.setRGB(0.12, 0.45, 1.0);
      } else {
        c.setRGB(0.3, 0.6, 1.0);
      }
    }
  }

  private createEarth(): void {
    const geometry = new THREE.SphereGeometry(1, 64, 64);
    if (this.isCyberTheme()) {
      const cyberMaterial = new THREE.MeshStandardMaterial({
        color: 0x05070f, // Deep dark tech blue-black for oceans
        roughness: 0.7,
        metalness: 0.3
      });
      this.earth = new THREE.Mesh(geometry, cyberMaterial);
      this.scene.add(this.earth);
      return;
    }

    const fallbackMaterial = new THREE.MeshPhongMaterial({
      color: 0x1e5f8a,
      emissive: 0x0a2030,
      specular: 0x223344,
      shininess: 8
    });

    this.earth = new THREE.Mesh(geometry, fallbackMaterial);
    this.scene.add(this.earth);

    const textureLoader = new THREE.TextureLoader();
    this.earthTextures.add(textureLoader.load(
      'textures/earth-day.jpg',
      (dayTexture) => {
        if (this.destroyed) return;
        this.earthTextures.add(textureLoader.load(
          'textures/earth-night.jpg',
          (nightTexture) => {
            if (this.destroyed) return;
            const bumpTexture = dayTexture.clone();
            this.earthTextures.add(bumpTexture);
            this.applyEarthShader(dayTexture, nightTexture, bumpTexture);
          },
          undefined,
          () => this.applyEarthShader(dayTexture, dayTexture, dayTexture)
        ));
      },
      undefined,
      () => { /* fallback material already applied */ }
    ));
  }

  private applyEarthShader(
    dayTexture: THREE.Texture,
    nightTexture: THREE.Texture,
    bumpTexture: THREE.Texture
  ): void {
    if (this.destroyed) return;
    const isDark = this.themeService.isDark();
    const material = new THREE.ShaderMaterial({
      uniforms: {
        dayTexture: { value: dayTexture },
        nightTexture: { value: nightTexture },
        bumpTexture: { value: bumpTexture },
        // Topographic relief is deliberately flat: we never want fake mountains
        // popping out of the sphere. Light mode keeps a token 0.005 for the
        // gentlest specular hint; dark mode is pure-flat for the satellite look.
        bumpScale: { value: isDark ? 0.0 : 0.005 },
        sunDirection: { value: new THREE.Vector3(1, 0.5, 0.5).normalize() },
        // 0 = day/night cycle (light), 1 = always-night satellite view (dark)
        themeMode: { value: isDark ? 1.0 : 0.0 }
      },
      vertexShader: `
        uniform sampler2D bumpTexture;
        uniform float bumpScale;
        varying vec2 vUv;
        varying vec3 vNormal;

        float getBump(vec2 uv) {
          if (bumpScale <= 0.0001) return 0.0;
          vec2 step = vec2(1.0 / 512.0, 0.0);
          float h = texture2D(bumpTexture, uv).r;
          float hx = texture2D(bumpTexture, uv + step).r;
          float hy = texture2D(bumpTexture, uv + step.yx).r;
          return (hx - h) * bumpScale * 10.0 + (hy - h) * bumpScale * 10.0;
        }

        void main() {
          vUv = uv;
          vec3 newPos = position + normal * getBump(uv);
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(newPos, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D dayTexture;
        uniform sampler2D nightTexture;
        uniform vec3 sunDirection;
        uniform float themeMode;
        varying vec2 vUv;
        varying vec3 vNormal;

        void main() {
          vec4 dayColor = texture2D(dayTexture, vUv);
          vec4 nightColor = texture2D(nightTexture, vUv);
          vec3 nightLightColor = vec3(1.0, 0.72, 0.3);

          vec3 normal = normalize(vNormal);
          float sunAngle = dot(normal, sunDirection);
          float dayStrength = smoothstep(-0.15, 0.15, sunAngle);

          vec3 day = dayColor.rgb;
          if (themeMode > 0.5) {
            day = mix(dayColor.rgb * 0.08, dayColor.rgb * 0.82, smoothstep(0.0, 0.45, sunAngle));
          }

          float cityLight = max(nightColor.r, max(nightColor.g, nightColor.b));
          vec3 nightBase = dayColor.rgb * 0.015;
          vec3 cityLights = pow(cityLight, 1.8) * nightLightColor * 3.5;
          vec3 night = nightBase + cityLights;

          vec3 finalColor = mix(night, day, dayStrength);
          gl_FragColor = vec4(finalColor, 1.0);
        }
      `
    });

    if (this.earth.material instanceof THREE.Material) {
      (this.earth.material as THREE.Material).dispose();
    }
    this.earth.material = material;
    this.earthShader = material;
  }

  private createAtmosphere(): void {
    const geometry = new THREE.SphereGeometry(1.02, 64, 64);
    const isDark = this.themeService.isDark();
    const material = new THREE.ShaderMaterial({
      uniforms: {
        glowColor: { value: isDark ? new THREE.Color(0.3, 0.6, 1.0) : new THREE.Color(0.55, 0.78, 1.0) }
      },
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 glowColor;
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.0);
          gl_FragColor = vec4(glowColor, 1.0) * intensity;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true
    });
    this.atmosphere = new THREE.Mesh(geometry, material);
    this.atmosphereShader = material;
    this.scene.add(this.atmosphere);
  }

  private async applyLod(lod: GeoLod): Promise<void> {
    if (this.lodRequest?.lod === lod) return;
    this.lodRequest?.controller.abort();
    this.lodRequest = null;
    if (this.activeLod === lod) return;

    const request = { lod, controller: new AbortController() };
    this.lodRequest = request;
    const { signal } = request.controller;
    try {
      const collection = await this.geoLoader.loadLod(lod);
      if (!signal.aborted) await this.swapCountryLayer(lod, collection.features, signal);
    } catch {
      // network error — leave previous LOD in place
    } finally {
      if (this.lodRequest === request) this.lodRequest = null;
    }
  }

  private async swapCountryLayer(lod: GeoLod, features: CountryFeature[], signal: AbortSignal): Promise<void> {
    const isCyber = this.isCyberTheme();
    const lodOpacity = LOD_OPACITY[lod];
    const includeFill = isCyber ? true : (lodOpacity.fill > 0);
    const isDark = this.themeService.theme() === 'dark';
    const strokeColor = isCyber ? 0xd4af37 : (isDark ? 0x475569 : 0xcbd5e1); // Gold borders for cyber
    const fillColor = isCyber ? 0x111625 : (isDark ? 0x0f172a : 0xe2e8f0); // Sleek tech slate-grey for land
    const fillOpacity = isCyber ? 0.85 : lodOpacity.fill; // Substantial opacity for clear landmass shape
    const outlineOpacity = isCyber ? 0.95 : lodOpacity.outline;

    // Keep the current layer visible while preparing the replacement.
    const outlines = new THREE.Group();
    const polygons = new THREE.Group();
    let sliceEnd = 0;
    try {
      for (const feature of features) {
        if (lod === '10m' && performance.now() >= sliceEnd) {
          await nextLodFrame(signal);
          if (signal.aborted) return;
          sliceEnd = performance.now() + 4;
        }

        const outline = buildCountryOutline(feature, {
          opacity: outlineOpacity,
          color: strokeColor
        });
        if (outline) outlines.add(outline);

        if (includeFill) {
          const mesh = buildCountryMesh(feature, { opacity: fillOpacity, color: fillColor });
          if (mesh) polygons.add(mesh);
        }
      }

      disposeGroup(this.countryPolygonGroup);
      disposeGroup(this.countryOutlineGroup);
      for (const polygon of [...polygons.children]) this.countryPolygonGroup.add(polygon);
      for (const outline of [...outlines.children]) this.countryOutlineGroup.add(outline);
      this.countryPolygonGroup.rotation.y = this.earth.rotation.y;
      this.countryOutlineGroup.rotation.y = this.earth.rotation.y;
      this.activeLod = lod;

      const selected = this.selectedIsoCode();
      if (selected) this.highlightCountry(selected);
    } finally {
      disposeGroup(outlines);
      disposeGroup(polygons);
    }
  }

  private addMarkers(coords: GlobeData[]): void {
    disposeGroup(this.markerGroup);

    if (this.isCyberTheme()) return;

    let geometry: THREE.CircleGeometry | undefined;
    const selected = this.selectedIsoCode();
    coords.forEach(c => {
      if (c.latitude == null || c.longitude == null) return;

      const pos = this.latLngToVector3(c.latitude, c.longitude, 1.012);
      const baseSize = Math.max(0.012, Math.min(0.045, (c.population || 0) / 4000000000));
      const lightIntensity = c.cityLightsDensity || Math.min(1, (c.population || 0) / 100000000);
      const baseColor = new THREE.Color().setHSL(0.55 - lightIntensity * 0.15, 0.8, 0.5 + lightIntensity * 0.4);
      const baseOpacity = 0.7 + lightIntensity * 0.3;

      geometry ??= new THREE.CircleGeometry(1, 12);
      const material = new THREE.MeshBasicMaterial({
        color: baseColor.clone(),
        transparent: true,
        opacity: baseOpacity,
        depthTest: true
      });
      const marker = new THREE.Mesh(geometry, material);
      marker.position.copy(pos);
      marker.lookAt(new THREE.Vector3(0, 0, 0));
      marker.userData = {
        isoCode: c.isoCode,
        name: c.name,
        baseSize,
        baseColor,
        baseOpacity
      } satisfies MarkerUserData;
      marker.scale.setScalar(baseSize * (c.isoCode === selected ? 2.2 : this.markerScaleFactor));
      if (c.isoCode === selected) {
        material.color.setHex(0x0ea5e9);
        material.opacity = 1;
      }
      this.markerGroup.add(marker);
    });
  }

  private highlightCountry(isoCode: string): void {
    const upper = isoCode.toUpperCase();
    const isDark = this.themeService.theme() === 'dark';
    const highlightColorHex = 0x0ea5e9; // Glowing electric blue
    const outlineColorHex = isDark ? 0x475569 : 0xcbd5e1;

    this.markerGroup.children.forEach(child => {
      const mesh = child as THREE.Mesh;
      const data = mesh.userData as MarkerUserData;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      if (data?.isoCode === isoCode) {
        mesh.scale.setScalar(data.baseSize * 2.2);
        mat.color.setHex(highlightColorHex);
        mat.opacity = 1;
      } else {
        mesh.scale.setScalar(data.baseSize * this.markerScaleFactor);
        mat.color.copy(data.baseColor);
        mat.opacity = data.baseOpacity;
      }
    });

    this.countryPolygonGroup.children.forEach(child => {
      const mesh = child as THREE.Mesh;
      const data = mesh.userData as CountryMeshUserData;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (data.iso?.toUpperCase() === upper) {
        mat.emissive = new THREE.Color(0.0, 0.4, 0.85);
        mat.emissiveIntensity = 0.55;
        const baseOpacity = this.isCyberTheme() ? 0.85 : LOD_OPACITY[this.activeLod ?? '50m'].fill;
        mat.opacity = Math.min(0.65, baseOpacity * 2.6);
      } else {
        mat.emissive = new THREE.Color(0x000000);
        mat.emissiveIntensity = 0;
        mat.opacity = LOD_OPACITY[this.activeLod ?? '50m'].fill;
      }
    });

    this.countryOutlineGroup.children.forEach(child => {
      const line = child as THREE.LineSegments;
      const mat = line.material as THREE.LineBasicMaterial;
      const data = line.userData as { iso: string };
      if (data.iso?.toUpperCase() === upper) {
        mat.color.setHex(highlightColorHex);
        mat.opacity = 1.0;
      } else {
        mat.color.setHex(outlineColorHex);
        mat.opacity = LOD_OPACITY[this.activeLod ?? '50m'].outline;
      }
    });
  }

  private clearHighlight(): void {
    const isDark = this.themeService.theme() === 'dark';
    const outlineColorHex = isDark ? 0x475569 : 0xcbd5e1;

    this.markerGroup.children.forEach(child => {
      const mesh = child as THREE.Mesh;
      const data = mesh.userData as MarkerUserData;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mesh.scale.setScalar(data.baseSize * this.markerScaleFactor);
      mat.color.copy(data.baseColor);
      mat.opacity = data.baseOpacity;
    });

    const lodKey = this.activeLod ?? '50m';
    this.countryPolygonGroup.children.forEach(child => {
      const mesh = child as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.emissive = new THREE.Color(0x000000);
      mat.emissiveIntensity = 0;
      mat.opacity = LOD_OPACITY[lodKey].fill;
    });

    this.countryOutlineGroup.children.forEach(child => {
      const line = child as THREE.LineSegments;
      const mat = line.material as THREE.LineBasicMaterial;
      mat.color.setHex(outlineColorHex);
      mat.opacity = LOD_OPACITY[lodKey].outline;
    });
  }

  private readonly onControlsChange = (): void => {
    const distance = this.camera.position.length();
    this.updateLod(distance);
    this.updateDragSpeed(distance);
  };

  private updateLod(distance: number): void {
    const desiredLod = this.geoLoader.selectLodForDistance(distance);
    if (desiredLod !== (this.lodRequest?.lod ?? this.activeLod)) {
      void this.applyLod(desiredLod);
    }

    const markerScaleFactor = THREE.MathUtils.clamp(distance / 2.8, 0.85, 2.4);
    if (Math.abs(markerScaleFactor - this.markerScaleFactor) < 0.001) return;
    this.markerScaleFactor = markerScaleFactor;
    const selected = this.selectedIsoCode();

    this.markerGroup.children.forEach(child => {
      const mesh = child as THREE.Mesh;
      const data = mesh.userData as MarkerUserData;
      if (!data?.baseSize) return;

      const isSelected = data.isoCode === selected;
      const sizeScale = isSelected ? 2.2 : markerScaleFactor;
      mesh.scale.setScalar(data.baseSize * sizeScale);
    });
  }

  private latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
    const phi = (90 - lat) * Math.PI / 180;
    const theta = (lng + 180) * Math.PI / 180;
    return new THREE.Vector3(
      -radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  }

  private readonly animate = (now: number): void => {
    this.animationId = null;
    if (this.destroyed || document.hidden) return;

    if (this.flyAnimation) {
      const { start, target, startTime } = this.flyAnimation;
      const t = THREE.MathUtils.clamp((now - startTime) / 900, 0, 1);
      this.camera.position.lerpVectors(start, target, 1 - Math.pow(1 - t, 3));
      if (t === 1) this.flyAnimation = null;
    }
    this.controls.update();
    if (!this.reducedMotion) this.earth.rotation.y += 0.0001;
    this.atmosphere.rotation.y = this.earth.rotation.y;
    this.countryPolygonGroup.rotation.y = this.earth.rotation.y;
    this.countryOutlineGroup.rotation.y = this.earth.rotation.y;
    this.markerGroup.rotation.y = this.earth.rotation.y;
    this.cameraGroup.rotation.y = this.earth.rotation.y;
    this.earthquakeGroup.rotation.y = this.earth.rotation.y;
    this.wildfireGroup.rotation.y = this.earth.rotation.y;
    this.stormGroup.rotation.y = this.earth.rotation.y;
    this.aircraftGroup.rotation.y = this.earth.rotation.y;
    this.issGroup.rotation.y = this.earth.rotation.y;
    this.gdeltGroup.rotation.y = this.earth.rotation.y;
    if (this.airQualityGroup) {
      this.airQualityGroup.rotation.y = this.earth.rotation.y;
    }
    if (this.cyberThreatGroup) {
      this.cyberThreatGroup.rotation.y = this.earth.rotation.y;
    }
    if (this.citiesGroup) {
      this.citiesGroup.rotation.y = this.earth.rotation.y;
      this.updateCitiesVisibility();
    }
    if (this.countryLabelsGroup) {
      this.countryLabelsGroup.rotation.y = this.earth.rotation.y;
    }
    this.animateCameraPulse();
    this.animateEarthquakePulse();
    this.animateWildfirePulse();
    this.animateStormPulse();
    this.animateIssPulse();
    this.animateGdeltPulse();
    this.animateAirQualityPulse();
    if (this.isCyberTheme()) {
      this.animateCyberThreats();
    }
    this.renderer.render(this.scene, this.camera);
    this.animationId = requestAnimationFrame(this.animate);
  };

  private rebuildCameras(items: readonly CameraFeedItem[]): void {
    disposeGroup(this.cameraGroup);

    const opacity = this.cameraOpacity();
    const baseColor = new THREE.Color(0xec4899); // Rose pink for cameras

    for (const cam of items) {
      if (typeof cam.lat !== 'number' || typeof cam.lng !== 'number') continue;
      const pos = this.latLngToVector3(cam.lat, cam.lng, 1.002);
      
      // Invisible Click Hitbox
      const hitboxGeom = new THREE.SphereGeometry(0.032, 8, 8);
      const hitboxMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });
      const hitbox = new THREE.Mesh(hitboxGeom, hitboxMat);
      hitbox.position.copy(pos);
      hitbox.userData = { cameraId: cam.id, kind: 'camera', basePulse: Math.random() * Math.PI * 2 };

      // Precise Visual Marker
      const geometry = new THREE.SphereGeometry(0.008, 8, 8);
      const material = new THREE.MeshBasicMaterial({
        color: baseColor.clone(),
        transparent: true,
        opacity: 0.8 * opacity,
        depthWrite: false
      });
      const visual = new THREE.Mesh(geometry, material);
      hitbox.add(visual);

      this.cameraGroup.add(hitbox);
    }
  }

  private applyCameraOpacity(opacity: number): void {
    for (const child of this.cameraGroup.children) {
      if (child instanceof THREE.Mesh) {
        const visual = child.children[0] as THREE.Mesh;
        if (visual) {
          const mat = visual.material as THREE.MeshBasicMaterial;
          mat.opacity = 0.8 * opacity;
        }
      }
    }
  }

  private rebuildEarthquakes(items: readonly EarthquakeItem[]): void {
    disposeGroup(this.earthquakeGroup);

    const opacity = this.earthquakeOpacity();

    for (const eq of items) {
      const pos = this.latLngToVector3(eq.lat, eq.lng, 1.003);
      const radius = magnitudeRadius(eq.magnitude);
      const color = magnitudeColor(eq.magnitude);

      // Invisible Click Hitbox
      const hitboxRadius = Math.max(0.03, radius * 1.5);
      const hitboxGeom = new THREE.SphereGeometry(hitboxRadius, 8, 8);
      const hitboxMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });
      const hitbox = new THREE.Mesh(hitboxGeom, hitboxMat);
      hitbox.position.copy(pos);
      hitbox.userData = {
        kind: 'earthquake',
        earthquakeId: eq.id,
        baseRadius: radius,
        baseOpacity: 0.85,
        baseColor: color.clone(),
        pulseOffset: Math.random() * Math.PI * 2
      };

      // Precise Visual Marker
      const geometry = new THREE.SphereGeometry(radius, 10, 10);
      const material = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85 * opacity,
        depthWrite: false
      });
      const visual = new THREE.Mesh(geometry, material);
      hitbox.add(visual);

      this.earthquakeGroup.add(hitbox);
    }
  }

  private applyEarthquakeOpacity(opacity: number): void {
    for (const child of this.earthquakeGroup.children) {
      if (child instanceof THREE.Mesh) {
        const visual = child.children[0] as THREE.Mesh;
        if (visual) {
          const data = child.userData as { baseOpacity?: number };
          const base = data.baseOpacity ?? 0.85;
          (visual.material as THREE.MeshBasicMaterial).opacity = base * opacity;
        }
      }
    }
  }

  private animateEarthquakePulse(): void {
    if (!this.earthquakeGroup.visible) return;
    const t = performance.now() / 1000;
    const opacity = this.earthquakeOpacity();
    for (const child of this.earthquakeGroup.children) {
      if (!(child instanceof THREE.Mesh)) continue;
      const visual = child.children[0] as THREE.Mesh;
      if (!visual) continue;
      const data = child.userData as { baseOpacity?: number; pulseOffset?: number };
      const phase = data.pulseOffset ?? 0;
      const base = data.baseOpacity ?? 0.85;
      const pulse = 0.75 + Math.sin(t * 3 + phase) * 0.25;
      const mat = visual.material as THREE.MeshBasicMaterial;
      mat.opacity = base * opacity * pulse;
      visual.scale.setScalar(1 + (pulse - 1) * 0.6);
    }
  }

  private rebuildAircraft(items: readonly AircraftItem[]): void {
    disposeGroup(this.aircraftGroup);

    const opacity = this.aircraftOpacity();
    const baseColor = new THREE.Color(0x0ea5e9);
    const geometry = new THREE.ConeGeometry(0.007, 0.016, 5);

    for (const ac of items) {
      const altitude = 1.006 + Math.min(0.008, (ac.altitudeM ?? 0) / 2e6);
      const pos = this.latLngToVector3(ac.lat, ac.lng, altitude);

      // Invisible Click Hitbox
      const hitboxGeom = new THREE.SphereGeometry(0.028, 8, 8);
      const hitboxMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });
      const hitbox = new THREE.Mesh(hitboxGeom, hitboxMat);
      hitbox.position.copy(pos);
      
      const up = pos.clone().normalize();
      hitbox.up.copy(up);
      hitbox.lookAt(new THREE.Vector3(0, 0, 0));
      if (ac.headingDeg != null) {
        hitbox.rotateOnAxis(new THREE.Vector3(0, 0, 1), THREE.MathUtils.degToRad(-ac.headingDeg));
      }
      hitbox.userData = { kind: 'aircraft', aircraftId: ac.icao24, baseOpacity: 0.85 };

      // Precise Visual Marker
      const material = new THREE.MeshBasicMaterial({
        color: baseColor.clone(),
        transparent: true,
        opacity: 0.85 * opacity,
        depthWrite: false
      });
      const visual = new THREE.Mesh(geometry, material);
      visual.rotateX(Math.PI / 2);
      hitbox.add(visual);

      this.aircraftGroup.add(hitbox);
    }
  }

  private applyAircraftOpacity(opacity: number): void {
    for (const child of this.aircraftGroup.children) {
      if (child instanceof THREE.Mesh) {
        const visual = child.children[0] as THREE.Mesh;
        if (visual) {
          const data = child.userData as { baseOpacity?: number };
          (visual.material as THREE.MeshBasicMaterial).opacity = (data.baseOpacity ?? 0.85) * opacity;
        }
      }
    }
  }

  private rebuildIss(pos: IssPosition | null, trail: readonly { lat: number; lng: number }[]): void {
    disposeGroup(this.issGroup);
    this.issTrailLine = null;
    if (!pos) return;

    const opacity = this.issOpacity();

    if (trail.length >= 2) {
      const positions: number[] = [];
      for (const pt of trail) {
        const v = this.latLngToVector3(pt.lat, pt.lng, 1.03);
        positions.push(v.x, v.y, v.z);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.5 * opacity
      });
      const line = new THREE.Line(geometry, lineMat);
      line.userData = { kind: 'iss-trail', baseOpacity: 0.5 };
      this.issTrailLine = line;
      this.issGroup.add(line);
    }

    const issPos = this.latLngToVector3(pos.lat, pos.lng, 1.035);

    // Invisible Click Hitbox
    const hitboxGeom = new THREE.SphereGeometry(0.045, 8, 8);
    const hitboxMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });
    const hitbox = new THREE.Mesh(hitboxGeom, hitboxMat);
    hitbox.position.copy(issPos);
    hitbox.userData = { kind: 'iss', baseOpacity: 0.95, pulseOffset: 0 };

    // Precise Visual Marker
    const geom = new THREE.SphereGeometry(0.014, 12, 12);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.95 * opacity,
      depthWrite: false
    });
    const issMarker = new THREE.Mesh(geom, mat);
    hitbox.add(issMarker);

    // Glow halo
    const haloGeom = new THREE.SphereGeometry(0.025, 12, 12);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.25 * opacity,
      depthWrite: false
    });
    const halo = new THREE.Mesh(haloGeom, haloMat);
    halo.userData = { kind: 'iss-halo', baseOpacity: 0.25 };
    hitbox.add(halo);

    this.issGroup.add(hitbox);
  }

  private applyIssOpacity(opacity: number): void {
    for (const child of this.issGroup.children) {
      const data = child.userData as { baseOpacity?: number };
      const base = data.baseOpacity ?? 0.9;
      if (child instanceof THREE.Mesh) {
        const visual = child.children[0] as THREE.Mesh;
        if (visual) (visual.material as THREE.MeshBasicMaterial).opacity = base * opacity;
        const halo = child.children[1] as THREE.Mesh;
        if (halo) (halo.material as THREE.MeshBasicMaterial).opacity = 0.25 * opacity;
      } else if (child instanceof THREE.Line) {
        (child.material as THREE.LineBasicMaterial).opacity = base * opacity;
      }
    }
  }

  private animateIssPulse(): void {
    if (!this.issGroup.visible) return;
    const t = performance.now() / 1000;
    const opacity = this.issOpacity();
    for (const child of this.issGroup.children) {
      if (!(child instanceof THREE.Mesh)) continue;
      const halo = child.children[1] as THREE.Mesh;
      if (halo) {
        const pulse = 0.4 + Math.sin(t * 1.4) * 0.3;
        (halo.material as THREE.MeshBasicMaterial).opacity = 0.25 * opacity * pulse;
        const s = 1 + Math.sin(t * 1.4) * 0.12;
        halo.scale.setScalar(s);
      }
    }
  }

  private rebuildGdelt(items: readonly GdeltEvent[]): void {
    disposeGroup(this.gdeltGroup);

    const opacity = this.gdeltOpacity();

    for (const ev of items) {
      const pos = this.latLngToVector3(ev.lat, ev.lng, 1.002);
      
      // Invisible Click Hitbox
      const hitboxGeom = new THREE.SphereGeometry(0.03, 8, 8);
      const hitboxMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });
      const hitbox = new THREE.Mesh(hitboxGeom, hitboxMat);
      hitbox.position.copy(pos);
      hitbox.userData = {
        kind: 'gdelt',
        gdeltId: ev.id,
        baseOpacity: 0.8,
        pulseOffset: Math.random() * Math.PI * 2
      };

      // Precise Visual Marker
      const geometry = new THREE.SphereGeometry(0.008, 8, 8);
      const color = gdeltToneColor(ev.tone);
      const material = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.8 * opacity,
        depthWrite: false
      });
      const visual = new THREE.Mesh(geometry, material);
      hitbox.add(visual);

      this.gdeltGroup.add(hitbox);
    }
  }

  private applyGdeltOpacity(opacity: number): void {
    for (const child of this.gdeltGroup.children) {
      if (child instanceof THREE.Mesh) {
        const visual = child.children[0] as THREE.Mesh;
        if (visual) {
          const data = child.userData as { baseOpacity?: number };
          (visual.material as THREE.MeshBasicMaterial).opacity = (data.baseOpacity ?? 0.8) * opacity;
        }
      }
    }
  }

  private animateGdeltPulse(): void {
    if (!this.gdeltGroup.visible) return;
    const t = performance.now() / 1000;
    const opacity = this.gdeltOpacity();
    for (const child of this.gdeltGroup.children) {
      if (!(child instanceof THREE.Mesh)) continue;
      const visual = child.children[0] as THREE.Mesh;
      if (!visual) continue;
      const data = child.userData as { baseOpacity?: number; pulseOffset?: number };
      const phase = data.pulseOffset ?? 0;
      const base = data.baseOpacity ?? 0.8;
      const pulse = 0.85 + Math.sin(t * 2 + phase) * 0.15;
      (visual.material as THREE.MeshBasicMaterial).opacity = base * opacity * pulse;
    }
  }

  private rebuildStorms(items: readonly StormItem[]): void {
    disposeGroup(this.stormGroup);

    const opacity = this.stormOpacity();

    for (const storm of items) {
      // Track polyline
      if (storm.track.length >= 2) {
        const positions: number[] = [];
        for (const pt of storm.track) {
          const v = this.latLngToVector3(pt.lat, pt.lng, 1.002);
          positions.push(v.x, v.y, v.z);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        const lineMat = new THREE.LineBasicMaterial({
          color: 0x8b5cf6,
          transparent: true,
          opacity: 0.5 * opacity
        });
        const line = new THREE.Line(geometry, lineMat);
        line.userData = { kind: 'storm-track', stormId: storm.id, baseOpacity: 0.5 };
        this.stormGroup.add(line);
      }

      // Storm "eye" marker
      const eyePos = this.latLngToVector3(storm.lat, storm.lng, 1.004);

      // Invisible Click Hitbox
      const hitboxGeom = new THREE.SphereGeometry(0.04, 8, 8);
      const hitboxMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });
      const hitbox = new THREE.Mesh(hitboxGeom, hitboxMat);
      hitbox.position.copy(eyePos);
      hitbox.userData = {
        kind: 'storm',
        stormId: storm.id,
        baseOpacity: 0.85,
        pulseOffset: Math.random() * Math.PI * 2
      };

      // Precise Visual Marker
      const eyeGeom = new THREE.SphereGeometry(0.015, 14, 14);
      const eyeMat = new THREE.MeshBasicMaterial({
        color: 0xa78bfa,
        transparent: true,
        opacity: 0.85 * opacity,
        depthWrite: false
      });
      const visual = new THREE.Mesh(eyeGeom, eyeMat);
      hitbox.add(visual);

      this.stormGroup.add(hitbox);
    }
  }

  private applyStormOpacity(opacity: number): void {
    for (const child of this.stormGroup.children) {
      const data = child.userData as { baseOpacity?: number };
      const base = data.baseOpacity ?? 0.85;
      if (child instanceof THREE.Mesh) {
        const visual = child.children[0] as THREE.Mesh;
        if (visual) (visual.material as THREE.MeshBasicMaterial).opacity = base * opacity;
      } else if (child instanceof THREE.Line) {
        (child.material as THREE.LineBasicMaterial).opacity = base * opacity;
      }
    }
  }

  private animateStormPulse(): void {
    if (!this.stormGroup.visible) return;
    const t = performance.now() / 1000;
    const opacity = this.stormOpacity();
    for (const child of this.stormGroup.children) {
      if (!(child instanceof THREE.Mesh)) continue;
      const visual = child.children[0] as THREE.Mesh;
      if (!visual) continue;
      const data = child.userData as { baseOpacity?: number; pulseOffset?: number };
      const phase = data.pulseOffset ?? 0;
      const base = data.baseOpacity ?? 0.85;
      const pulse = 0.75 + Math.sin(t * 1.6 + phase) * 0.25;
      const mat = visual.material as THREE.MeshBasicMaterial;
      mat.opacity = base * opacity * pulse;
      visual.rotation.y = t * 0.6;
    }
  }

  private rebuildWildfires(items: readonly WildfireItem[]): void {
    disposeGroup(this.wildfireGroup);

    const opacity = this.wildfireOpacity();
    const baseColor = new THREE.Color(0xf97316); // Clean orange instead of yellow

    for (const fire of items) {
      const pos = this.latLngToVector3(fire.lat, fire.lng, 1.003);
      
      // Invisible Click Hitbox
      const hitboxGeom = new THREE.SphereGeometry(0.03, 8, 8);
      const hitboxMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });
      const hitbox = new THREE.Mesh(hitboxGeom, hitboxMat);
      hitbox.position.copy(pos);
      hitbox.userData = {
        kind: 'wildfire',
        wildfireId: fire.id,
        baseOpacity: 0.85,
        pulseOffset: Math.random() * Math.PI * 2
      };

      // Precise Visual Marker
      const geometry = new THREE.SphereGeometry(0.008, 8, 8);
      const material = new THREE.MeshBasicMaterial({
        color: baseColor.clone(),
        transparent: true,
        opacity: 0.85 * opacity,
        depthWrite: false
      });
      const visual = new THREE.Mesh(geometry, material);
      hitbox.add(visual);

      this.wildfireGroup.add(hitbox);
    }
  }

  private applyWildfireOpacity(opacity: number): void {
    for (const child of this.wildfireGroup.children) {
      if (child instanceof THREE.Mesh) {
        const visual = child.children[0] as THREE.Mesh;
        if (visual) {
          const data = child.userData as { baseOpacity?: number };
          const base = data.baseOpacity ?? 0.85;
          (visual.material as THREE.MeshBasicMaterial).opacity = base * opacity;
        }
      }
    }
  }

  private animateWildfirePulse(): void {
    if (!this.wildfireGroup.visible) return;
    const t = performance.now() / 1000;
    const opacity = this.wildfireOpacity();
    for (const child of this.wildfireGroup.children) {
      if (!(child instanceof THREE.Mesh)) continue;
      const visual = child.children[0] as THREE.Mesh;
      if (!visual) continue;
      const data = child.userData as { baseOpacity?: number; pulseOffset?: number };
      const phase = data.pulseOffset ?? 0;
      const base = data.baseOpacity ?? 0.85;
      const pulse = 0.75 + Math.sin(t * 4 + phase) * 0.25;
      const mat = visual.material as THREE.MeshBasicMaterial;
      mat.opacity = base * opacity * pulse;
      visual.scale.setScalar(1 + (pulse - 1) * 0.5);
    }
  }

  private animateCameraPulse(): void {
    if (!this.cameraGroup.visible) return;
    const t = performance.now() / 1000;
    const opacity = this.cameraOpacity();
    for (const child of this.cameraGroup.children) {
      if (!(child instanceof THREE.Mesh)) continue;
      const visual = child.children[0] as THREE.Mesh;
      if (!visual) continue;
      const data = child.userData as { basePulse?: number };
      const phase = data.basePulse ?? 0;
      const pulse = 0.85 + Math.sin(t * 2.4 + phase) * 0.15;
      const mat = visual.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.8 * opacity * pulse;
      visual.scale.setScalar(1 + (pulse - 1) * 0.5);
    }
  }

  private setupEventListeners(): void {
    const canvas = this.renderer.domElement;
    const { signal } = this.listeners;
    canvas.addEventListener('click', (event) => this.onClick(event), { signal });
    window.addEventListener('resize', () => this.onResize(), { signal });
    document.addEventListener('visibilitychange', this.onVisibilityChange, { signal });
    window.addEventListener('keydown', (event) => this.handleKeyDown(event), { signal });

    const onInteract = () => {
      this.controls.autoRotate = false;
      this.resetIdleTimer();
    };
    canvas.addEventListener('pointerdown', onInteract, { signal });
    canvas.addEventListener('wheel', onInteract, { signal, passive: true });

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotionPreference = () => {
      this.reducedMotion = motionPreference.matches;
      this.cancelIdleTimer();
      this.controls.autoRotate = !this.reducedMotion;
    };
    motionPreference.addEventListener('change', updateMotionPreference, { signal });
    updateMotionPreference();
  }

  private readonly onVisibilityChange = (): void => {
    if (document.hidden) {
      this.cancelRenderFrame();
    } else if (this.animationId === null) {
      this.animationId = requestAnimationFrame(this.animate);
    }
  };

  private cancelRenderFrame(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  private cancelIdleTimer(): void {
    if (this.idleTimeoutId !== null) {
      clearTimeout(this.idleTimeoutId);
      this.idleTimeoutId = null;
    }
  }

  private resetIdleTimer(): void {
    this.cancelIdleTimer();
    if (this.reducedMotion) return;
    this.idleTimeoutId = setTimeout(() => {
      this.idleTimeoutId = null;
      this.controls.autoRotate = true;
    }, 8000); // Resume autoRotate after 8 seconds of inactivity
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (!this.controls || !this.camera) return;
    const rotateSpeed = 0.05;
    const zoomFactor = 0.05;

    // Skip if typing in an input field
    const target = event.target as HTMLElement;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      return;
    }

    let handled = false;
    switch (event.key) {
      case 'ArrowLeft':
      case 'a':
      case 'A':
        (this.controls as any).rotateLeft(rotateSpeed);
        handled = true;
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        (this.controls as any).rotateLeft(-rotateSpeed);
        handled = true;
        break;
      case 'ArrowUp':
      case 'w':
      case 'W':
        (this.controls as any).rotateUp(rotateSpeed);
        handled = true;
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        (this.controls as any).rotateUp(-rotateSpeed);
        handled = true;
        break;
      case '+':
      case '=':
        {
          const targetDist = this.controls.target.distanceTo(this.camera.position);
          const newDist = Math.max(this.controls.minDistance, targetDist * (1 - zoomFactor));
          const dir = new THREE.Vector3().subVectors(this.camera.position, this.controls.target).normalize();
          this.camera.position.copy(this.controls.target).addScaledVector(dir, newDist);
        }
        handled = true;
        break;
      case '-':
      case '_':
        {
          const targetDist = this.controls.target.distanceTo(this.camera.position);
          const newDist = Math.min(this.controls.maxDistance, targetDist * (1 + zoomFactor));
          const dir = new THREE.Vector3().subVectors(this.camera.position, this.controls.target).normalize();
          this.camera.position.copy(this.controls.target).addScaledVector(dir, newDist);
        }
        handled = true;
        break;
    }

    if (handled) {
      event.preventDefault();
      this.controls.update();
      this.resetIdleTimer();
    }
  }

  private emitSelection<T>(output: OutputEmitterRef<T>, value: T): void {
    this.ngZone.run(() => output.emit(value));
  }

  private onClick(event: MouseEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouse, this.camera);

    if (this.cameraGroup.visible) {
      const cameraHits = this.raycaster.intersectObjects(this.cameraGroup.children);
      if (cameraHits.length > 0) {
        const data = cameraHits[0].object.userData as { cameraId?: string };
        if (data?.cameraId) {
          const cam = this.cameras().find(c => c.id === data.cameraId);
          if (cam) {
            this.emitSelection(this.cameraSelect, cam);
            return;
          }
        }
      }
    }

    if (this.earthquakeGroup.visible) {
      const eqHits = this.raycaster.intersectObjects(this.earthquakeGroup.children);
      if (eqHits.length > 0) {
        const data = eqHits[0].object.userData as { earthquakeId?: string };
        if (data?.earthquakeId) {
          const eq = this.earthquakes().find(e => e.id === data.earthquakeId);
          if (eq) {
            this.emitSelection(this.earthquakeSelect, eq);
            return;
          }
        }
      }
    }

    if (this.wildfireGroup.visible) {
      const fireHits = this.raycaster.intersectObjects(this.wildfireGroup.children);
      if (fireHits.length > 0) {
        const data = fireHits[0].object.userData as { wildfireId?: string };
        if (data?.wildfireId) {
          const fire = this.wildfires().find(f => f.id === data.wildfireId);
          if (fire) {
            this.emitSelection(this.wildfireSelect, fire);
            return;
          }
        }
      }
    }

    if (this.stormGroup.visible) {
      const stormHits = this.raycaster.intersectObjects(this.stormGroup.children.filter(c => c instanceof THREE.Mesh));
      if (stormHits.length > 0) {
        const data = stormHits[0].object.userData as { stormId?: string; kind?: string };
        if (data?.stormId && data?.kind === 'storm') {
          const storm = this.storms().find(s => s.id === data.stormId);
          if (storm) {
            this.emitSelection(this.stormSelect, storm);
            return;
          }
        }
      }
    }

    if (this.aircraftGroup.visible) {
      const acHits = this.raycaster.intersectObjects(this.aircraftGroup.children);
      if (acHits.length > 0) {
        const data = acHits[0].object.userData as { aircraftId?: string };
        if (data?.aircraftId) {
          const ac = this.aircraft().find(a => a.icao24 === data.aircraftId);
          if (ac) {
            this.emitSelection(this.aircraftSelect, ac);
            return;
          }
        }
      }
    }

    if (this.issGroup.visible) {
      const issHits = this.raycaster.intersectObjects(
        this.issGroup.children.filter(c => c instanceof THREE.Mesh && (c.userData as { kind?: string }).kind === 'iss')
      );
      if (issHits.length > 0) {
        const pos = this.issPosition();
        if (pos) {
          this.emitSelection(this.issSelect, pos);
          return;
        }
      }
    }

    if (this.gdeltGroup.visible) {
      const gHits = this.raycaster.intersectObjects(this.gdeltGroup.children);
      if (gHits.length > 0) {
        const data = gHits[0].object.userData as { gdeltId?: string };
        if (data?.gdeltId) {
          const ev = this.gdeltEvents().find(e => e.id === data.gdeltId);
          if (ev) {
            this.emitSelection(this.gdeltSelect, ev);
            return;
          }
        }
      }
    }

    if (this.airQualityGroup.visible) {
      const aqHits = this.raycaster.intersectObjects(this.airQualityGroup.children);
      if (aqHits.length > 0) {
        const data = aqHits[0].object.userData as { aqiId?: string };
        if (data?.aqiId) {
          const item = this.airQualityItems().find(a => a.id === data.aqiId);
          if (item) {
            this.emitSelection(this.airQualitySelect, item);
            return;
          }
        }
      }
    }

    if (this.citiesGroup && this.citiesGroup.visible) {
      const cityHits = this.raycaster.intersectObjects(this.citiesGroup.children);
      if (cityHits.length > 0) {
        const data = cityHits[0].object.userData as any;
        if (data?.kind === 'city') {
          this.emitSelection(this.citySelect, {
            name: data.name,
            nameTr: data.nameTr,
            countryCode: data.countryCode,
            lat: data.lat,
            lng: data.lng,
            population: data.population,
            timezone: data.timezone
          } as any);
          return;
        }
      }
    }

    if (this.countryLabelsGroup && this.countryLabelsGroup.visible) {
      const labelHits = this.raycaster.intersectObjects(this.countryLabelsGroup.children);
      if (labelHits.length > 0) {
        const data = labelHits[0].object.userData as any;
        if (data?.kind === 'countryLabel') {
          this.emitSelection(this.countrySelect, { isoCode: data.isoCode, name: data.name });
          return;
        }
      }
    }

    const markerHits = this.raycaster.intersectObjects(this.markerGroup.children);
    if (markerHits.length > 0) {
      const data = markerHits[0].object.userData as MarkerUserData;
      if (data?.isoCode) {
        this.emitSelection(this.countrySelect, { isoCode: data.isoCode, name: data.name });
        return;
      }
    }

    const polygonHits = this.raycaster.intersectObjects(this.countryPolygonGroup.children);
    if (polygonHits.length > 0) {
      const data = polygonHits[0].object.userData as CountryMeshUserData;
      if (data?.iso) {
        this.emitSelection(this.countrySelect, { isoCode: data.iso, name: data.name });
      }
    }
  }

  private onResize(): void {
    const container = this.canvasContainer().nativeElement;
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width === 0 || height === 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private createCountryLabels(coords: GlobeData[]): void {
    if (!this.countryLabelsGroup) return;

    disposeGroup(this.countryLabelsGroup);

    if (this.isCyberTheme()) return;

    coords.forEach(c => {
      if (c.latitude == null || c.longitude == null) return;
      const pos = this.latLngToVector3(c.latitude, c.longitude, 1.008);
      const sprite = this.createCountryLabelSprite(c.name);
      sprite.position.copy(pos);
      sprite.userData = {
        kind: 'countryLabel',
        isoCode: c.isoCode,
        name: c.name
      };
      this.countryLabelsGroup.add(sprite);
    });
  }

  private createCountryLabelSprite(text: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.font = 'bold 22px Inter, sans-serif';
      ctx.fillStyle = '#00e5ff'; // Premium bold electric cyan
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Drop shadow for visibility on dark/light surfaces
      ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 1.5;
      ctx.shadowOffsetY = 1.5;

      ctx.fillText(text, 128, 32);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      opacity: 0.95,
      depthWrite: false
    });
    const sprite = this.createLabelSprite(material);
    sprite.scale.set(0.12, 0.03, 1.0);
    return sprite;
  }

  private ensureCitiesLoaded(): void {
    if (this.cityLocations || this.citiesLoadPending) return;
    this.citiesLoadPending = true;
    this.geoLoader.loadCities()
      .then(cities => {
        if (this.destroyed) return;
        this.cityLocations = cities.map(city => ({
          city,
          position: this.latLngToVector3(city.lat, city.lng, CITY_RADIUS)
        }));
      })
      .catch(err => {
        if (!this.destroyed) console.error('Geospatial cities layer error:', err);
      })
      .finally(() => { this.citiesLoadPending = false; });
  }

  private clearCities(): void {
    if (!this.citiesGroup) return;
    disposeGroup(this.citiesGroup);
    this.activeCitySprites.clear();
    this.citiesGroup.visible = false;
    this.cityFilter = null;
    this.cityLabelOpacity = -1;
  }

  private createTextSprite(text: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Precise Locator Dot
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(128, 12, 4, 0, 2 * Math.PI);
      ctx.fill();

      // Text styling
      ctx.font = '500 20px Inter, sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      // Drop shadow for dynamic terrain visibility
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 1;

      ctx.fillText(text, 128, 22);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    const sprite = this.createLabelSprite(material);
    sprite.scale.set(0.09, 0.0225, 1.0);
    return sprite;
  }

  private createLabelSprite(material: THREE.SpriteMaterial): THREE.Sprite {
    const sprite = new THREE.Sprite(material);
    // Keep renderer disposal listeners off Three.js's global sprite geometry.
    this.labelGeometry ??= sprite.geometry.clone();
    sprite.geometry = this.labelGeometry;
    return sprite;
  }

  private updateCitiesVisibility(): void {
    const distance = this.camera.position.length();
    if (!this.showCities() || distance >= 2.6) {
      if (this.cityFilter) this.clearCities();
      return;
    }
    if (!this.cityLocations) return;

    const selectedIso = this.selectedIsoCode();
    let popThreshold = 0;
    if (!selectedIso) {
      if (distance > 2.2) popThreshold = 800000;
      else if (distance > 1.85) popThreshold = 250000;
      else if (distance > 1.55) popThreshold = 80000;
    }

    const opacity = THREE.MathUtils.clamp((2.6 - distance) / (2.6 - 1.7), 0, 1) * this.citiesOpacity();
    this.cityViewDirection.copy(this.camera.position).normalize().applyAxisAngle(Y_AXIS, -this.citiesGroup.rotation.y);
    if (!this.cityFilter || this.cityFilter.iso !== selectedIso || this.cityFilter.population !== popThreshold ||
        this.cityViewDirection.distanceToSquared(this.lastCityViewDirection) >= CITY_DIRECTION_THRESHOLD_SQ) {
      this.cityFilter = { iso: selectedIso, population: popThreshold };
      this.lastCityViewDirection.copy(this.cityViewDirection);
      this.updateCitySprites(this.cityLocations, selectedIso, popThreshold, opacity);
    }

    if (opacity !== this.cityLabelOpacity) {
      for (const sprite of this.activeCitySprites.values()) sprite.material.opacity = opacity;
      this.cityLabelOpacity = opacity;
    }
  }

  private updateCitySprites(
    locations: readonly CityLocation[],
    selectedIso: string | null,
    popThreshold: number,
    opacity: number
  ): void {
    const candidates: { city: CityItem; position: THREE.Vector3; alignment: number }[] = [];
    for (const { city, position } of locations) {
      if (selectedIso && city.countryCode !== selectedIso) continue;
      if (city.population < popThreshold) continue;
      // Every city is at the same radius, so alignment also ranks by distance.
      const alignment = position.dot(this.cityViewDirection);
      if (alignment > 0.15 * CITY_RADIUS) candidates.push({ city, position, alignment });
    }
    candidates.sort((a, b) => b.alignment - a.alignment);

    const maxCities = 200;
    const nextKeys = new Set<string>();
    const isEn = this.localeService.locale() === 'en';

    for (const { city: c, position } of candidates.slice(0, maxCities)) {
      const key = c.name + '-' + c.countryCode;
      nextKeys.add(key);
      if (this.activeCitySprites.has(key)) continue;

      const sprite = this.createTextSprite(isEn ? c.name : c.nameTr);
      sprite.position.copy(position);
      sprite.userData = { ...c, kind: 'city' };
      sprite.material.opacity = opacity;
      this.citiesGroup.add(sprite);
      this.activeCitySprites.set(key, sprite);
    }

    for (const [key, sprite] of this.activeCitySprites.entries()) {
      if (!nextKeys.has(key)) {
        this.citiesGroup.remove(sprite);
        disposeHierarchy(sprite);
        this.activeCitySprites.delete(key);
      }
    }

    this.citiesGroup.visible = this.citiesGroup.children.length > 0;
  }

  private updateDragSpeed(distance: number): void {
    const minD = 1.04;
    const maxD = 3.0;
    const t = (distance - minD) / (maxD - minD);
    this.controls.rotateSpeed = THREE.MathUtils.lerp(0.08, 0.45, THREE.MathUtils.clamp(t, 0.0, 1.0));
  }

  // ── Air Quality Layer ──

  private rebuildAirQuality(items: readonly AirQualityItem[]): void {
    disposeGroup(this.airQualityGroup);

    const opacity = this.airQualityOpacity();

    for (const aq of items) {
      const pos = this.latLngToVector3(aq.lat, aq.lng, 1.004);
      const color = new THREE.Color(aqiColor(aq.level));

      // Invisible Click Hitbox
      const hitboxGeom = new THREE.SphereGeometry(0.04, 8, 8);
      const hitboxMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });
      const hitbox = new THREE.Mesh(hitboxGeom, hitboxMat);
      hitbox.position.copy(pos);
      hitbox.userData = {
        kind: 'airQuality',
        aqiId: aq.id,
        baseOpacity: 0.85,
        pulseOffset: Math.random() * Math.PI * 2
      };

      // Precise Visual Marker — slightly larger than other dots
      const geometry = new THREE.SphereGeometry(0.012, 10, 10);
      const material = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85 * opacity,
        depthWrite: false
      });
      const visual = new THREE.Mesh(geometry, material);
      hitbox.add(visual);

      // Glow halo — color-coded
      const haloGeom = new THREE.SphereGeometry(0.022, 10, 10);
      const haloMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.2 * opacity,
        depthWrite: false
      });
      const halo = new THREE.Mesh(haloGeom, haloMat);
      halo.userData = { kind: 'aq-halo', baseOpacity: 0.2 };
      hitbox.add(halo);

      this.airQualityGroup.add(hitbox);
    }
  }

  private applyAirQualityOpacity(opacity: number): void {
    for (const child of this.airQualityGroup.children) {
      if (child instanceof THREE.Mesh) {
        const data = child.userData as { baseOpacity?: number };
        const base = data.baseOpacity ?? 0.85;
        const visual = child.children[0] as THREE.Mesh;
        if (visual) (visual.material as THREE.MeshBasicMaterial).opacity = base * opacity;
        const halo = child.children[1] as THREE.Mesh;
        if (halo) (halo.material as THREE.MeshBasicMaterial).opacity = 0.2 * opacity;
      }
    }
  }

  private animateAirQualityPulse(): void {
    if (!this.airQualityGroup.visible) return;
    const t = performance.now() / 1000;
    const opacity = this.airQualityOpacity();
    for (const child of this.airQualityGroup.children) {
      if (!(child instanceof THREE.Mesh)) continue;
      const halo = child.children[1] as THREE.Mesh;
      if (halo) {
        const data = child.userData as { pulseOffset?: number };
        const phase = data.pulseOffset ?? 0;
        const pulse = 0.6 + Math.sin(t * 1.2 + phase) * 0.4;
        (halo.material as THREE.MeshBasicMaterial).opacity = 0.2 * opacity * pulse;
        const s = 1 + Math.sin(t * 1.2 + phase) * 0.15;
        halo.scale.setScalar(s);
      }
    }
  }

  // ── Cyber Threat / Shooting Star animations ──

  private activeThreatAnimations: any[] = [];

  private rebuildCyberThreats(items: readonly any[]): void {
    disposeGroup(this.cyberThreatGroup);
    this.activeThreatAnimations = [];

    if (!items || items.length === 0) return;

    const coords = this.coordinates();
    if (coords.length === 0) return;

    const countryMap = new Map<string, { lat: number; lng: number }>();
    for (const c of coords) {
      if (c.isoCode && c.latitude != null && c.longitude != null) {
        countryMap.set(c.isoCode.toUpperCase(), { lat: c.latitude, lng: c.longitude });
      }
    }

    for (const item of items) {
      const srcCode = item.srcCode?.toUpperCase();
      const targetCode = item.targetCode?.toUpperCase();
      if (!srcCode || !targetCode) continue;

      const srcCoord = countryMap.get(srcCode);
      const targetCoord = countryMap.get(targetCode);
      if (!srcCoord || !targetCoord) continue;

      const pStart = this.latLngToVector3(srcCoord.lat, srcCoord.lng, 1.005);
      const pEnd = this.latLngToVector3(targetCoord.lat, targetCoord.lng, 1.005);

      const dist = pStart.distanceTo(pEnd);
      if (dist < 0.05) continue;

      const pMid = new THREE.Vector3().addVectors(pStart, pEnd).normalize();
      const arcHeight = 0.08 + dist * 0.18;
      const pControl = pMid.clone().multiplyScalar(1.0 + arcHeight);
      const curve = new THREE.QuadraticBezierCurve3(pStart, pControl, pEnd);

      const points = curve.getPoints(50);
      const geom = new THREE.BufferGeometry().setFromPoints(points);
      const colorHex = item.severity === 'critical' ? 0xf43f5e : (item.severity === 'warning' ? 0xf59e0b : 0xa855f7);
      const color = new THREE.Color(colorHex);

      const lineMat = new THREE.LineBasicMaterial({
        color: color.clone(),
        transparent: true,
        opacity: 0.25,
        depthWrite: false
      });
      const line = new THREE.Line(geom, lineMat);
      this.cyberThreatGroup.add(line);

      const headGeom = new THREE.SphereGeometry(0.010, 8, 8);
      const headMat = new THREE.MeshBasicMaterial({
        color: color.clone(),
        transparent: true,
        opacity: 0.95,
        depthWrite: false
      });
      const headParticle = new THREE.Mesh(headGeom, headMat);
      this.cyberThreatGroup.add(headParticle);

      const trailCount = 8;
      const trailParticles: THREE.Mesh[] = [];
      for (let i = 0; i < trailCount; i++) {
        const trailGeom = new THREE.SphereGeometry(0.008 * (1.0 - (i / trailCount)), 6, 6);
        const trailMat = new THREE.MeshBasicMaterial({
          color: color.clone(),
          transparent: true,
          opacity: 0.6 * (1.0 - (i / trailCount)),
          depthWrite: false
        });
        const p = new THREE.Mesh(trailGeom, trailMat);
        this.cyberThreatGroup.add(p);
        trailParticles.push(p);
      }

      const speed = 0.005 + Math.random() * 0.006;
      const progress = Math.random();

      this.activeThreatAnimations.push({
        id: item.id,
        curve,
        points,
        line,
        headParticle,
        trailParticles,
        progress,
        speed,
        severity: item.severity
      });
    }
  }

  private animateCyberThreats(): void {
    for (const anim of this.activeThreatAnimations) {
      anim.progress += anim.speed;
      if (anim.progress > 1.0) {
        anim.progress = 0.0;
        anim.speed = 0.005 + Math.random() * 0.006;
      }

      const pHead = anim.curve.getPointAt(anim.progress);
      anim.headParticle.position.copy(pHead);

      const trailCount = anim.trailParticles.length;
      for (let i = 0; i < trailCount; i++) {
        const t = anim.progress - (i + 1) * 0.015;
        const p = anim.trailParticles[i];
        if (t < 0.0) {
          p.scale.setScalar(0.0001);
        } else {
          const pos = anim.curve.getPointAt(t);
          p.position.copy(pos);
          p.scale.setScalar(1.0);
        }
      }
    }
  }
}

function magnitudeRadius(mag: number): number {
  const m = Math.max(0, mag);
  return THREE.MathUtils.clamp(0.006 + Math.pow(m, 1.5) * 0.003, 0.006, 0.04);
}

function gdeltToneColor(tone: number): THREE.Color {
  // GDELT tone: -100 (negative) → 100 (positive). Most articles fall in [-10, 10].
  const t = THREE.MathUtils.clamp((tone + 10) / 20, 0, 1);
  // Red → gray → green ramp via HSL hue interpolation.
  const hue = THREE.MathUtils.lerp(0, 0.33, t);
  const sat = Math.max(0.25, 1 - Math.abs(0.5 - t));
  return new THREE.Color().setHSL(hue, sat, 0.55);
}

function magnitudeColor(mag: number): THREE.Color {
  const t = THREE.MathUtils.clamp((mag - 1.5) / (7.5 - 1.5), 0, 1);
  const hue = THREE.MathUtils.lerp(0.62, 0.02, t);
  const sat = 0.85;
  const light = THREE.MathUtils.lerp(0.55, 0.6, t);
  return new THREE.Color().setHSL(hue, sat, light);
}

function nextLodFrame(signal: AbortSignal): Promise<void> {
  return new Promise(resolve => {
    const frame = requestAnimationFrame(() => {
      signal.removeEventListener('abort', cancel);
      resolve();
    });
    function cancel(): void {
      cancelAnimationFrame(frame);
      resolve();
    }
    signal.addEventListener('abort', cancel, { once: true });
  });
}

function disposeHierarchy(root: THREE.Object3D, textures = new Set<THREE.Texture>()): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse(object => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Points) {
      geometries.add(object.geometry);
    } else if (!(object instanceof THREE.Sprite)) {
      return;
    }

    // All label sprites share one geometry disposed with the viewer.
    const material = object.material;
    if (Array.isArray(material)) material.forEach(item => materials.add(item));
    else materials.add(material);
  });

  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture) textures.add(value);
    }
    if (material instanceof THREE.ShaderMaterial) {
      for (const { value } of Object.values(material.uniforms)) {
        if (value instanceof THREE.Texture) textures.add(value);
      }
    }
    material.dispose();
  }
  textures.forEach(texture => texture.dispose());
  geometries.forEach(geometry => geometry.dispose());
}

function disposeGroup(group: THREE.Group): void {
  disposeHierarchy(group);
  group.clear();
}

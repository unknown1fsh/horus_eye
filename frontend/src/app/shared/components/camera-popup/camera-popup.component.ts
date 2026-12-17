import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CameraFeedItem } from '../../models/camera-feed.model';
import { LocaleService } from '../../services/locale.service';
import { TranslatePipe } from '../../i18n/t.pipe';
import { SkeletonComponent } from '../skeleton/skeleton.component';
import { UiModalComponent } from '../../ui/ui-modal/ui-modal.component';
import { UiBadgeComponent } from '../../ui/ui-badge/ui-badge.component';

interface HlsLike {
  loadSource(url: string): void;
  attachMedia(el: HTMLMediaElement): void;
  destroy(): void;
  on(event: string, handler: (...args: unknown[]) => void): void;
}

interface HlsCtor {
  new (config?: Record<string, unknown>): HlsLike;
  isSupported(): boolean;
  Events: { ERROR: string; MANIFEST_PARSED: string };
}

@Component({
  selector: 'app-camera-popup',
  standalone: true,
  imports: [TranslatePipe, SkeletonComponent, UiModalComponent, UiBadgeComponent],
  templateUrl: './camera-popup.component.html',
  styleUrl: './camera-popup.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CameraPopupComponent implements OnDestroy {
  readonly camera = input<CameraFeedItem | null>(null);
  readonly close = output<void>();

  protected readonly videoEl = viewChild<ElementRef<HTMLVideoElement>>('videoEl');
  protected readonly status = signal<'idle' | 'loading' | 'error'>('idle');
  protected readonly refreshTick = signal(0);

  private readonly sanitizer = inject(DomSanitizer);
  private readonly localeService = inject(LocaleService);

  protected readonly modalTitle = computed(() => {
    const cam = this.camera();
    if (!cam) return '';
    return this.localeService.locale() === 'en'
      ? (cam.name ?? cam.nameTr ?? '')
      : (cam.nameTr ?? cam.name ?? '');
  });

  protected readonly safeUrl = computed<SafeResourceUrl | null>(() => {
    const cam = this.camera();
    if (!cam || cam.type !== 'youtube') return null;
    return this.sanitizer.bypassSecurityTrustResourceUrl(this.youtubeEmbedUrl(cam.streamUrl));
  });

  protected readonly refreshUrl = computed(() => {
    const cam = this.camera();
    const tick = this.refreshTick();
    if (!cam) return '';
    const sep = cam.streamUrl.includes('?') ? '&' : '?';
    return `${cam.streamUrl}${sep}_t=${tick}`;
  });

  private hls: HlsLike | null = null;
  private hlsModulePromise: Promise<HlsCtor> | null = null;

  constructor() {
    effect(() => {
      const cam = this.camera();
      const video = this.videoEl()?.nativeElement;
      this.disposeHls();
      if (!cam || cam.type !== 'hls' || !video) return;
      this.status.set('loading');
      void this.attachHls(cam.streamUrl, video);
    });

    effect(onCleanup => {
      const cam = this.camera();
      if (!cam || !this.isRefreshable(cam.type)) return;

      this.refreshTick.set(0);
      const timer = setInterval(() => this.refreshTick.update(value => value + 1), 5000);
      onCleanup(() => clearInterval(timer));
    });
  }

  ngOnDestroy(): void {
    this.disposeHls();
  }

  private youtubeEmbedUrl(url: string): string {
    try {
      const parsed = new URL(url);
      if (parsed.hostname.includes('youtube.com')) {
        const videoId = parsed.searchParams.get('v');
        if (videoId) return `https://www.youtube.com/embed/${videoId}`;
        const embedMatch = parsed.pathname.match(/\/embed\/([A-Za-z0-9_-]+)/);
        if (embedMatch) return `https://www.youtube.com/embed/${embedMatch[1]}`;
      }
      if (parsed.hostname === 'youtu.be') {
        const videoId = parsed.pathname.split('/').filter(Boolean)[0];
        if (videoId) return `https://www.youtube.com/embed/${videoId}`;
      }
    } catch {
      // fall back to original URL
    }
    return url;
  }

  protected isVideoSnapshot(url: string): boolean {
    return /\.mp4(\?|$)/i.test(url) || /format=mp4/i.test(url) || /\/video\//i.test(url);
  }

  private async attachHls(url: string, video: HTMLVideoElement): Promise<void> {
    try {
      const nativeHls = video.canPlayType('application/vnd.apple.mpegurl');
      if (nativeHls) {
        video.src = url;
        this.status.set('idle');
        return;
      }

      const Hls = await this.loadHls();
      if (!Hls.isSupported()) {
        this.status.set('error');
        return;
      }
      const hls = new Hls({ maxBufferLength: 30 });
      hls.on(Hls.Events.MANIFEST_PARSED, () => this.status.set('idle'));
      hls.on(Hls.Events.ERROR, (...args: unknown[]) => {
        const data = args[1] as { fatal?: boolean } | undefined;
        if (data?.fatal) this.status.set('error');
      });
      hls.loadSource(url);
      hls.attachMedia(video);
      this.hls = hls;
    } catch {
      this.status.set('error');
    }
  }

  private async loadHls(): Promise<HlsCtor> {
    if (!this.hlsModulePromise) {
      this.hlsModulePromise = import('hls.js').then(m => (m.default ?? m) as unknown as HlsCtor);
    }
    return this.hlsModulePromise;
  }

  private isRefreshable(type: CameraFeedItem['type']): boolean {
    return type === 'jpeg-refresh' || type === 'http_image';
  }

  private disposeHls(): void {
    if (this.hls) {
      try {
        this.hls.destroy();
      } catch {
        // ignore
      }
      this.hls = null;
    }
  }
}

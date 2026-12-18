import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RealtimeStreamService } from '../../services/realtime-stream.service';
import { LocaleService } from '../../services/locale.service';

@Component({
  selector: 'app-stream-status',
  standalone: true,
  templateUrl: './stream-status.component.html',
  styleUrl: './stream-status.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StreamStatusComponent {
  private readonly stream = inject(RealtimeStreamService);
  private readonly locale = inject(LocaleService);

  protected readonly state = this.stream.state;

  protected readonly labelText = computed(() => {
    this.locale.locale();
    switch (this.state()) {
      case 'connected':
        return this.locale.t('status.live');
      case 'connecting':
        return this.locale.t('panel.layers.loading').replace('…', '');
      default:
        return this.locale.t('status.disconnected');
    }
  });

  protected readonly tooltip = computed(() => {
    const subs = this.stream.subscribers();
    const last = this.stream.lastHeartbeat();
    const parts: string[] = [];
    if (subs != null) parts.push(`subscribers=${subs}`);
    if (last != null) parts.push(`last=${new Date(last).toLocaleTimeString()}`);
    return parts.join(' · ') || this.labelText();
  });
}

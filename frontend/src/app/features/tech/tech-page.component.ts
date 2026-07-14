import { Component, OnInit, OnDestroy, inject, computed, signal } from '@angular/core';
import { EnterpriseDataService } from '../../shared/services/enterprise-data.service';
import { LocaleService } from '../../shared/services/locale.service';
import { LoadingStateComponent } from '../../shared/components/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../shared/components/error-state/error-state.component';
import { GlobeViewerComponent } from '../../shared/components/globe-viewer/globe-viewer.component';
import { GlobeDataService } from '../../shared/services/globe-data.service';

@Component({
  selector: 'app-tech-page',
  standalone: true,
  imports: [LoadingStateComponent, ErrorStateComponent, GlobeViewerComponent],
  template: `
    <div class="tech-page">
      <header class="page-head">
        <h1 class="title">
          <span class="icon">💻</span>
          {{ isEn() ? 'TECHNOLOGY SYSTEMS MONITOR' : 'TEKNOLOJİ SİSTEMLERİ TAKİP TERMİNALİ' }}
        </h1>
        <p class="tagline">
          {{ isEn() ? 'Cloud Uptime · Cyber Attack Vectors · AI Benchmarks · Lead Times' : 'Bulut Çalışma Süreleri · Siber Saldırı Vektörleri · Yapay Zeka Testleri' }}
        </p>
      </header>

      @if (dataService.loading()['tech'] && !dataService.techData()) {
        <div class="center-loading">
          <app-loading-state />
        </div>
      } @else if (dataService.error()['tech']; as err) {
        <div class="center-error">
          <app-error-state [message]="err" (retry)="refreshData()" />
        </div>
      } @else if (dataService.techData(); as data) {
        <div class="dashboard-grid">
          <!-- LEFT SIDEBAR: Cloud Services Outages -->
          <div class="col left-col">
            <section class="card">
              <h2 class="card-title">☁️ {{ isEn() ? 'Cloud & Core Services Uptime' : 'Bulut ve Çekirdek Servis Durumları' }} <span class="live-badge">LIVE</span></h2>
              <div class="list">
                @for (c of data.outages; track c.service) {
                  <div class="svc-row">
                    <div class="svc-info">
                      <span class="svc-name">{{ c.service }}</span>
                    </div>
                    <span class="svc-status" [class]="statusClass(c.status)">{{ c.status }}</span>
                  </div>
                }
              </div>
            </section>

            <!-- CVE Vulnerabilities Card -->
            <section class="card">
              <h2 class="card-title">🛡️ {{ isEn() ? 'Critical CVE Intel Stream' : 'Kritik CVE İstihbarat Akışı' }} <span class="live-badge">LIVE</span></h2>
              <div class="list">
                @for (v of data.vulnerabilities; track v.id) {
                  <div class="svc-row" style="align-items: flex-start; padding: 6px 0;">
                    <div class="svc-info" style="gap: 4px;">
                      <div style="display: flex; align-items: center; gap: 8px;">
                        <span class="svc-name" style="font-family: monospace; color: #a855f7;">{{ v.id }}</span>
                        <span class="svc-ping" style="font-weight: 700; color: #cbd5e1;">{{ v.name }}</span>
                      </div>
                      <span class="svc-ping">{{ isEn() ? 'Score' : 'Skor' }}: {{ v.score }} · Status: {{ v.status }} · {{ v.timeAgo }}</span>
                    </div>
                    <span class="svc-status" [class]="v.severity" style="border-radius: 4px; font-size: 8px;">{{ v.severity }}</span>
                  </div>
                }
              </div>
            </section>
          </div>

          <!-- CENTER: Live Cybersecurity Threat Vectors -->
          <div class="col center-col">
            <section class="card cyber-card">
              <h2 class="card-title">📡 {{ isEn() ? 'Live Cybersecurity Attack Streams' : 'Canlı Siber Saldırı Akış Haritası' }} <span class="static-badge">SIM</span></h2>
              <!-- Dynamic map-like graphic with animated packets -->
              <div class="threat-map-container">
                <app-globe-viewer
                  [coordinates]="globeData()"
                  [isCyberTheme]="true"
                  [cyberThreats]="data.threats"
                  style="width: 100%; height: 100%; display: block;"
                />
              </div>

              <!-- Threat details list -->
              <div class="threat-list">
                @for (t of data.threats; track t.id) {
                  <div class="threat-row" [class]="t.severity">
                    <span class="threat-sev-tag">{{ t.severity }}</span>
                    <div class="threat-details">
                      <span class="threat-type">{{ t.type }}</span>
                      <span class="threat-route">
                        {{ t.srcCountry }} ({{ t.srcCode }}) ➔ {{ t.targetCountry }} ({{ t.targetCode }})
                      </span>
                    </div>
                    <span class="threat-traffic monospace">{{ t.loadKbps }} kb/s</span>
                  </div>
                }
              </div>
            </section>
          </div>

          <!-- RIGHT SIDEBAR: AI Benchmarks & Chip Lead Times -->
          <div class="col right-col">
            <!-- AI Benchmarks -->
            <section class="card">
              <h2 class="card-title">🤖 {{ isEn() ? 'LLM Model Benchmark Matrix' : 'Büyük Dil Modelleri Karşılaştırması' }} <span class="static-badge">REF</span></h2>
              <div class="ai-list">
                @for (model of data.aiModels; track model.name) {
                  <div class="model-row">
                    <div class="model-head">
                      <span class="model-name">{{ model.name }}</span>
                      <span class="model-lat">Latency: {{ model.latency }}s</span>
                    </div>
                    <div class="metrics-scores">
                      <div class="score">
                        <span class="score-lbl">MMLU</span>
                        <span class="score-val">{{ model.mmlu }}%</span>
                      </div>
                      <div class="score">
                        <span class="score-lbl">GSM8K</span>
                        <span class="score-val">{{ model.gsm8k }}%</span>
                      </div>
                      <div class="score">
                        <span class="score-lbl">Code</span>
                        <span class="score-val">{{ model.humanEval }}%</span>
                      </div>
                    </div>
                  </div>
                }
              </div>
            </section>

            <!-- Chip Lead Times Widget -->
            <section class="card">
              <h2 class="card-title">⚡ {{ isEn() ? 'AI GPU Lead Times (NVIDIA H100)' : 'Yapay Zeka GPU Tedarik Süreleri' }}</h2>
              <div class="lead-widget">
                <div class="gauge-box">
                  <svg class="gauge" viewBox="0 0 100 60">
                    <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="8" stroke-linecap="round" />
                    <!-- Slashed down to 18 weeks -->
                    <path d="M 10 50 A 40 40 0 0 1 45 15" fill="none" stroke="#a855f7" stroke-width="8" stroke-linecap="round" />
                    <text x="50" y="46" font-size="16" font-weight="800" fill="#fff" text-anchor="middle">18</text>
                    <text x="50" y="56" font-size="8" fill="#64748b" text-anchor="middle">WEEKS WAIT</text>
                  </svg>
                </div>
                <div class="lead-meta">
                  <span class="lead-change down">▼ {{ isEn() ? 'Down from 40 weeks' : '40 haftadan geriledi' }}</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .tech-page {
      width: 100%;
      height: 100vh;
      background: radial-gradient(circle at top right, rgba(168, 85, 247, 0.08), transparent 45%), #05070f;
      color: #e2e8f0;
      padding: 78px 20px 20px 20px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
    }
    .page-head {
      margin-bottom: 16px;
    }
    .title {
      font-size: 20px;
      font-weight: 800;
      letter-spacing: 1.5px;
      color: #fff;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .title .icon {
      filter: drop-shadow(0 0 8px #a855f7);
    }
    .tagline {
      font-size: 12px;
      color: #64748b;
      margin-top: 2px;
    }
    .center-loading, .center-error {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .dashboard-grid {
      display: grid;
      grid-template-columns: 320px 1fr 320px;
      gap: 16px;
      flex: 1;
      min-height: 0;
    }
    .col {
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-height: 0;
    }
    .card {
      background: rgba(10, 15, 30, 0.72);
      border: 1px solid rgba(168, 85, 247, 0.15);
      border-top: 3px solid #a855f7;
      border-radius: 14px;
      padding: 16px;
      backdrop-filter: blur(20px);
      box-shadow: 0 10px 30px rgba(0,0,0,0.4);
      display: flex;
      flex-direction: column;
    }
    .card-title {
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.2px;
      color: #fff;
      margin-bottom: 14px;
      border-bottom: 1px solid rgba(255,255,255,0.06);
      padding-bottom: 6px;
    }
    .list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      overflow-y: auto;
    }
    .svc-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-bottom: 8px;
      border-bottom: 1px solid rgba(255,255,255,0.03);
    }
    .svc-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .svc-name {
      font-size: 12px;
      font-weight: 600;
      color: #fff;
    }
    .svc-ping {
      font-size: 9px;
      color: #64748b;
    }
    .svc-status {
      font-size: 9.5px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 12px;
      text-transform: uppercase;
    }
    .svc-status.operational { background: rgba(34,197,94,0.15); color: #22c55e; }
    .svc-status.degraded { background: rgba(245,158,11,0.15); color: #f59e0b; }
    .svc-status.outage { background: rgba(244,63,94,0.15); color: #f43f5e; }
    .svc-status.critical { background: rgba(244,63,94,0.15); color: #f43f5e; border: 1px solid rgba(244,63,94,0.3); }
    .svc-status.high { background: rgba(245,158,11,0.15); color: #f59e0b; border: 1px solid rgba(245,158,11,0.3); }
    .svc-status.medium { background: rgba(168,85,247,0.15); color: #a855f7; border: 1px solid rgba(168,85,247,0.3); }

    /* Cyber Card */
    .cyber-card {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .threat-map-container {
      width: 100%;
      height: 420px;
      background: #000;
      border: 1px solid rgba(212, 175, 55, 0.2);
      border-radius: 10px;
      position: relative;
      overflow: hidden;
      margin-bottom: 12px;
    }
    .threat-map {
      width: 100%;
      height: auto;
    }
    .threat-list {
      flex: 1;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 250px;
    }
    .threat-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 12px;
      background: rgba(255,255,255,0.02);
      border: 1px solid rgba(255,255,255,0.04);
      border-radius: 8px;
    }
    .threat-sev-tag {
      font-size: 8px;
      font-weight: 800;
      text-transform: uppercase;
      padding: 2px 6px;
      border-radius: 4px;
      width: 60px;
      text-align: center;
    }
    .threat-row.critical { border-left: 2px solid #f43f5e; }
    .threat-row.critical .threat-sev-tag { background: rgba(244,63,94,0.15); color: #f43f5e; }
    .threat-row.warning { border-left: 2px solid #f59e0b; }
    .threat-row.warning .threat-sev-tag { background: rgba(245,158,11,0.15); color: #f59e0b; }
    .threat-row.info { border-left: 2px solid #a855f7; }
    .threat-row.info .threat-sev-tag { background: rgba(168,85,247,0.15); color: #a855f7; }

    .threat-details {
      display: flex;
      flex-direction: column;
      gap: 2px;
      flex: 1;
      min-width: 0;
    }
    .threat-type {
      font-size: 12px;
      font-weight: 600;
      color: #fff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .threat-route {
      font-size: 9.5px;
      color: #64748b;
    }
    .threat-traffic {
      font-size: 11px;
      font-weight: 700;
      color: #cbd5e1;
    }

    /* AI List */
    .ai-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .model-row {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-bottom: 8px;
      border-bottom: 1px solid rgba(255,255,255,0.04);
    }
    .model-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .model-name {
      font-size: 13px;
      font-weight: 700;
      color: #fff;
    }
    .model-lat {
      font-size: 9.5px;
      color: #64748b;
    }
    .metrics-scores {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 8px;
    }
    .score {
      background: rgba(255,255,255,0.02);
      border: 1px solid rgba(255,255,255,0.04);
      border-radius: 6px;
      padding: 6px 8px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }
    .score-lbl {
      font-size: 8px;
      color: #64748b;
      font-weight: 700;
      text-transform: uppercase;
    }
    .score-val {
      font-size: 12px;
      font-weight: 700;
      color: #a855f7;
    }

    /* GPU Lead times */
    .lead-widget {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }
    .gauge-box {
      width: 100%;
      max-width: 160px;
    }
    .gauge {
      width: 100%;
      height: auto;
    }
    .lead-meta {
      font-size: 10px;
      font-weight: 700;
      color: #a855f7;
    }

    @keyframes particle-motion {
      to { stroke-dashoffset: -20px; }
    }
    .attack-line {
      animation: particle-motion 1.5s linear infinite;
    }

    @media (max-width: 1024px) {
      .dashboard-grid {
        grid-template-columns: 1fr;
      }
    }
    .live-badge {
      font-size: 8px;
      font-weight: 800;
      letter-spacing: 1.2px;
      background: rgba(168, 85, 247, 0.2);
      border: 1px solid rgba(168, 85, 247, 0.5);
      color: #a855f7;
      padding: 2px 6px;
      border-radius: 4px;
      vertical-align: middle;
      margin-left: 6px;
      text-shadow: 0 0 8px rgba(168, 85, 247, 0.4);
      animation: livePulse 2s ease-in-out infinite;
    }
    @keyframes livePulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.6; }
    }
    .static-badge {
      font-size: 8px;
      font-weight: 700;
      letter-spacing: 0.8px;
      background: rgba(100, 116, 139, 0.15);
      border: 1px solid rgba(100, 116, 139, 0.3);
      color: #64748b;
      padding: 2px 6px;
      border-radius: 4px;
      vertical-align: middle;
      margin-left: 6px;
    }
  `]
})
export class TechPageComponent implements OnInit, OnDestroy {
  protected readonly dataService = inject(EnterpriseDataService);
  private readonly localeService = inject(LocaleService);
  protected readonly globeDataService = inject(GlobeDataService);

  protected readonly isEn = computed(() => this.localeService.locale() === 'en');
  protected readonly globeData = signal<any[]>([]);

  private pollInterval: any = null;

  async ngOnInit(): Promise<void> {
    void this.dataService.fetchTech();
    await this.globeDataService.loadCoordinates();
    this.globeData.set(this.globeDataService.coordinates());

    this.pollInterval = setInterval(() => {
      void this.dataService.fetchTech();
    }, 60000);
  }

  ngOnDestroy(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }
  }

  async refreshData(): Promise<void> {
    await this.dataService.fetchTech();
  }

  protected statusClass(status: string): string {
    const s = status.toLowerCase();
    if (s.includes('operational')) return 'operational';
    if (s.includes('degraded')) return 'degraded';
    if (s.includes('partial')) return 'degraded';
    if (s.includes('major')) return 'outage';
    if (s.includes('maintenance')) return 'degraded';
    return 'operational';
  }

  protected generateAttackPath(idx: number, severity: string): string {
    // Generate curved paths between attacking / defending points
    // abstract coordinates
    const paths = [
      'M 80 50 Q 150 20 280 70',
      'M 340 30 Q 220 80 140 130',
      'M 100 120 Q 200 40 380 50',
      'M 400 80 Q 260 120 80 140',
      'M 120 60 Q 280 150 410 90',
      'M 50 140 Q 250 50 320 40'
    ];
    return paths[idx % paths.length];
  }
}

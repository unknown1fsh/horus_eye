import { Component, OnInit, OnDestroy, inject, computed, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { EnterpriseDataService } from '../../shared/services/enterprise-data.service';
import { LocaleService } from '../../shared/services/locale.service';
import { LoadingStateComponent } from '../../shared/components/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../shared/components/error-state/error-state.component';

@Component({
  selector: 'app-commodity-page',
  standalone: true,
  imports: [DecimalPipe, LoadingStateComponent, ErrorStateComponent],
  template: `
    <div class="commodity-page">
      <header class="page-head">
        <h1 class="title">
          <span class="icon">⛽</span>
          {{ isEn() ? 'COMMODITY & SUPPLY CHAIN TERMINAL' : 'EMTİA VE TEDARİK ZİNCİRİ TERMİNALİ' }}
        </h1>
        <p class="tagline">
          {{ isEn() ? 'Energy · Strategic Metals · Shipping Bottlenecks · Carbon Trading' : 'Enerji · Stratejik Metaller · Nakliye Tıkanıklıkları · Karbon Piyasası' }}
        </p>
      </header>

      @if (dataService.loading()['commodity'] && !dataService.commodityData()) {
        <div class="center-loading">
          <app-loading-state />
        </div>
      } @else if (dataService.error()['commodity']; as err) {
        <div class="center-error">
          <app-error-state [message]="err" (retry)="refreshData()" />
        </div>
      } @else if (dataService.commodityData(); as data) {
        <div class="dashboard-grid">
          <!-- LEFT SIDEBAR: Energy & Emission Markets -->
          <div class="col left-col">
            <!-- Energy Prices Card -->
            <section class="card">
              <h2 class="card-title">🔥 {{ isEn() ? 'Energy & Fuels' : 'Enerji ve Yakıtlar' }} <span class="static-badge">REF</span></h2>
              <div class="list">
                @for (energy of energyItems(data.prices); track energy.name) {
                  <div class="item-row">
                    <div class="info">
                      <span class="item-name">{{ energy.name }}</span>
                      <span class="unit">{{ energy.unit }}</span>
                    </div>
                    <svg class="sparkline" viewBox="0 0 100 30">
                      <path
                        [attr.d]="generateSparklinePath(energy.history)"
                        fill="none"
                        [attr.stroke]="energy.change24h >= 0 ? '#f59e0b' : '#f43f5e'"
                        stroke-width="1.5"
                      />
                    </svg>
                    <div class="price-box">
                      <span class="price">{{ energy.price | number:'1.2-2' }}</span>
                      <span class="change" [class.up]="energy.change24h >= 0" [class.down]="energy.change24h < 0">
                        {{ energy.change24h >= 0 ? '+' : '' }}{{ energy.change24h | number:'1.2-2' }}%
                      </span>
                    </div>
                  </div>
                }
              </div>
            </section>

            <!-- Carbon Permits Card -->
            <section class="card">
              <h2 class="card-title">🌱 {{ isEn() ? 'Carbon Allowances' : 'Karbon Salınım Kotaları' }} <span class="static-badge">REF</span></h2>
              <div class="list">
                @for (cb of data.carbonAllowances; track cb.market) {
                  <div class="item-row">
                    <div class="info">
                      <span class="item-name">{{ cb.market }}</span>
                      <span class="unit">{{ cb.currency }} / Tonne</span>
                    </div>
                    <div class="price-box">
                      <span class="price">{{ cb.price | number:'1.2-2' }}</span>
                      <span class="change" [class.up]="cb.change24h >= 0" [class.down]="cb.change24h < 0">
                        {{ cb.change24h >= 0 ? '+' : '' }}{{ cb.change24h | number:'1.2-2' }}%
                      </span>
                    </div>
                  </div>
                }
              </div>
            </section>
          </div>

          <!-- CENTER: Strategic Metals & Agriculture -->
          <div class="col center-col">
            <!-- Metals Grid -->
            <section class="card">
              <h2 class="card-title">⚒️ {{ isEn() ? 'Strategic & Precious Metals' : 'Stratejik ve Değerli Metaller' }} <span class="static-badge">REF</span></h2>
              <div class="metals-grid">
                @for (metal of metalItems(data.prices); track metal.name) {
                  <div class="metal-tile" [style.--accent]="metal.change24h >= 0 ? '#f59e0b' : '#f43f5e'">
                    <div class="tile-header">
                      <span class="metal-name">{{ metal.name }}</span>
                      <span class="metal-change" [class.up]="metal.change24h >= 0" [class.down]="metal.change24h < 0">
                        {{ metal.change24h >= 0 ? '+' : '' }}{{ metal.change24h | number:'1.2-2' }}%
                      </span>
                    </div>
                    <div class="metal-price">
                      {{ metal.price | number:'1.1-2' }}
                      <span class="tile-unit">{{ metal.unit }}</span>
                    </div>
                    <svg class="tile-sparkline" viewBox="0 0 100 25">
                      <path
                        [attr.d]="generateSparklinePath(metal.history)"
                        fill="none"
                        [attr.stroke]="metal.change24h >= 0 ? '#f59e0b' : '#f43f5e'"
                        stroke-width="1.2"
                      />
                    </svg>
                  </div>
                }
              </div>
            </section>

            <!-- Agriculture Grid -->
            <section class="card">
              <h2 class="card-title">🌾 {{ isEn() ? 'Agricultural Commodities' : 'Tarım Emtiaları' }} <span class="static-badge">REF</span></h2>
              <div class="metals-grid">
                @for (agri of agricultureItems(data.prices); track agri.name) {
                  <div class="metal-tile" [style.--accent]="agri.change24h >= 0 ? '#f59e0b' : '#f43f5e'">
                    <div class="tile-header">
                      <span class="metal-name">{{ agri.name }}</span>
                      <span class="metal-change" [class.up]="agri.change24h >= 0" [class.down]="agri.change24h < 0">
                        {{ agri.change24h >= 0 ? '+' : '' }}{{ agri.change24h | number:'1.2-2' }}%
                      </span>
                    </div>
                    <div class="metal-price">
                      {{ agri.price | number:'1.1-2' }}
                      <span class="tile-unit">{{ agri.unit }}</span>
                    </div>
                    <svg class="tile-sparkline" viewBox="0 0 100 25">
                      <path
                        [attr.d]="generateSparklinePath(agri.history)"
                        fill="none"
                        [attr.stroke]="agri.change24h >= 0 ? '#f59e0b' : '#f43f5e'"
                        stroke-width="1.2"
                      />
                    </svg>
                  </div>
                }
              </div>
            </section>
          </div>

          <!-- RIGHT SIDEBAR: Shipping Lanes & Transit Bottlenecks & Alerts -->
          <div class="col right-col">
            <section class="card">
              <h2 class="card-title">🚢 {{ isEn() ? 'Shipping Transit Bottlenecks' : 'Denizyolu Darboğaz İzleme' }} <span class="static-badge">REF</span></h2>
              <div class="list">
                @for (sb of data.shippingBottlenecks; track sb.lane) {
                  <div class="sb-row">
                    <div class="sb-header">
                      <span class="sb-name">{{ sb.lane }}</span>
                      <span class="sb-risk" [class]="sb.risk.toLowerCase()">{{ sb.risk }} Risk</span>
                    </div>
                    <div class="sb-stats">
                      <div class="stat">
                        <span class="stat-lbl">{{ isEn() ? 'Delay' : 'Gecikme' }}</span>
                        <span class="stat-val">{{ sb.delayDays }} Days</span>
                      </div>
                      <div class="stat">
                        <span class="stat-lbl">{{ isEn() ? 'Waiting' : 'Bekleyen' }}</span>
                        <span class="stat-val">{{ sb.vesselsWaiting }} Vessels</span>
                      </div>
                    </div>
                    <div class="sb-progress-bg">
                      <div class="sb-progress-bar" [class]="sb.risk.toLowerCase()" [style.width.%]="sb.delayDays * 7"></div>
                    </div>
                  </div>
                }
              </div>
            </section>

            <!-- Global Baltic Freight Index Widget -->
            <section class="card">
              <h2 class="card-title">📊 {{ isEn() ? 'Global Dry Index (Baltic)' : 'Küresel Navlun Endeksi (Baltık)' }} <span class="static-badge">REF</span></h2>
              <div class="freight-widget">
                <div class="gauge-box">
                  <svg class="gauge" viewBox="0 0 100 60">
                    <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="8" stroke-linecap="round" />
                    <path d="M 10 50 A 40 40 0 0 1 72 26" fill="none" stroke="#f59e0b" stroke-width="8" stroke-linecap="round" />
                    <text x="50" y="46" font-size="16" font-weight="800" fill="#fff" text-anchor="middle">1,840</text>
                    <text x="50" y="56" font-size="8" fill="#64748b" text-anchor="middle">BDI POINTS</text>
                  </svg>
                </div>
                <div class="freight-meta">
                  <span class="freight-change up">▲ +2.4% {{ isEn() ? 'Weekly Change' : 'Haftalık Değişim' }}</span>
                </div>
              </div>
            </section>

            <!-- Supply Chain Alerts -->
            <section class="card">
              <h2 class="card-title">🚨 {{ isEn() ? 'Supply Chain Intel Alerts' : 'Tedarik Zinciri İstihbarat Akışı' }} <span class="static-badge">REF</span></h2>
              <div class="alerts-list">
                @for (alert of data.supplyChainAlerts; track alert.title) {
                  <div class="alert-row" [class]="alert.status">
                    <span class="alert-indicator"></span>
                    <div class="alert-body">
                      <p class="alert-desc">{{ alert.title }}</p>
                      <span class="alert-time">{{ alert.time }}</span>
                    </div>
                  </div>
                }
              </div>
            </section>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .commodity-page {
      width: 100%;
      height: 100vh;
      background: radial-gradient(circle at top right, rgba(245, 158, 11, 0.08), transparent 45%), #05070f;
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
      filter: drop-shadow(0 0 8px #f59e0b);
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
      border: 1px solid rgba(245, 158, 11, 0.15);
      border-top: 3px solid #f59e0b;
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
    .item-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-bottom: 8px;
      border-bottom: 1px solid rgba(255,255,255,0.03);
    }
    .info {
      display: flex;
      flex-direction: column;
      gap: 2px;
      width: 90px;
    }
    .item-name {
      font-size: 12px;
      font-weight: 600;
      color: #fff;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .unit {
      font-size: 9px;
      color: #64748b;
    }
    .sparkline {
      width: 70px;
      height: 25px;
    }
    .price-box {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 1px;
    }
    .price {
      font-size: 13px;
      font-weight: 700;
      font-family: monospace;
      color: #f8fafc;
    }
    .change {
      font-size: 9.5px;
      font-weight: 700;
    }
    .change.up { color: #22c55e; }
    .change.down { color: #f43f5e; }

    /* Metals Grid */
    .metals-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
      gap: 10px;
    }
    .metal-tile {
      background: rgba(255,255,255,0.02);
      border: 1px solid rgba(255,255,255,0.06);
      border-radius: 10px;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      transition: all 0.2s;
    }
    .metal-tile:hover {
      border-color: var(--accent);
      background: rgba(255,255,255,0.04);
      transform: translateY(-2px);
    }
    .tile-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .metal-name {
      font-size: 12px;
      font-weight: 700;
      color: #fff;
    }
    .metal-change {
      font-size: 10px;
      font-weight: 600;
    }
    .metal-change.up { color: #22c55e; }
    .metal-change.down { color: #f43f5e; }
    .metal-price {
      font-size: 15px;
      font-weight: 700;
      font-family: monospace;
    }
    .tile-unit {
      font-size: 9px;
      color: #64748b;
    }
    .tile-sparkline {
      height: 18px;
      width: 100%;
    }

    /* Alerts */
    .alerts-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      overflow-y: auto;
    }
    .alert-row {
      display: flex;
      gap: 12px;
      padding: 10px 12px;
      background: rgba(255,255,255,0.02);
      border: 1px solid rgba(255,255,255,0.05);
      border-radius: 8px;
    }
    .alert-indicator {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
      margin-top: 4px;
    }
    .alert-row.danger .alert-indicator { background: #f43f5e; box-shadow: 0 0 6px #f43f5e; }
    .alert-row.warning .alert-indicator { background: #f59e0b; box-shadow: 0 0 6px #f59e0b; }
    .alert-row.info .alert-indicator { background: #0ea5e9; box-shadow: 0 0 6px #0ea5e9; }
    .alert-body {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .alert-desc {
      font-size: 12px;
      font-weight: 500;
      color: #f1f5f9;
      line-height: 1.35;
    }
    .alert-time {
      font-size: 9px;
      color: #64748b;
    }

    /* Shipping Bottlenecks */
    .sb-row {
      padding: 10px 0;
      border-bottom: 1px solid rgba(255,255,255,0.04);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .sb-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .sb-name {
      font-size: 12px;
      font-weight: 600;
      color: #fff;
    }
    .sb-risk {
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      padding: 2px 6px;
      border-radius: 4px;
    }
    .sb-risk.critical { background: rgba(244,63,94,0.15); color: #f43f5e; }
    .sb-risk.high { background: rgba(245,158,11,0.15); color: #f59e0b; }
    .sb-risk.medium { background: rgba(14,165,233,0.15); color: #0ea5e9; }
    .sb-risk.low { background: rgba(34,197,94,0.15); color: #22c55e; }

    .sb-stats {
      display: flex;
      gap: 16px;
    }
    .stat {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }
    .stat-lbl {
      font-size: 9px;
      color: #64748b;
    }
    .stat-val {
      font-size: 11px;
      font-weight: 700;
      color: #cbd5e1;
    }
    .sb-progress-bg {
      height: 4px;
      background: rgba(255,255,255,0.06);
      border-radius: 2px;
      overflow: hidden;
    }
    .sb-progress-bar {
      height: 100%;
      border-radius: 2px;
    }
    .sb-progress-bar.critical { background: #f43f5e; }
    .sb-progress-bar.high { background: #f59e0b; }
    .sb-progress-bar.medium { background: #0ea5e9; }
    .sb-progress-bar.low { background: #22c55e; }

    /* Baltic dry widget */
    .freight-widget {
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
    .freight-meta {
      font-size: 10px;
      font-weight: 700;
      color: #22c55e;
    }

    @media (max-width: 1024px) {
      .dashboard-grid {
        grid-template-columns: 1fr;
      }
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
export class CommodityPageComponent implements OnInit, OnDestroy {
  protected readonly dataService = inject(EnterpriseDataService);
  private readonly localeService = inject(LocaleService);

  protected readonly isEn = computed(() => this.localeService.locale() === 'en');

  private pollInterval: any = null;

  ngOnInit(): void {
    void this.dataService.fetchCommodity();
    this.pollInterval = setInterval(() => {
      void this.dataService.fetchCommodity();
    }, 10000);
  }

  ngOnDestroy(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }
  }

  async refreshData(): Promise<void> {
    await this.dataService.fetchCommodity();
  }

  protected energyItems(pricesList: any[]): any[] {
    if (!pricesList) return [];
    return pricesList.filter(item =>
      item.name.includes('Crude') || item.name.includes('Gas') || item.name.includes('Coal')
    );
  }

  protected metalItems(pricesList: any[]): any[] {
    if (!pricesList) return [];
    return pricesList.filter(item =>
      item.name.includes('Gold') || item.name.includes('Silver') || 
      item.name.includes('Copper') || item.name.includes('Platinum') || 
      item.name.includes('Palladium') || item.name.includes('Lithium')
    );
  }

  protected agricultureItems(pricesList: any[]): any[] {
    if (!pricesList) return [];
    return pricesList.filter(item =>
      item.name.includes('Wheat') || item.name.includes('Soybeans') || 
      item.name.includes('Corn') || item.name.includes('Coffee')
    );
  }

  protected generateSparklinePath(points: number[]): string {
    if (!points || points.length < 2) return '';
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min || 1;

    let path = `M 0 ${30 - ((points[0] - min) / range) * 20 - 5}`;
    for (let i = 1; i < points.length; i++) {
      const x = (i / (points.length - 1)) * 100;
      const y = 30 - ((points[i] - min) / range) * 20 - 5;
      path += ` L ${x} ${y}`;
    }
    return path;
  }
}

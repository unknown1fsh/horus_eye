import { Component, OnInit, OnDestroy, inject, computed, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { EnterpriseDataService } from '../../shared/services/enterprise-data.service';
import { LocaleService } from '../../shared/services/locale.service';
import { LoadingStateComponent } from '../../shared/components/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../shared/components/error-state/error-state.component';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-finance-page',
  standalone: true,
  imports: [DecimalPipe, LoadingStateComponent, ErrorStateComponent, FormsModule],
  template: `
    <div class="finance-page">
      <header class="page-head">
        <h1 class="title">
          <span class="icon">📊</span>
          {{ isEn() ? 'FINANCIAL INTELLIGENCE TERMINAL' : 'FİNANSAL İSTİHBARAT TERMİNALİ' }}
        </h1>
        <p class="tagline">
          {{ isEn() ? 'Forex · Crypto Assets · Predictions · Yield Curves' : 'Forex · Kripto Varlıklar · Tahminler · Verim Eğrileri' }}
        </p>
      </header>

      @if (dataService.loading()['finance'] && !dataService.financeData()) {
        <div class="center-loading">
          <app-loading-state />
        </div>
      } @else if (dataService.error()['finance']; as err) {
        <div class="center-error">
          <app-error-state [message]="err" (retry)="refreshData()" />
        </div>
      } @else if (dataService.financeData(); as data) {
        <div class="dashboard-grid">
          <!-- LEFT SIDEBAR: Forex & Central Banks -->
          <div class="col left-col">
            <!-- Forex Card -->
            <section class="card">
              <h2 class="card-title">💵 {{ isEn() ? 'Forex Spot Exchange' : 'Forex Spot Piyasası' }} <span class="live-badge">LIVE</span></h2>
              <div class="list">
                @for (fx of data.forex; track fx.symbol) {
                  <div class="fx-row">
                    <div class="symbol-info">
                      <span class="symbol-name">{{ fx.symbol }}</span>
                      <span class="trend" [class.up]="fx.change24h >= 0" [class.down]="fx.change24h < 0">
                        {{ fx.change24h >= 0 ? '▲' : '▼' }} {{ fx.change24h | number:'1.2-2' }}%
                      </span>
                    </div>
                    <!-- Sparkline SVG -->
                    <svg class="sparkline" viewBox="0 0 100 30">
                      <path
                        [attr.d]="generateSparklinePath(fx.history)"
                        fill="none"
                        [attr.stroke]="fx.change24h >= 0 ? '#22c55e' : '#f43f5e'"
                        stroke-width="1.5"
                      />
                    </svg>
                    <span class="price">{{ fx.price | number:'1.2-4' }}</span>
                  </div>
                }
              </div>
            </section>

            <!-- Central Banks Card -->
            <section class="card">
              <h2 class="card-title">🏦 {{ isEn() ? 'Central Bank Rates' : 'Merkez Bankası Faizleri' }} <span class="static-badge">REF</span></h2>
              <div class="list">
                @for (cb of data.centralBanks; track cb.bank) {
                  <div class="cb-row">
                    <div class="cb-info">
                      <span class="cb-name">{{ cb.bank }}</span>
                      <span class="cb-meeting">Next: {{ cb.nextMeeting }}</span>
                    </div>
                    <span class="cb-rate">{{ cb.rate | number:'1.2-2' }}%</span>
                  </div>
                }
              </div>
            </section>

            <!-- Macro Indicators Card -->
            <section class="card">
              <h2 class="card-title">🌐 {{ isEn() ? 'Global Macro Indicators' : 'Küresel Makro Göstergeler' }} <span class="static-badge">REF</span></h2>
              <div class="list">
                @for (m of data.macroIndicators; track m.name) {
                  <div class="cb-row">
                    <div class="cb-info">
                      <span class="cb-name">{{ m.name }}</span>
                      <span class="cb-meeting">{{ m.period }}</span>
                    </div>
                    <div style="text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 2px;">
                      <span class="cb-rate">{{ m.value }}</span>
                      <span class="trend" [class.up]="m.trend === 'up'" [class.down]="m.trend === 'down'">
                        {{ m.trend === 'up' ? '▲' : '▼' }} {{ m.trend === 'up' ? (isEn() ? 'Up' : 'Yükseliş') : (isEn() ? 'Down' : 'Düşüş') }}
                      </span>
                    </div>
                  </div>
                }
              </div>
            </section>
          </div>

          <!-- CENTER: Crypto Grid & Interactive Converter -->
          <div class="col center-col">
            <!-- Crypto Grid -->
            <section class="card">
              <h2 class="card-title">🪙 {{ isEn() ? 'Crypto Asset Matrix' : 'Kripto Varlık Matrisi' }} <span class="live-badge">LIVE</span></h2>
              <div class="crypto-grid">
                @for (coin of data.crypto; track coin.symbol) {
                  <div class="crypto-tile" [style.--accent]="coin.change24h >= 0 ? '#22c55e' : '#f43f5e'">
                    <div class="tile-header">
                      <span class="coin-symbol">{{ coin.symbol }}</span>
                      <span class="coin-change" [class.up]="coin.change24h >= 0" [class.down]="coin.change24h < 0">
                        {{ coin.change24h >= 0 ? '+' : '' }}{{ coin.change24h | number:'1.2-2' }}%
                      </span>
                    </div>
                    <div class="coin-price">\${{ coin.price | number:'1.2-2' }}</div>
                    <!-- Small Sparkline inside tile -->
                    <svg class="tile-sparkline" viewBox="0 0 100 25">
                      <path
                        [attr.d]="generateSparklinePath(coin.history)"
                        fill="none"
                        [attr.stroke]="coin.change24h >= 0 ? '#22c55e' : '#f43f5e'"
                        stroke-width="1.2"
                      />
                    </svg>
                  </div>
                }
              </div>
            </section>

            <!-- Converter Calculator -->
            <section class="card">
              <h2 class="card-title">🧮 {{ isEn() ? 'Exchange Rate Calculator' : 'Döviz ve Kripto Çevirici' }}</h2>
              <div class="converter-box">
                <div class="input-group">
                  <input type="number" [(ngModel)]="calcAmount" (input)="calculate()" class="calc-input" />
                  <select [(ngModel)]="calcFrom" (change)="calculate()" class="calc-select">
                    <option value="USD">USD</option>
                    <option value="BTC">BTC</option>
                    <option value="ETH">ETH</option>
                    <option value="SOL">SOL</option>
                  </select>
                </div>
                <div class="arrow">⬇</div>
                <div class="input-group">
                  <span class="result-val">{{ calcResult | number:'1.2-4' }}</span>
                  <select [(ngModel)]="calcTo" (change)="calculate()" class="calc-select">
                    <option value="EUR">EUR</option>
                    <option value="TRY">TRY</option>
                    <option value="JPY">JPY</option>
                    <option value="USD">USD</option>
                  </select>
                </div>
              </div>
            </section>
          </div>

          <!-- RIGHT SIDEBAR: Predictions & Yield Curves -->
          <div class="col right-col">
            <!-- Polymarket Card -->
            <section class="card">
              <h2 class="card-title">🔮 {{ isEn() ? 'Polymarket Odds' : 'Polymarket Tahmin Oranları' }} <span class="static-badge">REF</span></h2>
              <div class="list">
                @for (pm of data.polymarket; track pm.title) {
                  <div class="pm-row">
                    <div class="pm-info">
                      <span class="pm-title">{{ pm.title }}</span>
                      <span class="pm-vol">Vol: {{ pm.volume }}</span>
                    </div>
                    <div class="pm-bar-container">
                      <div class="pm-bar" [style.width.%]="pm.probabilityYes"></div>
                      <span class="pm-percent">Yes: {{ pm.probabilityYes }}%</span>
                    </div>
                  </div>
                }
              </div>
            </section>

            <!-- Yield Curve Card -->
            <section class="card">
              <h2 class="card-title">📈 {{ isEn() ? 'Yield Curve (US Treasury)' : 'Verim Eğrisi (ABD Hazine)' }}</h2>
              <div class="chart-container">
                <!-- Yield Curve SVG -->
                <svg class="curve-chart" viewBox="0 0 300 120">
                  <!-- Grid lines -->
                  <line x1="40" y1="20" x2="280" y2="20" stroke="rgba(255,255,255,0.06)" />
                  <line x1="40" y1="50" x2="280" y2="50" stroke="rgba(255,255,255,0.06)" />
                  <line x1="40" y1="80" x2="280" y2="80" stroke="rgba(255,255,255,0.06)" />
                  <line x1="40" y1="110" x2="280" y2="110" stroke="rgba(255,255,255,0.15)" />

                  <!-- Yield curve paths -->
                  <!-- Normal curve (historical reference) -->
                  <path d="M 40 100 Q 140 50 280 30" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1.5" stroke-dasharray="3,3" />
                  <!-- Inverted curve (active) -->
                  <path d="M 40 38 L 80 44 L 140 52 L 200 65 L 280 72" fill="none" stroke="#22c55e" stroke-width="2.5" />

                  <!-- Data point circles -->
                  <circle cx="40" cy="38" r="4" fill="#22c55e" />
                  <circle cx="80" cy="44" r="4" fill="#22c55e" />
                  <circle cx="140" cy="52" r="4" fill="#22c55e" />
                  <circle cx="200" cy="65" r="4" fill="#22c55e" />
                  <circle cx="280" cy="72" r="4" fill="#22c55e" />

                  <!-- X-Axis Labels -->
                  <text x="40" y="118" font-size="8" fill="#8899aa" text-anchor="middle">1M</text>
                  <text x="80" y="118" font-size="8" fill="#8899aa" text-anchor="middle">2Y</text>
                  <text x="140" y="118" font-size="8" fill="#8899aa" text-anchor="middle">5Y</text>
                  <text x="200" y="118" font-size="8" fill="#8899aa" text-anchor="middle">10Y</text>
                  <text x="280" y="118" font-size="8" fill="#8899aa" text-anchor="middle">30Y</text>

                  <!-- Y-Axis Labels -->
                  <text x="35" y="24" font-size="8" fill="#8899aa" text-anchor="end">5.5%</text>
                  <text x="35" y="54" font-size="8" fill="#8899aa" text-anchor="end">4.5%</text>
                  <text x="35" y="84" font-size="8" fill="#8899aa" text-anchor="end">3.5%</text>
                </svg>
                <div class="legend">
                  <span class="legend-item"><span class="dot normal"></span> {{ isEn() ? 'Historical Normal' : 'Tarihsel Normal' }}</span>
                  <span class="legend-item"><span class="dot inverted"></span> {{ isEn() ? 'Active (Inverted)' : 'Aktif (Ters)' }}</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .finance-page {
      width: 100%;
      height: 100vh;
      background: radial-gradient(circle at top right, rgba(34, 197, 94, 0.08), transparent 45%), #05070f;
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
      filter: drop-shadow(0 0 8px #22c55e);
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
      border: 1px solid rgba(34, 197, 94, 0.15);
      border-top: 3px solid #22c55e;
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
    .fx-row, .cb-row, .pm-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding-bottom: 8px;
      border-bottom: 1px solid rgba(255,255,255,0.03);
    }
    .symbol-info, .cb-info, .pm-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .symbol-name, .cb-name, .pm-title {
      font-size: 13px;
      font-weight: 600;
      color: #fff;
    }
    .trend {
      font-size: 10px;
      font-weight: 600;
    }
    .trend.up { color: #22c55e; }
    .trend.down { color: #f43f5e; }
    .sparkline {
      width: 80px;
      height: 25px;
    }
    .price, .cb-rate {
      font-size: 14px;
      font-weight: 700;
      font-family: monospace;
      color: #f8fafc;
    }
    .cb-meeting, .pm-vol {
      font-size: 10px;
      color: #64748b;
    }
    /* Crypto Grid */
    .crypto-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
      gap: 10px;
    }
    .crypto-tile {
      background: rgba(255,255,255,0.02);
      border: 1px solid rgba(255,255,255,0.06);
      border-radius: 10px;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      transition: all 0.2s;
    }
    .crypto-tile:hover {
      border-color: var(--accent);
      background: rgba(255,255,255,0.04);
      transform: translateY(-2px);
    }
    .tile-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .coin-symbol {
      font-size: 12px;
      font-weight: 700;
      color: #fff;
    }
    .coin-change {
      font-size: 10px;
      font-weight: 600;
    }
    .coin-change.up { color: #22c55e; }
    .coin-change.down { color: #f43f5e; }
    .coin-price {
      font-size: 16px;
      font-weight: 700;
      font-family: monospace;
    }
    .tile-sparkline {
      height: 18px;
      width: 100%;
    }
    /* Calculator */
    .converter-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 8px 0;
    }
    .input-group {
      display: grid;
      grid-template-columns: 1fr 100px;
      gap: 10px;
      width: 100%;
    }
    .calc-input, .result-val {
      background: rgba(0,0,0,0.3);
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 8px;
      color: #fff;
      padding: 10px;
      font-size: 16px;
      font-weight: 700;
      font-family: monospace;
      outline: none;
    }
    .result-val {
      display: flex;
      align-items: center;
    }
    .calc-select {
      background: #0f172a;
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 8px;
      color: #fff;
      padding: 10px;
      font-size: 13px;
      font-weight: 600;
      outline: none;
      cursor: pointer;
    }
    .arrow {
      color: #22c55e;
      font-size: 18px;
      text-shadow: 0 0 6px rgba(34, 197, 94, 0.4);
    }
    /* Predictions */
    .pm-bar-container {
      width: 100%;
      height: 14px;
      background: rgba(255,255,255,0.06);
      border-radius: 6px;
      position: relative;
      overflow: hidden;
      margin-top: 4px;
    }
    .pm-bar {
      height: 100%;
      background: #22c55e;
      border-radius: 6px;
    }
    .pm-percent {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 9px;
      font-weight: 700;
      color: #fff;
      text-shadow: 0 1px 2px rgba(0,0,0,0.8);
    }
    /* Chart */
    .chart-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .curve-chart {
      width: 100%;
      height: auto;
    }
    .legend {
      display: flex;
      gap: 14px;
      font-size: 9.5px;
      color: #8899aa;
    }
    .legend-item {
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
    }
    .dot.normal { background: rgba(255,255,255,0.3); }
    .dot.inverted { background: #22c55e; }

    @media (max-width: 1024px) {
      .dashboard-grid {
        grid-template-columns: 1fr;
      }
    }
    .live-badge {
      font-size: 8px;
      font-weight: 800;
      letter-spacing: 1.2px;
      background: rgba(34, 197, 94, 0.2);
      border: 1px solid rgba(34, 197, 94, 0.5);
      color: #22c55e;
      padding: 2px 6px;
      border-radius: 4px;
      vertical-align: middle;
      margin-left: 6px;
      text-shadow: 0 0 8px rgba(34, 197, 94, 0.4);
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
export class FinancePageComponent implements OnInit, OnDestroy {
  protected readonly dataService = inject(EnterpriseDataService);
  private readonly localeService = inject(LocaleService);

  protected readonly isEn = computed(() => this.localeService.locale() === 'en');

  protected calcAmount = 1;
  protected calcFrom = 'BTC';
  protected calcTo = 'USD';
  protected calcResult = 0;

  private pollInterval: any = null;

  ngOnInit(): void {
    void this.refreshData();
    this.pollInterval = setInterval(() => {
      void this.dataService.fetchFinance().then(() => this.calculate());
    }, 30000);
  }

  ngOnDestroy(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }
  }

  async refreshData(): Promise<void> {
    await this.dataService.fetchFinance();
    this.calculate();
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

  protected calculate(): void {
    const data = this.dataService.financeData();
    if (!data) return;

    // Rates map relative to USD (1.0)
    const rates: Record<string, number> = { USD: 1.0 };

    // Parse rates from forex (which are USD/XXX)
    if (data.forex) {
      for (const fx of data.forex) {
        if (fx.symbol.startsWith('USD/')) {
          const target = fx.symbol.split('/')[1];
          rates[target] = fx.price;
        }
      }
    }

    // Parse rates from crypto (which are prices in USD, meaning USD/COIN rate is 1/USDprice)
    if (data.crypto) {
      for (const coin of data.crypto) {
        rates[coin.symbol] = 1.0 / coin.price;
      }
    }

    const fromRate = rates[this.calcFrom];
    const toRate = rates[this.calcTo];

    if (fromRate && toRate) {
      // Amount in USD = calcAmount / fromRate (e.g. 1 BTC / (1/68000) = 68000 USD)
      const usdAmount = this.calcAmount / fromRate;
      // Result = usdAmount * toRate (e.g. 68000 USD * 32.45 TRY/USD = 2206600 TRY)
      this.calcResult = usdAmount * toRate;
    }
  }
}

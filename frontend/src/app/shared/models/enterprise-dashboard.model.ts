export type DataQuality = 'LIVE' | 'DAILY' | 'STATIC' | 'SIMULATED' | 'STALE';

export interface SectionMeta {
  readonly source?: string | null;
  readonly asOf?: string | null;
  readonly quality: DataQuality;
}

export type DashboardMeta = Readonly<Record<string, SectionMeta | undefined>>;

export interface ForexItem {
  readonly symbol: string;
  readonly price: number;
  readonly change24h?: number | null;
  readonly history?: readonly number[];
  readonly source?: string;
}

export interface CryptoItem {
  readonly symbol: string;
  readonly name?: string;
  readonly price: number;
  readonly change24h?: number | null;
  readonly history?: readonly number[];
  readonly source?: string;
}

export interface EquityItem {
  readonly symbol: string;
  readonly name?: string;
  readonly close: number;
  readonly changePercent?: number | null;
  readonly currency?: string;
  readonly date?: string;
}

export interface CentralBankItem {
  readonly bank: string;
  readonly rate: number;
  readonly currency?: string;
  readonly nextMeeting?: string | null;
  readonly source?: string;
}

export interface MacroIndicatorItem {
  readonly name: string;
  readonly value: string;
  readonly trend?: 'up' | 'down' | 'flat' | string;
  readonly period?: string;
  readonly source?: string;
}

export interface YieldCurvePoint {
  readonly label: string;
  readonly value: number;
  readonly date: string;
}

export interface FinanceDashboardData {
  readonly forex?: readonly ForexItem[];
  readonly crypto?: readonly CryptoItem[];
  readonly equities?: readonly EquityItem[];
  readonly centralBanks?: readonly CentralBankItem[];
  readonly macroIndicators?: readonly MacroIndicatorItem[];
  readonly yieldCurve?: readonly YieldCurvePoint[];
  readonly _meta?: DashboardMeta;
}

export interface CommodityPriceItem {
  readonly name: string;
  readonly price: number;
  readonly unit: string;
  readonly change24h?: number | null;
  readonly history?: readonly number[];
  readonly source?: string;
}

export interface ShippingBottleneckItem {
  readonly lane: string;
  readonly delayDays: number;
  readonly risk: string;
  readonly vesselsWaiting: number;
  readonly source?: string;
}

export interface SupplyChainAlertItem {
  readonly title: string;
  readonly status: 'danger' | 'warning' | 'info' | string;
  readonly timestamp?: string | number | null;
  readonly publishedAt?: string | null;
  readonly source?: string;
}

export interface CarbonAllowanceItem {
  readonly market: string;
  readonly price: number;
  readonly currency: string;
  readonly change24h?: number | null;
  readonly source?: string;
}

export interface CommodityDashboardData {
  readonly prices?: readonly CommodityPriceItem[];
  readonly shippingBottlenecks?: readonly ShippingBottleneckItem[];
  readonly supplyChainAlerts?: readonly SupplyChainAlertItem[];
  readonly carbonAllowances?: readonly CarbonAllowanceItem[];
  readonly _meta?: DashboardMeta;
}

export interface CloudOutageItem {
  readonly service: string;
  readonly status: string;
  readonly updatedAt?: string | null;
}

export interface VulnerabilityItem {
  readonly id: string;
  readonly name: string;
  readonly score?: number | string | null;
  readonly severity: string;
  readonly status?: string | null;
  readonly publishedAt?: string | null;
  readonly timestamp?: string | number | null;
  readonly url?: string | null;
}

export interface AiModelBenchmarkItem {
  readonly name: string;
  readonly mmlu: number;
  readonly gsm8k: number;
  readonly humanEval: number;
  readonly latency: number;
  readonly source?: string;
}

export interface TechDashboardData {
  readonly outages?: readonly CloudOutageItem[];
  readonly vulnerabilities?: readonly VulnerabilityItem[];
  readonly aiModels?: readonly AiModelBenchmarkItem[];
  readonly _meta?: DashboardMeta;
}

export type EnterpriseSection = 'finance' | 'commodity' | 'tech';

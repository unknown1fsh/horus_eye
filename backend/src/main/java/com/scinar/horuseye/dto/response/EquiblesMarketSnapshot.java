package com.scinar.horuseye.dto.response;

import java.time.Instant;
import java.util.List;

/** Equibles verilerinin finans panosu için derlenmiş, önbelleklenen görüntüsü. */
public record EquiblesMarketSnapshot(
        List<EquityPrice> equities,
        List<MacroIndicator> macroIndicators,
        List<YieldPoint> yieldCurve,
        Double fedFundsRate,
        DatasetStatus equitiesStatus,
        DatasetStatus macroStatus,
        DatasetStatus yieldCurveStatus
) {

    public static EquiblesMarketSnapshot empty() {
        var unavailable = new DatasetStatus(null, true);
        return new EquiblesMarketSnapshot(List.of(), List.of(), List.of(), null,
                unavailable, unavailable, unavailable);
    }

    public record DatasetStatus(Instant lastUpdated, boolean stale) {}

    public record EquityPrice(
            String symbol,
            String currency,
            String date,
            double close,
            double changePercent,
            String source
    ) {}

    public record MacroIndicator(
            String name,
            String value,
            String trend,
            String period,
            String source
    ) {}

    public record YieldPoint(
            String label,
            double value,
            String date
    ) {}
}

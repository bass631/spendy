package dev.bass631.spendy.util;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;

public final class PeriodResolver {

    private PeriodResolver() {
    }

    public static Range resolve(String period, LocalDate from, LocalDate to) {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime end = "custom".equals(period) && to != null ? to.atTime(LocalTime.MAX) : now;
        return new Range(resolveFrom(period, from, now.toLocalDate()), end);
    }

    private static LocalDateTime resolveFrom(String period, LocalDate from, LocalDate today) {
        if ("custom".equals(period) && from != null) {
            return from.atStartOfDay();
        }
        return switch (period) {
            case "day" -> today.atStartOfDay();
            case "week" -> today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).atStartOfDay();
            case "month" -> today.withDayOfMonth(1).atStartOfDay();
            case "year" -> today.withDayOfYear(1).atStartOfDay();
            default -> LocalDateTime.of(1970, 1, 1, 0, 0);
        };
    }

    public record Range(LocalDateTime from, LocalDateTime to) {
    }
}

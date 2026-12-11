package dev.bass631.spendy.service;

import dev.bass631.spendy.dto.response.StatisticsResponse;
import dev.bass631.spendy.model.Expense;
import dev.bass631.spendy.repository.ExpenseRepository;
import dev.bass631.spendy.util.PeriodResolver;
import dev.bass631.spendy.util.PeriodResolver.Range;
import dev.bass631.spendy.util.XlsxExportUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class StatisticsServiceImpl implements StatisticsService {

    private final ExpenseRepository expenseRepository;
    private final XlsxExportUtil xlsxExportUtil;

    @Override
    public StatisticsResponse getStatistics(String period, LocalDate from, LocalDate to) {
        return getStatistics(PeriodResolver.resolve(period, from, to));
    }

    private StatisticsResponse getStatistics(Range range) {
        BigDecimal total = expenseRepository.getTotalByPeriod(range.from(), range.to());
        List<ExpenseRepository.CategoryStatProjection> stats =
                expenseRepository.getCategoryStatsByPeriod(range.from(), range.to());
        List<StatisticsResponse.CategoryStat> categoryStats = stats.stream()
                .map(s -> new StatisticsResponse.CategoryStat(s.getId(), s.getCategory(), s.getTotal(), s.getCount()))
                .toList();
        return new StatisticsResponse(total, categoryStats);
    }

    @Override
    public byte[] exportStatistics(Range range) {
        StatisticsResponse stats = getStatistics(range);
        return xlsxExportUtil.exportStatistics(stats);
    }

    @Override
    public byte[] exportDetailedStatistics(Range range) {
        List<Expense> expenses = expenseRepository.findByCreatedAtBetweenOrderByCreatedAtDesc(range.from(), range.to());
        return xlsxExportUtil.exportExpenses(expenses);
    }
}

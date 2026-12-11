package dev.bass631.spendy.controller;

import dev.bass631.spendy.dto.request.StatisticsQuery;
import dev.bass631.spendy.dto.response.StatisticsResponse;
import dev.bass631.spendy.service.StatisticsService;
import dev.bass631.spendy.util.PeriodResolver;
import dev.bass631.spendy.util.PeriodResolver.Range;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/statistics")
@RequiredArgsConstructor
public class StatisticsController {

    private final StatisticsService statisticsService;

    @GetMapping
    public ResponseEntity<StatisticsResponse> getStatistics(StatisticsQuery query) {
        LocalDate from = query.from();
        LocalDate to = query.to();
        StatisticsResponse response = statisticsService.getStatistics(query.period(), from, to);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportStatistics(StatisticsQuery query) {
        Range range = PeriodResolver.resolve(query.period(), query.from(), query.to());
        return xlsxResponse(statisticsService.exportStatistics(range), "statistics", range);
    }

    @GetMapping("/export/detailed")
    public ResponseEntity<byte[]> exportDetailedStatistics(StatisticsQuery query) {
        Range range = PeriodResolver.resolve(query.period(), query.from(), query.to());
        return xlsxResponse(statisticsService.exportDetailedStatistics(range), "statistics-detailed", range);
    }

    private ResponseEntity<byte[]> xlsxResponse(byte[] data, String reportName, Range range) {
        LocalDate from = range.from().toLocalDate();
        LocalDate to = range.to().toLocalDate();
        String dateSuffix = from.equals(to) ? from.toString() : from + "_" + to;
        String filename = reportName + "_" + dateSuffix + ".xlsx";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(filename).build().toString())
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(data);
    }
}

package dev.bass631.spendy.util;

import dev.bass631.spendy.dto.response.StatisticsResponse;
import dev.bass631.spendy.model.Expense;
import dev.bass631.spendy.model.ExpenseLabel;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.DataFormat;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Component
public class XlsxExportUtil {

    public byte[] exportStatistics(StatisticsResponse statistics) {
        try (Workbook workbook = new XSSFWorkbook()) {
            Sheet sheet = workbook.createSheet("Statistics");
            Row headerRow = sheet.createRow(0);
            headerRow.createCell(0).setCellValue("Category");
            headerRow.createCell(1).setCellValue("Total");
            headerRow.createCell(2).setCellValue("Count");

            int rowNum = 1;
            for (var stat : statistics.categoryStats()) {
                Row row = sheet.createRow(rowNum++);
                row.createCell(0).setCellValue(stat.categoryName());
                row.createCell(1).setCellValue(stat.total().doubleValue());
                row.createCell(2).setCellValue(stat.count());
            }

            Row totalRow = sheet.createRow(rowNum);
            totalRow.createCell(0).setCellValue("Total");
            totalRow.createCell(1).setCellValue(statistics.totalAmount().doubleValue());

            return writeWorkbook(workbook);
        } catch (IOException e) {
            throw new RuntimeException("Failed to export statistics to xlsx", e);
        }
    }

    public byte[] exportExpenses(List<Expense> expenses) {
        try (Workbook workbook = new XSSFWorkbook()) {
            Sheet sheet = workbook.createSheet("Расходы");
            Row headerRow = sheet.createRow(0);
            String[] headers = {"Категория", "Сумма", "Дата", "Время", "Лейбл", "Комментарий", "Пользователь"};
            int[] columnWidths = {24, 14, 14, 12, 28, 45, 24};
            for (int i = 0; i < headers.length; i++) {
                headerRow.createCell(i).setCellValue(headers[i]);
                sheet.setColumnWidth(i, columnWidths[i] * 256);
            }

            DataFormat dataFormat = workbook.createDataFormat();
            CellStyle dateStyle = workbook.createCellStyle();
            dateStyle.setDataFormat(dataFormat.getFormat("dd.mm.yyyy"));
            CellStyle timeStyle = workbook.createCellStyle();
            timeStyle.setDataFormat(dataFormat.getFormat("hh:mm:ss"));

            int rowNum = 1;
            for (Expense expense : expenses) {
                Row row = sheet.createRow(rowNum++);
                LocalDateTime createdAt = expense.getCreatedAt();
                row.createCell(0).setCellValue(expense.getCategory().getName());
                row.createCell(1).setCellValue(expense.getAmount().doubleValue());

                Cell date = row.createCell(2);
                date.setCellValue(createdAt.toLocalDate());
                date.setCellStyle(dateStyle);
                Cell time = row.createCell(3);
                time.setCellValue(DateUtil.getExcelDate(createdAt) % 1);
                time.setCellStyle(timeStyle);

                Cell labels = row.createCell(4);
                if (!expense.getLabels().isEmpty()) {
                    labels.setCellValue(expense.getLabels().stream().map(ExpenseLabel::getName).collect(Collectors.joining(", ")));
                }
                row.createCell(5).setCellValue(expense.getDescription());
                row.createCell(6).setCellValue(expense.getCreatedBy());
            }

            return writeWorkbook(workbook);
        } catch (IOException e) {
            throw new RuntimeException("Failed to export expenses to xlsx", e);
        }
    }

    private byte[] writeWorkbook(Workbook workbook) throws IOException {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        workbook.write(output);
        return output.toByteArray();
    }
}

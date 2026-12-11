package dev.bass631.spendy.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public record AddExpenseRequest(
        @NotNull UUID categoryId,
        @NotNull @DecimalMin(value = "0.01") BigDecimal amount,
        @Size(max = 1000) String description,
        List<@NotNull UUID> labelIds,
        List<@NotBlank @Size(max = 60) String> newLabelNames
) implements ExpenseLabelSelection {
}

package dev.bass631.spendy.dto.request;

import jakarta.validation.constraints.AssertTrue;

import java.util.List;
import java.util.UUID;

public interface ExpenseLabelSelection {

    List<UUID> labelIds();

    List<String> newLabelNames();

    // At 60 characters per name, 500 comma-separated labels fit within a single Excel cell.
    @AssertTrue(message = "К одному расходу можно добавить до 500 лейблов")
    default boolean isLabelCountValid() {
        int existing = labelIds() == null ? 0 : labelIds().size();
        int added = newLabelNames() == null ? 0 : newLabelNames().size();
        return existing + added <= 500;
    }
}

package dev.bass631.spendy.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Entity
@Table(name = "expense_labels",
        uniqueConstraints = @UniqueConstraint(columnNames = {"category_id", "normalized_name"}))
@Getter
@NoArgsConstructor
public class ExpenseLabel {

    @Id
    private UUID id;

    @Column(nullable = false, length = 60)
    private String name;

    @Column(name = "normalized_name", nullable = false)
    private String normalizedName;

    @Column(name = "category_id")
    private UUID categoryId;
}

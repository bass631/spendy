package dev.bass631.spendy.repository;

import dev.bass631.spendy.model.ExpenseLabel;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface ExpenseLabelRepository extends JpaRepository<ExpenseLabel, UUID> {

    @Query("""
            SELECT l FROM ExpenseLabel l
            WHERE l.normalizedName LIKE :pattern ESCAPE '!'
            ORDER BY CASE WHEN l.normalizedName = :exactName THEN 0 ELSE 1 END, l.normalizedName
            """)
    List<ExpenseLabel> search(@Param("pattern") String pattern, @Param("exactName") String exactName, Pageable pageable);

    List<ExpenseLabel> findByNormalizedNameIn(Collection<String> names);

    @Modifying
    @Query(value = """
            INSERT INTO {h-schema}expense_labels (name, normalized_name)
            VALUES (:name, :normalizedName)
            ON CONFLICT (normalized_name) DO NOTHING
            """, nativeQuery = true)
    void insertIfAbsent(@Param("name") String name, @Param("normalizedName") String normalizedName);
}

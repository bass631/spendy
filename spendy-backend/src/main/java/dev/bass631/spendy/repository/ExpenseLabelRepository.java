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
            SELECT l FROM Expense e JOIN e.labels l
            WHERE e.category.id = :categoryId AND l.categoryId = :categoryId
            GROUP BY l
            ORDER BY COUNT(e) DESC, l.normalizedName
            """)
    List<ExpenseLabel> findPopular(@Param("categoryId") UUID categoryId, Pageable pageable);

    @Query("""
            SELECT l FROM ExpenseLabel l
            WHERE l.categoryId = :categoryId AND l.normalizedName LIKE :pattern ESCAPE '!'
            ORDER BY CASE WHEN l.normalizedName = :exactName THEN 0 ELSE 1 END, l.normalizedName
            """)
    List<ExpenseLabel> search(@Param("categoryId") UUID categoryId, @Param("pattern") String pattern,
                              @Param("exactName") String exactName, Pageable pageable);

    List<ExpenseLabel> findByCategoryIdAndIdIn(UUID categoryId, Collection<UUID> ids);

    List<ExpenseLabel> findByCategoryIdAndNormalizedNameIn(UUID categoryId, Collection<String> names);

    @Modifying
    @Query(value = """
            INSERT INTO {h-schema}expense_labels (category_id, name, normalized_name)
            VALUES (:categoryId, :name, :normalizedName)
            ON CONFLICT (category_id, normalized_name) DO NOTHING
            """, nativeQuery = true)
    void insertIfAbsent(@Param("categoryId") UUID categoryId, @Param("name") String name,
                        @Param("normalizedName") String normalizedName);
}

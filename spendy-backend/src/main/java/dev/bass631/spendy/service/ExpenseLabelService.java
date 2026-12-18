package dev.bass631.spendy.service;

import dev.bass631.spendy.dto.request.ExpenseLabelSelection;
import dev.bass631.spendy.dto.response.ExpenseLabelResponse;
import dev.bass631.spendy.exception.ResourceNotFoundException;
import dev.bass631.spendy.model.ExpenseLabel;
import dev.bass631.spendy.repository.ExpenseLabelRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
@RequiredArgsConstructor
public class ExpenseLabelService {

    private final ExpenseLabelRepository repository;

    @Transactional(readOnly = true)
    public List<ExpenseLabelResponse> popular(UUID categoryId) {
        return repository.findPopular(categoryId, PageRequest.ofSize(5)).stream()
                .map(label -> new ExpenseLabelResponse(label.getId(), label.getName()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ExpenseLabelResponse> search(UUID categoryId, String query) {
        String normalized = normalize(query.strip());
        String escaped = normalized.replace("!", "!!").replace("%", "!%").replace("_", "!_");
        return repository.search(categoryId, "%" + escaped + "%", normalized, PageRequest.ofSize(30)).stream()
                .map(label -> new ExpenseLabelResponse(label.getId(), label.getName()))
                .toList();
    }

    public Set<ExpenseLabel> resolve(UUID categoryId, ExpenseLabelSelection selection) {
        List<UUID> labelIds = selection.labelIds();
        List<String> newLabelNames = selection.newLabelNames();
        Set<ExpenseLabel> labels = new HashSet<>();
        if (labelIds != null && !labelIds.isEmpty()) {
            Set<UUID> ids = new HashSet<>(labelIds);
            labels.addAll(repository.findByCategoryIdAndIdIn(categoryId, ids));
            if (labels.size() != ids.size()) {
                throw new ResourceNotFoundException("Один или несколько лейблов не найдены в этой категории");
            }
        }

        if (newLabelNames != null && !newLabelNames.isEmpty()) {
            var names = new TreeMap<String, String>();
            for (String value : newLabelNames) {
                String name = value.strip();
                names.putIfAbsent(normalize(name), name);
            }
            // A consistent insertion order avoids locking the same new names in reverse order.
            names.forEach((normalized, name) -> repository.insertIfAbsent(categoryId, name, normalized));
            labels.addAll(repository.findByCategoryIdAndNormalizedNameIn(categoryId, names.keySet()));
        }

        return labels.stream()
                .sorted(Comparator.comparing(ExpenseLabel::getNormalizedName))
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private String normalize(String name) {
        return name.toLowerCase(Locale.ROOT);
    }
}

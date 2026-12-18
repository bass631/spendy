package dev.bass631.spendy.controller;

import dev.bass631.spendy.dto.response.ExpenseLabelResponse;
import dev.bass631.spendy.service.ExpenseLabelService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/expense-labels")
@RequiredArgsConstructor
public class ExpenseLabelController {

    private final ExpenseLabelService expenseLabelService;

    @GetMapping("/popular")
    public List<ExpenseLabelResponse> popular(@RequestParam UUID categoryId) {
        return expenseLabelService.popular(categoryId);
    }

    @GetMapping
    public List<ExpenseLabelResponse> search(@RequestParam(required = false) UUID categoryId,
                                             @RequestParam(defaultValue = "") String q) {
        return categoryId == null ? List.of() : expenseLabelService.search(categoryId, q);
    }
}

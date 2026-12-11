package dev.bass631.spendy.controller;

import dev.bass631.spendy.dto.response.ExpenseLabelResponse;
import dev.bass631.spendy.service.ExpenseLabelService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/expense-labels")
@RequiredArgsConstructor
public class ExpenseLabelController {

    private final ExpenseLabelService expenseLabelService;

    @GetMapping
    public List<ExpenseLabelResponse> search(@RequestParam(defaultValue = "") String q) {
        return expenseLabelService.search(q);
    }
}

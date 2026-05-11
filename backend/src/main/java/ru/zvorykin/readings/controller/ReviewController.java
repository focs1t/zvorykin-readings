package ru.zvorykin.readings.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import ru.zvorykin.readings.dto.request.ReviewDecisionRequest;
import ru.zvorykin.readings.dto.response.WorkResponse;
import ru.zvorykin.readings.service.ReviewService;

import java.util.List;

@RestController
@RequestMapping("/api/review")
@RequiredArgsConstructor
@Tag(name = "Рецензирование", description = "Проверка работ рецензентом")
@SecurityRequirement(name = "bearerAuth")
@PreAuthorize("hasAnyRole('REVIEWER', 'ADMIN')")
public class ReviewController {

    private final ReviewService reviewService;

    @GetMapping("/works")
    @Operation(summary = "Получить все работы по своему направлению")
    public List<WorkResponse> getWorksForReview() {
        return reviewService.getWorksForReview();
    }

    @PatchMapping("/works/{workId}/take")
    @Operation(summary = "Взять работу в проверку (статус → НА ПРОВЕРКЕ)")
    public WorkResponse takeIntoReview(@PathVariable Long workId) {
        return reviewService.takeIntoReview(workId);
    }

    @PatchMapping("/works/{workId}/decision")
    @Operation(summary = "Вынести решение: одобрить / требует правок / отклонить")
    public WorkResponse makeDecision(@PathVariable Long workId,
                                     @Valid @RequestBody ReviewDecisionRequest request) {
        return reviewService.makeDecision(workId, request);
    }
}

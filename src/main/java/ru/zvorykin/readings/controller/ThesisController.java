package ru.zvorykin.readings.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import ru.zvorykin.readings.dto.request.ThesisRequest;
import ru.zvorykin.readings.dto.response.ThesisResponse;
import ru.zvorykin.readings.service.ThesisService;

import java.util.List;

@RestController
@RequestMapping("/api/theses")
@RequiredArgsConstructor
@Tag(name = "Тезисы", description = "Управление тезисами из работ")
@SecurityRequirement(name = "bearerAuth")
@PreAuthorize("hasAnyRole('REVIEWER', 'ADMIN')")
public class ThesisController {

    private final ThesisService thesisService;

    @GetMapping("/work/{workId}")
    @Operation(summary = "Получить все тезисы по работе")
    public List<ThesisResponse> getThesesByWork(@PathVariable Long workId) {
        return thesisService.getThesesByWork(workId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Создать тезис из работы")
    public ThesisResponse createThesis(@Valid @RequestBody ThesisRequest request) {
        return thesisService.createThesis(request);
    }

    @PutMapping("/{thesisId}")
    @Operation(summary = "Обновить тезис")
    public ThesisResponse updateThesis(@PathVariable Long thesisId,
                                       @Valid @RequestBody ThesisRequest request) {
        return thesisService.updateThesis(thesisId, request);
    }

    @DeleteMapping("/{thesisId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Удалить тезис")
    public void deleteThesis(@PathVariable Long thesisId) {
        thesisService.deleteThesis(thesisId);
    }
}

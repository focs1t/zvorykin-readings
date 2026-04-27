package ru.zvorykin.readings.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import ru.zvorykin.readings.domain.enums.ConferenceStatus;
import ru.zvorykin.readings.dto.request.ConferenceRequest;
import ru.zvorykin.readings.dto.response.ConferenceResponse;
import ru.zvorykin.readings.dto.response.WorkResponse;
import ru.zvorykin.readings.service.ConferenceService;

import java.util.List;

@RestController
@RequestMapping("/api/conferences")
@RequiredArgsConstructor
@Tag(name = "Чтения", description = "Управление конференционными чтениями")
public class ConferenceController {

    private final ConferenceService conferenceService;

    // ─── Публичные эндпоинты ─────────────────────────────────────────────────

    @GetMapping
    @Operation(summary = "Все чтения (с фильтрацией по статусу)")
    public List<ConferenceResponse> getAll(
            @RequestParam(required = false) ConferenceStatus status) {
        if (status != null) {
            return conferenceService.findByStatus(status);
        }
        return conferenceService.findAll();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Чтения по ID")
    public ConferenceResponse getById(@PathVariable Long id) {
        return conferenceService.findById(id);
    }

    @GetMapping("/direction/{directionId}")
    @Operation(summary = "Чтения по направлению")
    public List<ConferenceResponse> getByDirection(@PathVariable Long directionId) {
        return conferenceService.findByDirection(directionId);
    }

    @GetMapping("/{id}/works")
    @Operation(summary = "Итоговый список работ чтений (доступен после закрытия приёма)")
    public List<WorkResponse> getApprovedWorks(@PathVariable Long id) {
        return conferenceService.findById(id).getApprovedWorks();
    }

    // ─── Управление (ADMIN) ──────────────────────────────────────────────────

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Создать чтения")
    public ConferenceResponse create(@Valid @RequestBody ConferenceRequest request) {
        return conferenceService.create(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Обновить чтения (только в статусе DRAFT)")
    public ConferenceResponse update(@PathVariable Long id,
                                     @Valid @RequestBody ConferenceRequest request) {
        return conferenceService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Удалить чтения")
    public void delete(@PathVariable Long id) {
        conferenceService.delete(id);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Принудительно сменить статус чтений (для ручного управления)")
    public ConferenceResponse forceStatus(@PathVariable Long id,
                                          @RequestParam ConferenceStatus status) {
        return conferenceService.forceSetStatus(id, status);
    }

    // ─── Файлы чтений (ADMIN / REVIEWER) ────────────────────────────────────

    @PostMapping("/{id}/files")
    @PreAuthorize("hasAnyRole('ADMIN', 'REVIEWER')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Прикрепить файл к чтениям")
    public ConferenceResponse uploadFile(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @RequestParam(required = false) String description) {
        return conferenceService.uploadFile(id, file, description);
    }

    @DeleteMapping("/{id}/files/{fileId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMIN', 'REVIEWER')")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Удалить файл из чтений")
    public void deleteFile(@PathVariable Long id, @PathVariable Long fileId) {
        conferenceService.deleteFile(id, fileId);
    }
}

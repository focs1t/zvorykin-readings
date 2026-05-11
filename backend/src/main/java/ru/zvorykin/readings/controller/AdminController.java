package ru.zvorykin.readings.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import ru.zvorykin.readings.dto.request.CreateReviewerRequest;
import ru.zvorykin.readings.dto.request.CommitteeSaveRequest;
import ru.zvorykin.readings.dto.request.DirectionRequest;
import ru.zvorykin.readings.dto.request.ReadingsScheduleRequest;
import ru.zvorykin.readings.dto.response.CommitteeEntryResponse;
import ru.zvorykin.readings.dto.response.DirectionResponse;
import ru.zvorykin.readings.dto.response.PageResponse;
import ru.zvorykin.readings.dto.response.ReadingsScheduleResponse;
import ru.zvorykin.readings.dto.response.UserResponse;
import ru.zvorykin.readings.dto.response.WorkResponse;
import ru.zvorykin.readings.domain.enums.CommitteeType;
import ru.zvorykin.readings.service.AdminService;
import ru.zvorykin.readings.service.CommitteeService;
import ru.zvorykin.readings.service.DirectionService;
import ru.zvorykin.readings.service.ReadingsScheduleService;
import ru.zvorykin.readings.service.WorkService;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Tag(name = "Администратор", description = "Управление системой")
@SecurityRequirement(name = "bearerAuth")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final WorkService workService;
    private final DirectionService directionService;
    private final ReadingsScheduleService readingsScheduleService;
    private final CommitteeService committeeService;

    // ─── Пользователи ────────────────────────────────────────────────────────

    @GetMapping("/users")
    @Operation(summary = "Получить список всех пользователей")
    public List<UserResponse> getAllUsers() {
        return adminService.getAllUsers();
    }

    @GetMapping("/users/reviewers")
    @Operation(summary = "Получить список всех рецензентов")
    public List<UserResponse> getAllReviewers() {
        return adminService.getAllReviewers();
    }

    @PostMapping("/users/reviewers")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Создать нового рецензента")
    public UserResponse createReviewer(@Valid @RequestBody CreateReviewerRequest request) {
        return adminService.createReviewer(request);
    }

    @DeleteMapping("/users/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Удалить пользователя")
    public void deleteUser(@PathVariable Long userId) {
        adminService.deleteUser(userId);
    }

    @PatchMapping("/users/reviewers/{reviewerId}/archive")
    @Operation(summary = "Архивировать (мягко удалить) рецензента: отключить и снять с секций")
    public UserResponse archiveReviewer(@PathVariable Long reviewerId) {
        return adminService.archiveReviewer(reviewerId);
    }

    @PatchMapping("/users/{userId}/archive")
    @Operation(summary = "Архивировать (мягко удалить) пользователя: отключить, не удаляя запись")
    public UserResponse archiveUser(@PathVariable Long userId) {
        return adminService.archiveUser(userId);
    }

    @PatchMapping("/users/{userId}/toggle-enabled")
    @Operation(summary = "Включить / отключить пользователя")
    public UserResponse toggleUser(@PathVariable Long userId) {
        return adminService.toggleUserEnabled(userId);
    }

    // ─── Работы ──────────────────────────────────────────────────────────────

    @GetMapping("/works")
    @Operation(summary = "Получить все работы в системе (с пагинацией)")
    public PageResponse<WorkResponse> getAllWorks(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return workService.getAllWorksForAdmin(
                PageRequest.of(page, size, Sort.by("createdAt").descending())
        );
    }

    @GetMapping("/works/{workId}")
    @Operation(summary = "Получить работу по ID")
    public WorkResponse getWork(@PathVariable Long workId) {
        return workService.getWorkById(workId);
    }

    @DeleteMapping("/works/{workId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Удалить работу из системы")
    public void deleteWork(@PathVariable Long workId) {
        workService.deleteWork(workId);
    }

    // ─── Направления ─────────────────────────────────────────────────────────

    @GetMapping("/directions")
    @Operation(summary = "Получить все направления")
    public List<DirectionResponse> getAllDirections() {
        return directionService.findAll();
    }

    @PostMapping("/directions")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Создать новое направление")
    public DirectionResponse createDirection(@Valid @RequestBody DirectionRequest request) {
        return directionService.create(request);
    }

    @PutMapping("/directions/{directionId}")
    @Operation(summary = "Обновить направление")
    public DirectionResponse updateDirection(@PathVariable Long directionId,
                                             @Valid @RequestBody DirectionRequest request) {
        return directionService.update(directionId, request);
    }

    @PatchMapping("/directions/{directionId}/reviewer/{reviewerId}")
    @Operation(summary = "Назначить рецензента на направление")
    public DirectionResponse assignReviewer(@PathVariable Long directionId,
                                             @PathVariable Long reviewerId) {
        return directionService.assignReviewer(directionId, reviewerId);
    }

    @DeleteMapping("/directions/{directionId}/reviewers/{reviewerId}")
    @Operation(summary = "Убрать рецензента из направления")
    public DirectionResponse removeReviewer(@PathVariable Long directionId,
                                            @PathVariable Long reviewerId) {
        return directionService.removeReviewer(directionId, reviewerId);
    }

    @DeleteMapping("/directions/{directionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Удалить направление")
    public void deleteDirection(@PathVariable Long directionId) {
        directionService.delete(directionId);
    }

    // ─── Расписание чтений ───────────────────────────────────────────────────

    @GetMapping("/readings/schedule")
    @Operation(summary = "Получить календарь приёма работ и чтений")
    public ReadingsScheduleResponse getReadingsSchedule() {
        return readingsScheduleService.getSchedule();
    }

    @PutMapping("/readings/schedule")
    @Operation(summary = "Обновить календарь приёма работ и чтений")
    public ReadingsScheduleResponse updateReadingsSchedule(@Valid @RequestBody ReadingsScheduleRequest request) {
        return readingsScheduleService.updateSchedule(request);
    }

    // ─── Комитеты ────────────────────────────────────────────────────────────

    @GetMapping("/committees/years")
    @Operation(summary = "Доступные годы состава комитетов")
    public List<Integer> committeeYears() {
        return committeeService.getYears();
    }

    @GetMapping("/committees")
    @Operation(summary = "Получить состав комитета по году (для админа)")
    public List<CommitteeEntryResponse> getCommittee(@RequestParam CommitteeType type, @RequestParam Integer year) {
        return committeeService.getCommittee(type, year);
    }

    @PutMapping("/committees")
    @Operation(summary = "Сохранить состав комитета по году (полная замена списка)")
    public List<CommitteeEntryResponse> saveCommittee(@Valid @RequestBody CommitteeSaveRequest request) {
        return committeeService.saveCommittee(request);
    }
}

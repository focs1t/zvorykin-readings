package ru.zvorykin.readings.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import ru.zvorykin.readings.dto.request.WorkCreateRequest;
import ru.zvorykin.readings.dto.response.WorkResponse;
import ru.zvorykin.readings.exception.BusinessException;
import ru.zvorykin.readings.service.FileStorageService;
import ru.zvorykin.readings.service.WorkService;

import java.net.MalformedURLException;
import java.nio.file.Path;
import java.util.List;

@RestController
@RequestMapping("/api/works")
@RequiredArgsConstructor
@Tag(name = "Работы", description = "Управление работами авторов")
@SecurityRequirement(name = "bearerAuth")
public class WorkController {

    private final WorkService workService;
    private final FileStorageService fileStorageService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('AUTHOR')")
    @Operation(summary = "Создать новую работу (черновик)")
    public WorkResponse createWork(@Valid @RequestBody WorkCreateRequest request) {
        return workService.createWork(request);
    }

    @PostMapping("/{workId}/file")
    @PreAuthorize("hasRole('AUTHOR')")
    @Operation(summary = "Загрузить файл работы")
    public WorkResponse uploadFile(@PathVariable Long workId,
                                   @RequestParam("file") MultipartFile file) {
        return workService.uploadFile(workId, file);
    }

    @PostMapping("/{workId}/submit")
    @PreAuthorize("hasRole('AUTHOR')")
    @Operation(summary = "Отправить работу на проверку рецензенту")
    public WorkResponse submitWork(@PathVariable Long workId) {
        return workService.submitWork(workId);
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('AUTHOR')")
    @Operation(summary = "Получить список своих работ (для автора)")
    public List<WorkResponse> getMyWorks() {
        return workService.getMyWorks();
    }

    @GetMapping("/approved")
    @Operation(summary = "Получить все одобренные работы (публичный список)")
    public List<WorkResponse> getApprovedWorks() {
        return workService.getApprovedWorks();
    }

    @GetMapping("/{workId}")
    @Operation(summary = "Получить работу по ID")
    public WorkResponse getWork(@PathVariable Long workId) {
        return workService.getWorkById(workId);
    }

    @GetMapping("/{workId}/download")
    @Operation(summary = "Скачать файл работы")
    public ResponseEntity<Resource> downloadFile(@PathVariable Long workId) {
        WorkResponse work = workService.getWorkById(workId);
        if (work.getOriginalFilename() == null) {
            throw new BusinessException("Файл не загружен");
        }

        Path filePath = fileStorageService.load(
                workService.getWorkOrThrow(workId).getFilePath()
        );

        try {
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new BusinessException("Файл недоступен");
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"" + work.getOriginalFilename() + "\"")
                    .body(resource);
        } catch (MalformedURLException e) {
            throw new BusinessException("Ошибка при формировании ссылки на файл");
        }
    }
}

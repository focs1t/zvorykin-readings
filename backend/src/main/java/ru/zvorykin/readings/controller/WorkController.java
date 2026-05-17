package ru.zvorykin.readings.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import ru.zvorykin.readings.dto.request.WorkCreateRequest;
import ru.zvorykin.readings.dto.response.PublicWorkResponse;
import ru.zvorykin.readings.dto.response.UserResponse;
import ru.zvorykin.readings.dto.response.WorkResponse;
import ru.zvorykin.readings.exception.BusinessException;
import ru.zvorykin.readings.service.FileStorageService;
import ru.zvorykin.readings.service.WorkService;

import java.net.MalformedURLException;
import java.nio.file.Path;
import java.util.List;

@Slf4j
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

    @PostMapping(value = "/submit-new", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('AUTHOR')")
    @Operation(summary = "Создать и сразу отправить новую работу на проверку")
    public WorkResponse submitNewWork(
            @RequestParam Long directionId,
            @RequestParam String title,
            @RequestParam(required = false) String authorsLine,
            @RequestParam(required = false) String university,
            @RequestParam(required = false) String city,
            @RequestParam("file") MultipartFile file
    ) {
        WorkCreateRequest req = new WorkCreateRequest();
        req.setDirectionId(directionId);
        req.setTitle(title);
        req.setAuthorsLine(authorsLine);
        req.setUniversity(university);
        req.setCity(city);
        return workService.createAndSubmitWork(req, file);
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

    @GetMapping("/approved/bundle")
    @Operation(summary = "Скачать сборник PDF из всех одобренных работ за год")
    public ResponseEntity<Resource> downloadApprovedBundle(@RequestParam("year") int year,
                                                          @RequestParam("directionId") Long directionId,
                                                          @RequestParam(value = "inline", required = false, defaultValue = "false") boolean inline) {
        byte[] pdf = workService.buildApprovedWorksBundlePdf(year, directionId);
        String filename = "approved_works_" + year + "_direction_" + directionId + ".pdf";
        Resource resource = new ByteArrayResource(pdf);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, (inline ? "inline" : "attachment") + "; filename=\"" + filename + "\"")
                .body(resource);
    }

    @GetMapping("/coauthors/search")
    @PreAuthorize("hasRole('AUTHOR')")
    @Operation(summary = "Поиск соавторов (авторов) по ФИО или email")
    public List<UserResponse> searchCoauthors(@RequestParam("q") String query) {
        return workService.searchCoauthors(query);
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
                log.warn("Файл работы id={} не найден или не читается: {} (проверьте FILE_UPLOAD_DIR и копирование каталога uploads после переноса)",
                        workId, filePath.toAbsolutePath());
                throw new BusinessException(
                        "Файл недоступен на сервере. Скопируйте каталог загрузок с прежней машины или задайте FILE_UPLOAD_DIR на папку, где лежат файлы.");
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

    @GetMapping("/public/{workId}")
    @Operation(summary = "Публичная карточка одобренной работы")
    public PublicWorkResponse getPublicWork(@PathVariable Long workId) {
        return workService.getApprovedWorkPublic(workId);
    }

    @GetMapping("/public/{workId}/download")
    @Operation(summary = "Публично скачать файл одобренной работы")
    public ResponseEntity<Resource> downloadPublicFile(@PathVariable Long workId) {
        var work = workService.getApprovedWorkEntityOrThrow(workId);
        if (work.getOriginalFilename() == null || work.getFilePath() == null) {
            throw new BusinessException("Файл не загружен");
        }
        Path filePath = fileStorageService.load(work.getFilePath());
        try {
            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                log.warn("Публичная загрузка: файл работы id={} не найден или не читается: {}",
                        workId, filePath.toAbsolutePath());
                throw new BusinessException(
                        "Файл недоступен на сервере. Скопируйте каталог загрузок с прежней машины или задайте FILE_UPLOAD_DIR на папку, где лежат файлы.");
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

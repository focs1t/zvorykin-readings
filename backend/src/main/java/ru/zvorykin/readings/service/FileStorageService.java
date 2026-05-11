package ru.zvorykin.readings.service;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import ru.zvorykin.readings.config.FileStorageConfig;
import ru.zvorykin.readings.exception.BusinessException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class FileStorageService {

    private static final Logger log = LoggerFactory.getLogger(FileStorageService.class);

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "doc", "docx");
    private static final long MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

    private final FileStorageConfig fileStorageConfig;

    public String store(MultipartFile file, Long workId) {
        validateFile(file);

        String originalFilename = fileStorageConfig.sanitizeFilename(
                file.getOriginalFilename() != null ? file.getOriginalFilename() : "document"
        );
        String extension = getExtension(originalFilename);
        String storedFilename = "work_" + workId + "_" + UUID.randomUUID() + "." + extension;

        Path targetPath = fileStorageConfig.getUploadPath().resolve(storedFilename);

        try {
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
            log.info("Файл сохранён: {}", storedFilename);
            return storedFilename;
        } catch (IOException e) {
            throw new BusinessException("Не удалось сохранить файл: " + e.getMessage());
        }
    }

    public Path load(String filename) {
        return fileStorageConfig.getUploadPath().resolve(filename).normalize();
    }

    public void delete(String filename) {
        if (filename == null) return;
        try {
            Path path = fileStorageConfig.getUploadPath().resolve(filename).normalize();
            Files.deleteIfExists(path);
            log.info("Файл удалён: {}", filename);
        } catch (IOException e) {
            log.error("Не удалось удалить файл {}: {}", filename, e.getMessage());
        }
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Файл не может быть пустым");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new BusinessException("Размер файла превышает 20 МБ");
        }
        String extension = getExtension(
                file.getOriginalFilename() != null ? file.getOriginalFilename() : ""
        );
        if (!ALLOWED_EXTENSIONS.contains(extension.toLowerCase())) {
            throw new BusinessException("Допустимые форматы файлов: PDF, DOC, DOCX");
        }
    }

    private String getExtension(String filename) {
        int dotIndex = filename.lastIndexOf('.');
        return (dotIndex >= 0) ? filename.substring(dotIndex + 1) : "";
    }
}

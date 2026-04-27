package ru.zvorykin.readings.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class FileStorageConfig {

    @Value("${app.file-storage.upload-dir}")
    private String uploadDir;

    public Path getUploadPath() {
        Path path = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(path);
        } catch (IOException e) {
            throw new RuntimeException("Не удалось создать директорию для загрузки файлов: " + uploadDir, e);
        }
        return path;
    }

    public String sanitizeFilename(String filename) {
        return StringUtils.cleanPath(filename);
    }
}

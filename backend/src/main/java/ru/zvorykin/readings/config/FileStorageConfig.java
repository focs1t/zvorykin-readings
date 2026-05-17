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

    private static final String AUTO = "AUTO";

    @Value("${app.file-storage.upload-dir}")
    private String uploadDir;

    public Path getUploadPath() {
        Path path = resolveUploadRoot();
        try {
            Files.createDirectories(path);
        } catch (IOException e) {
            throw new RuntimeException("Не удалось создать директорию для загрузки файлов: " + path, e);
        }
        return path;
    }

    /**
     * Каталог {@code uploads/} в корне монорепозитория (рядом с {@code backend/}), если JVM стартует из {@code backend/};
     * иначе — {@code uploads/} относительно текущей рабочей директории (например, запуск из корня репозитория).
     */
    private Path resolveUploadRoot() {
        String raw = uploadDir == null ? "" : uploadDir.trim();
        Path cwd = Paths.get(System.getProperty("user.dir", ".")).toAbsolutePath().normalize();

        if (!StringUtils.hasText(raw) || AUTO.equalsIgnoreCase(raw)) {
            if (cwd.getFileName() != null && "backend".equalsIgnoreCase(cwd.getFileName().toString())
                    && cwd.getParent() != null) {
                return cwd.getParent().resolve("uploads").normalize();
            }
            return cwd.resolve("uploads").normalize();
        }

        Path configured = Paths.get(raw);
        if (!configured.isAbsolute()) {
            configured = cwd.resolve(configured).normalize();
        }
        return configured.toAbsolutePath().normalize();
    }

    public String sanitizeFilename(String filename) {
        return StringUtils.cleanPath(filename);
    }
}

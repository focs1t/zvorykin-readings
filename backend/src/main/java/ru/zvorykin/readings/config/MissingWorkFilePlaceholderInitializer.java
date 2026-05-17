package ru.zvorykin.readings.config;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import ru.zvorykin.readings.domain.entity.Work;
import ru.zvorykin.readings.repository.WorkRepository;
import ru.zvorykin.readings.service.FileStorageService;
import ru.zvorykin.readings.util.MinimalPdf;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Только для локальной отладки после переноса БД без каталога uploads:
 * для записей с непустым {@code file_path}, если файла нет на диске, создаётся минимальный PDF.
 * В продакшене не включать.
 */
@Component
@Order(60)
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "app.file-storage", name = "placeholder-if-missing", havingValue = "true")
public class MissingWorkFilePlaceholderInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(MissingWorkFilePlaceholderInitializer.class);

    private final WorkRepository workRepository;
    private final FileStorageConfig fileStorageConfig;
    private final FileStorageService fileStorageService;

    @Override
    public void run(String... args) {
        try {
            fillMissingFiles();
        } catch (Exception e) {
            log.warn("Не удалось создать заглушки для отсутствующих файлов работ: {}", e.getMessage());
        }
    }

    @Transactional
    public void fillMissingFiles() throws IOException {
        Path root = fileStorageConfig.getUploadPath().toAbsolutePath().normalize();
        int created = 0;
        for (Work w : workRepository.findAllWithStoredFilename()) {
            Path p = fileStorageService.load(w.getFilePath()).normalize();
            if (!p.startsWith(root)) {
                log.warn("Пропуск work id={}: путь не внутри {} ({})", w.getId(), root, p);
                continue;
            }
            if (Files.isRegularFile(p) && Files.size(p) > 0) {
                continue;
            }
            Files.createDirectories(p.getParent());
            byte[] pdf = MinimalPdf.bytes("Заглушка: исходный файл отсутствовал на сервере\n\n" + safeTitle(w.getTitle()));
            Files.write(p, pdf);
            if (w.getOriginalFilename() == null || w.getOriginalFilename().isBlank()) {
                w.setOriginalFilename("placeholder_work_" + w.getId() + ".pdf");
                workRepository.save(w);
            }
            created++;
            log.warn("Создана заглушка PDF для work id={} → {}", w.getId(), p);
        }
        if (created > 0) {
            log.warn(
                    "Создано {} заглушек (app.file-storage.placeholder-if-missing=true). Отключите флаг в продакшене.",
                    created);
        }
    }

    private static String safeTitle(String s) {
        return s == null ? "" : s.replaceAll("\\s+", " ").trim();
    }
}

package ru.zvorykin.readings.config;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import ru.zvorykin.readings.domain.entity.Work;
import ru.zvorykin.readings.repository.WorkRepository;

import ru.zvorykin.readings.util.MinimalPdf;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Демо-данные сидятся через SQL без файлов на диске. Этот инициализатор
 * создаёт минимальные PDF-файлы в uploads/ и проставляет file_path/original_filename.
 */
@Component
@RequiredArgsConstructor
@Order(50)
public class DemoWorksFileInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoWorksFileInitializer.class);

    private final WorkRepository workRepository;
    private final FileStorageConfig fileStorageConfig;

    @Override
    public void run(String... args) {
        try {
            generateMissingDemoFiles();
        } catch (Exception e) {
            log.warn("Не удалось инициализировать демо-файлы работ: {}", e.getMessage());
        }
    }

    @Transactional
    public void generateMissingDemoFiles() throws IOException {
        var works = workRepository.findDemoApprovedWorksMissingFiles();
        if (works.isEmpty()) return;

        Path dir = fileStorageConfig.getUploadPath();
        for (Work w : works) {
            String original = "demo_work_" + w.getId() + ".pdf";
            String stored = "demo_work_" + w.getId() + ".pdf";
            Path target = dir.resolve(stored).normalize();

            if (!Files.exists(target)) {
                byte[] pdf = MinimalPdf.bytes("Демо-работа\n\n" + safe(w.getTitle()));
                Files.write(target, pdf);
                log.info("Создан демо PDF: {}", target);
            }

            w.setOriginalFilename(original);
            w.setFilePath(stored);
            workRepository.save(w);
        }
    }

    private static String safe(String s) {
        return s == null ? "" : s.replaceAll("\\s+", " ").trim();
    }
}


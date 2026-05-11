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

import java.io.IOException;
import java.nio.charset.StandardCharsets;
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
                byte[] pdf = minimalPdfBytes("Демо-работа\n\n" + safe(w.getTitle()));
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

    /**
     * Минимальный PDF (ASCII), достаточный для просмотра: одна страница с текстом.
     */
    private static byte[] minimalPdfBytes(String text) {
        String t = text == null ? "" : text
                .replace("\\", "\\\\")
                .replace("(", "\\(")
                .replace(")", "\\)")
                .replace("\r", "")
                .replace("\n", "\\n");

        String content = "BT\n/F1 18 Tf\n72 760 Td\n(" + t + ") Tj\nET\n";
        byte[] contentBytes = content.getBytes(StandardCharsets.ISO_8859_1);

        StringBuilder sb = new StringBuilder();
        sb.append("%PDF-1.4\n");

        int[] offsets = new int[6]; // 1..5

        offsets[1] = sb.toString().getBytes(StandardCharsets.ISO_8859_1).length;
        sb.append("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

        offsets[2] = sb.toString().getBytes(StandardCharsets.ISO_8859_1).length;
        sb.append("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

        offsets[3] = sb.toString().getBytes(StandardCharsets.ISO_8859_1).length;
        sb.append("3 0 obj\n")
                .append("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842]\n")
                .append("   /Contents 4 0 R\n")
                .append("   /Resources << /Font << /F1 5 0 R >> >>\n")
                .append(">>\n")
                .append("endobj\n");

        offsets[4] = sb.toString().getBytes(StandardCharsets.ISO_8859_1).length;
        sb.append("4 0 obj\n<< /Length ").append(contentBytes.length).append(" >>\nstream\n");
        sb.append(content);
        sb.append("endstream\nendobj\n");

        offsets[5] = sb.toString().getBytes(StandardCharsets.ISO_8859_1).length;
        sb.append("5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");

        int xrefOffset = sb.toString().getBytes(StandardCharsets.ISO_8859_1).length;
        sb.append("xref\n0 6\n");
        sb.append("0000000000 65535 f \n");
        for (int i = 1; i <= 5; i++) {
            sb.append(String.format("%010d 00000 n \n", offsets[i]));
        }
        sb.append("trailer\n<< /Size 6 /Root 1 0 R >>\n");
        sb.append("startxref\n").append(xrefOffset).append("\n%%EOF\n");

        return sb.toString().getBytes(StandardCharsets.ISO_8859_1);
    }
}


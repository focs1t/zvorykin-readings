package ru.zvorykin.readings.util;

import java.nio.charset.StandardCharsets;

/**
 * Минимальный одностраничный PDF (ASCII), достаточный для просмотра.
 */
public final class MinimalPdf {

    private MinimalPdf() {
    }

    public static byte[] bytes(String text) {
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

        int[] offsets = new int[6];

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

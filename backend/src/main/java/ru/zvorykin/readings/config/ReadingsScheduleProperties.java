package ru.zvorykin.readings.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.LocalDateTime;

@ConfigurationProperties(prefix = "app.readings")
@Data
public class ReadingsScheduleProperties {

    /** Начало приёма материалов текущей конференции */
    private LocalDateTime submissionOpen;

    /** Окончание приёма материалов */
    private LocalDateTime submissionClose;

    /** Начало чтений */
    private LocalDateTime readingStart;

    /** Окончание чтений */
    private LocalDateTime readingEnd;

    /**
     * Все четыре даты заданы и согласованы по времени — расписание действует для каталога и ограничений на подачу работ.
     */
    public boolean isComplete() {
        return submissionOpen != null
                && submissionClose != null
                && readingStart != null
                && readingEnd != null
                && !submissionClose.isBefore(submissionOpen)
                && !readingEnd.isBefore(readingStart);
    }
}

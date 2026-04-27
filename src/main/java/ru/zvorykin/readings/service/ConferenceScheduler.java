package ru.zvorykin.readings.service;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Планировщик, который каждые 5 минут проверяет временны́е границы чтений
 * и автоматически переключает их статусы.
 *
 * Цепочка статусов:
 *   DRAFT → ACCEPTING_SUBMISSIONS → FINAL_REVIEW → SUBMISSIONS_CLOSED → IN_PROGRESS → COMPLETED
 */
@Component
@RequiredArgsConstructor
public class ConferenceScheduler {

    private static final Logger log = LoggerFactory.getLogger(ConferenceScheduler.class);

    private final ConferenceService conferenceService;

    @Scheduled(fixedDelayString = "${app.scheduler.conference-check-ms:300000}")
    public void tick() {
        log.debug("Планировщик чтений: проверка статусов...");

        conferenceService.openSubmissions();
        conferenceService.closeSubmissionsAndBuildWorkList();
        conferenceService.finalizeBeforeReading();
        conferenceService.startReadings();
        conferenceService.completeReadings();
    }
}

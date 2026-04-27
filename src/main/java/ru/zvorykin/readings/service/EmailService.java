package ru.zvorykin.readings.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

/**
 * Все {@code @Async}-методы принимают только примитивные данные (строки, даты).
 * Сущности Hibernate сюда не передавать — иначе ленивая загрузка вне транзакции ломает сессию.
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    @Async
    public void sendWorkSubmittedToReviewer(
            String reviewerEmail,
            String reviewerFullName,
            String authorFullName,
            String workTitle,
            String directionName) {
        if (reviewerEmail == null || reviewerEmail.isBlank()) {
            return;
        }

        String subject = "Новая работа для проверки: " + workTitle;
        String body = String.format(
                "Уважаемый(ая) %s,%n%n" +
                "Автор %s направил(а) работу «%s» на проверку.%n" +
                "Направление: %s%n%n" +
                "Пожалуйста, войдите в систему для проверки работы.%n%n" +
                "Зворыкинские чтения",
                reviewerFullName,
                authorFullName,
                workTitle,
                directionName != null ? directionName : "—"
        );

        sendEmail(reviewerEmail, subject, body);
    }

    @Async
    public void sendWorkApproved(String authorEmail, String authorFullName, String workTitle) {
        if (authorEmail == null || authorEmail.isBlank()) {
            return;
        }
        String subject = "Ваша работа одобрена: " + workTitle;
        String body = String.format(
                "Уважаемый(ая) %s,%n%n" +
                "Ваша работа «%s» была одобрена рецензентом.%n%n" +
                "Зворыкинские чтения",
                authorFullName,
                workTitle
        );
        sendEmail(authorEmail, subject, body);
    }

    @Async
    public void sendWorkRevisionRequired(
            String authorEmail,
            String authorFullName,
            String workTitle,
            String comment) {
        if (authorEmail == null || authorEmail.isBlank()) {
            return;
        }
        String subject = "Требуются исправления: " + workTitle;
        String body = String.format(
                "Уважаемый(ая) %s,%n%n" +
                "Ваша работа «%s» требует исправлений.%n%n" +
                "Комментарий рецензента:%n%s%n%n" +
                "Пожалуйста, внесите исправления и загрузите обновлённую версию работы.%n%n" +
                "Зворыкинские чтения",
                authorFullName,
                workTitle,
                comment != null && !comment.isBlank() ? comment : "—"
        );
        sendEmail(authorEmail, subject, body);
    }

    @Async
    public void sendWorkRejected(
            String authorEmail,
            String authorFullName,
            String workTitle,
            String comment) {
        if (authorEmail == null || authorEmail.isBlank()) {
            return;
        }
        String subject = "Работа отклонена: " + workTitle;
        String body = String.format(
                "Уважаемый(ая) %s,%n%n" +
                "Ваша работа «%s» была отклонена.%n%n" +
                "Причина:%n%s%n%n" +
                "Зворыкинские чтения",
                authorFullName,
                workTitle,
                comment != null && !comment.isBlank() ? comment : "—"
        );
        sendEmail(authorEmail, subject, body);
    }

    @Async
    public void sendWorkUnderReview(String authorEmail, String authorFullName, String workTitle) {
        if (authorEmail == null || authorEmail.isBlank()) {
            return;
        }
        String subject = "Ваша работа принята на проверку: " + workTitle;
        String body = String.format(
                "Уважаемый(ая) %s,%n%n" +
                "Ваша работа «%s» принята в работу рецензентом.%n%n" +
                "Зворыкинские чтения",
                authorFullName,
                workTitle
        );
        sendEmail(authorEmail, subject, body);
    }

    @Async
    public void sendConferenceStarted(
            String participantEmail,
            String conferenceTitle,
            String directionName,
            LocalDateTime readingStartDate) {
        if (participantEmail == null || participantEmail.isBlank()) {
            return;
        }
        String subject = "Начались чтения: " + conferenceTitle;
        String body = String.format(
                "Здравствуйте!%n%n" +
                "Начались чтения по теме «%s».%n" +
                "Направление: %s%n" +
                "Дата начала: %s%n%n" +
                "Вы являетесь участником по одобренной работе.%n%n" +
                "Зворыкинские чтения",
                conferenceTitle,
                directionName != null ? directionName : "—",
                readingStartDate
        );
        sendEmail(participantEmail, subject, body);
    }

    @Async
    public void sendConferenceCompleted(
            String participantEmail,
            String conferenceTitle,
            LocalDateTime readingEndDate) {
        if (participantEmail == null || participantEmail.isBlank()) {
            return;
        }
        String subject = "Чтения завершены: " + conferenceTitle;
        String body = String.format(
                "Здравствуйте!%n%n" +
                "Чтения по теме «%s» завершены.%n" +
                "Дата окончания: %s%n%n" +
                "Спасибо за участие.%n%n" +
                "Зворыкинские чтения",
                conferenceTitle,
                readingEndDate
        );
        sendEmail(participantEmail, subject, body);
    }

    private void sendEmail(String to, String subject, String body) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
            log.info("Письмо отправлено на {}: {}", to, subject);
        } catch (Exception e) {
            log.error("Ошибка отправки письма на {}: {}", to, e.getMessage());
        }
    }
}

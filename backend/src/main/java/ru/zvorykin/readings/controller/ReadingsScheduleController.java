package ru.zvorykin.readings.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.zvorykin.readings.dto.response.ReadingsScheduleResponse;
import ru.zvorykin.readings.service.ReadingsScheduleService;

@RestController
@RequestMapping("/api/readings")
@RequiredArgsConstructor
public class ReadingsScheduleController {

    private final ReadingsScheduleService readingsScheduleService;

    @GetMapping("/schedule")
    public ReadingsScheduleResponse getSchedule() {
        return readingsScheduleService.getSchedule();
    }
}

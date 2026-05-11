package ru.zvorykin.readings.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ru.zvorykin.readings.domain.enums.CommitteeType;
import ru.zvorykin.readings.dto.response.CommitteeEntryResponse;
import ru.zvorykin.readings.service.CommitteeService;

import java.util.List;

@RestController
@RequestMapping("/api/committees")
@RequiredArgsConstructor
@Tag(name = "Комитеты", description = "Публичный просмотр состава комитетов по годам")
public class CommitteeController {

    private final CommitteeService committeeService;

    @GetMapping("/years")
    @Operation(summary = "Доступные годы, по которым есть состав комитетов")
    public List<Integer> years() {
        return committeeService.getYears();
    }

    @GetMapping
    @Operation(summary = "Получить состав комитета по году")
    public List<CommitteeEntryResponse> committee(@RequestParam CommitteeType type, @RequestParam Integer year) {
        return committeeService.getCommittee(type, year);
    }
}


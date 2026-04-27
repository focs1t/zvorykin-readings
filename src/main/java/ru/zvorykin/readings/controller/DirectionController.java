package ru.zvorykin.readings.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import ru.zvorykin.readings.dto.response.DirectionResponse;
import ru.zvorykin.readings.service.DirectionService;

import java.util.List;

@RestController
@RequestMapping("/api/directions")
@RequiredArgsConstructor
@Tag(name = "Направления", description = "Список направлений/факультетов (публичный доступ)")
public class DirectionController {

    private final DirectionService directionService;

    @GetMapping
    @Operation(summary = "Получить все направления")
    public List<DirectionResponse> getAll() {
        return directionService.findAll();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Получить направление по ID")
    public DirectionResponse getById(@PathVariable Long id) {
        return directionService.findById(id);
    }
}

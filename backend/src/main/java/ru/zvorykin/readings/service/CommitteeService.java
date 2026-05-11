package ru.zvorykin.readings.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.zvorykin.readings.domain.entity.CommitteeEntry;
import ru.zvorykin.readings.domain.enums.CommitteeType;
import ru.zvorykin.readings.dto.request.CommitteeEntryRequest;
import ru.zvorykin.readings.dto.request.CommitteeSaveRequest;
import ru.zvorykin.readings.dto.response.CommitteeEntryResponse;
import ru.zvorykin.readings.repository.CommitteeEntryRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CommitteeService {

    private final CommitteeEntryRepository committeeEntryRepository;

    @Transactional(readOnly = true)
    public List<Integer> getYears() {
        return committeeEntryRepository.findDistinctYearsDesc();
    }

    @Transactional(readOnly = true)
    public List<CommitteeEntryResponse> getCommittee(CommitteeType type, Integer year) {
        return committeeEntryRepository.findAllByCommitteeTypeAndYearOrderByOrderIndexAsc(type, year).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public List<CommitteeEntryResponse> saveCommittee(CommitteeSaveRequest request) {
        committeeEntryRepository.deleteAllByCommitteeTypeAndYear(request.getCommitteeType(), request.getYear());

        List<CommitteeEntry> entities = request.getEntries().stream()
                .map(e -> toEntity(request.getCommitteeType(), request.getYear(), e))
                .toList();

        return committeeEntryRepository.saveAll(entities).stream()
                .sorted((a, b) -> Integer.compare(a.getOrderIndex(), b.getOrderIndex()))
                .map(this::toResponse)
                .toList();
    }

    private CommitteeEntry toEntity(CommitteeType type, Integer year, CommitteeEntryRequest req) {
        return CommitteeEntry.builder()
                .committeeType(type)
                .year(year)
                .groupTitle(req.getGroupTitle().trim())
                .personName(req.getPersonName().trim())
                .personInfo(req.getPersonInfo() != null && !req.getPersonInfo().trim().isEmpty() ? req.getPersonInfo().trim() : null)
                .orderIndex(req.getOrderIndex())
                .build();
    }

    private CommitteeEntryResponse toResponse(CommitteeEntry e) {
        return CommitteeEntryResponse.builder()
                .id(e.getId())
                .year(e.getYear())
                .committeeType(e.getCommitteeType())
                .groupTitle(e.getGroupTitle())
                .personName(e.getPersonName())
                .personInfo(e.getPersonInfo())
                .orderIndex(e.getOrderIndex())
                .build();
    }
}


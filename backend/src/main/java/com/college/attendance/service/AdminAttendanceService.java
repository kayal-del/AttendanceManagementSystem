package com.college.attendance.service;

import com.college.attendance.dto.Dto.*;
import com.college.attendance.model.*;
import com.college.attendance.repo.AttendanceRecordRepository;
import com.college.attendance.repo.AttendanceSheetRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Predicate;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminAttendanceService {
  private final AttendanceSheetRepository sheets;
  private final AttendanceRecordRepository records;

  public PageResult<AdminAttendanceRow> records(LocalDate from, LocalDate to, Long classId, Long subjectId,
                                                 Long teacherId, String query, int page, int size) {
    validate(from, to, page, size);
    Page<AttendanceSheet> result = sheets.findAll(filter(from, to, classId, subjectId, teacherId, query),
        PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "attendanceDate").and(Sort.by(Sort.Direction.DESC, "sessionNo"))));
    Map<Long, List<AttendanceRecord>> grouped = groupRecords(result.getContent());
    return new PageResult<>(result.getContent().stream().map(sheet -> row(sheet, grouped.getOrDefault(sheet.getId(), List.of()))).toList(), page, size,
        result.getTotalElements(), result.getTotalPages());
  }

  public AdminAttendanceDetail detail(Long sheetId) {
    AttendanceSheet sheet = sheets.findById(sheetId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Attendance session not found"));
    List<AttendanceRecord> attendance = records.findBySheetIdOrderByStudentRollNoAsc(sheetId);
    return new AdminAttendanceDetail(row(sheet, attendance), attendance.stream().map(r -> new AdminStudentAttendance(
        r.getStudent().getId(), r.getStudent().getRollNo(), r.getStudent().getUser().getFullName(), r.getStatus())).toList());
  }

  public AdminReportData report(LocalDate from, LocalDate to, Long classId, Long subjectId, Long teacherId,
                                int page, int size) {
    validate(from, to, page, size);
    Specification<AttendanceSheet> spec = filter(from, to, classId, subjectId, teacherId, null);
    List<AttendanceSheet> all = sheets.findAll(spec, Sort.by(Sort.Direction.DESC, "attendanceDate").and(Sort.by(Sort.Direction.DESC, "sessionNo")));
    Map<Long, List<AttendanceRecord>> grouped = groupRecords(all);
    long total = 0, present = 0, late = 0, absent = 0;
    Map<LocalDate, long[]> daily = new TreeMap<>();
    Map<String, long[]> bySubject = new LinkedHashMap<>();
    for (AttendanceSheet sheet : all) {
      List<AttendanceRecord> entries = grouped.getOrDefault(sheet.getId(), List.of());
      long p = entries.stream().filter(r -> r.getStatus() == AttendanceStatus.PRESENT).count();
      long l = entries.stream().filter(r -> r.getStatus() == AttendanceStatus.LATE).count();
      long a = entries.stream().filter(r -> r.getStatus() == AttendanceStatus.ABSENT).count();
      total += entries.size(); present += p; late += l; absent += a;
      long[] day = daily.computeIfAbsent(sheet.getAttendanceDate(), ignored -> new long[3]);
      day[0] += p; day[1] += l; day[2] += a;
      String key = sheet.getSubject().getId() + "|" + sheet.getSubject().getName() + "|" + sheet.getSubject().getCode();
      long[] subject = bySubject.computeIfAbsent(key, ignored -> new long[4]);
      subject[0] += entries.size(); subject[1] += p; subject[2] += l; subject[3] += a;
    }
    List<DashboardTrend> trend = daily.entrySet().stream().map(e -> new DashboardTrend(e.getKey(), e.getValue()[0], e.getValue()[1], e.getValue()[2])).toList();
    List<DashboardSubject> subjects = bySubject.entrySet().stream().map(e -> {
      String[] key = e.getKey().split("\\|", 3); long[] count = e.getValue();
      long attended = count[1] + count[2];
      return new DashboardSubject(key[1] + " (" + key[2] + ")", "", count[0], attended,
          count[0] == 0 ? 0 : Math.round(attended * 1000.0 / count[0]) / 10.0);
    }).sorted(Comparator.comparingDouble(DashboardSubject::percentage).reversed()).toList();
    int start = Math.min(page * size, all.size()), end = Math.min(start + size, all.size());
    List<AdminAttendanceRow> rows = all.subList(start, end).stream().map(sheet -> row(sheet, grouped.getOrDefault(sheet.getId(), List.of()))).toList();
    PageResult<AdminAttendanceRow> pageResult = new PageResult<>(rows, page, size, all.size(), (all.size() + size - 1) / size);
    long attended = present + late;
    return new AdminReportData(all.size(), total, attended, absent, total == 0 ? 0 : Math.round(attended * 1000.0 / total) / 10.0,
        trend, subjects, pageResult);
  }

  private AdminAttendanceRow row(AttendanceSheet sheet) { return row(sheet, records.findBySheetId(sheet.getId())); }
  private Map<Long, List<AttendanceRecord>> groupRecords(List<AttendanceSheet> sessions) {
    if (sessions.isEmpty()) return Map.of();
    return records.findBySheetIdIn(sessions.stream().map(AttendanceSheet::getId).toList()).stream()
        .collect(Collectors.groupingBy(record -> record.getSheet().getId()));
  }
  private AdminAttendanceRow row(AttendanceSheet sheet, List<AttendanceRecord> entries) {
    long present = entries.stream().filter(r -> r.getStatus() == AttendanceStatus.PRESENT).count();
    long late = entries.stream().filter(r -> r.getStatus() == AttendanceStatus.LATE).count();
    long absent = entries.stream().filter(r -> r.getStatus() == AttendanceStatus.ABSENT).count();
    long attended = present + late;
    ClassRoom c = sheet.getClassRoom();
    String className = c.getName() + "-" + c.getSection();
    return new AdminAttendanceRow(sheet.getId(), sheet.getAttendanceDate(), sheet.getSessionNo(), c.getId(), className,
        sheet.getSubject().getId(), sheet.getSubject().getName(), sheet.getTeacher().getId(), sheet.getTeacher().getUser().getFullName(),
        entries.size(), present, late, absent, entries.isEmpty() ? 0 : Math.round(attended * 1000.0 / entries.size()) / 10.0);
  }

  private Specification<AttendanceSheet> filter(LocalDate from, LocalDate to, Long classId, Long subjectId,
                                                  Long teacherId, String query) {
    return (root, cq, cb) -> {
      List<Predicate> predicates = new ArrayList<>();
      if (from != null) predicates.add(cb.greaterThanOrEqualTo(root.get("attendanceDate"), from));
      if (to != null) predicates.add(cb.lessThanOrEqualTo(root.get("attendanceDate"), to));
      if (classId != null) predicates.add(cb.equal(root.get("classRoom").get("id"), classId));
      if (subjectId != null) predicates.add(cb.equal(root.get("subject").get("id"), subjectId));
      if (teacherId != null) predicates.add(cb.equal(root.get("teacher").get("id"), teacherId));
      if (query != null && !query.isBlank()) {
        String pattern = "%" + query.trim().toLowerCase(Locale.ROOT) + "%";
        predicates.add(cb.or(cb.like(cb.lower(root.get("classRoom").get("name")), pattern),
            cb.like(cb.lower(root.get("classRoom").get("section")), pattern),
            cb.like(cb.lower(root.get("subject").get("name")), pattern),
            cb.like(cb.lower(root.get("subject").get("code")), pattern),
            cb.like(cb.lower(root.get("teacher").get("user").get("fullName")), pattern)));
      }
      return cb.and(predicates.toArray(Predicate[]::new));
    };
  }

  private void validate(LocalDate from, LocalDate to, int page, int size) {
    if (from != null && to != null && from.isAfter(to)) throw new ApiException(HttpStatus.BAD_REQUEST, "Start date must be on or before end date");
    if (page < 0 || size < 1 || size > 100) throw new ApiException(HttpStatus.BAD_REQUEST, "Page must be non-negative and size must be between 1 and 100");
  }
}

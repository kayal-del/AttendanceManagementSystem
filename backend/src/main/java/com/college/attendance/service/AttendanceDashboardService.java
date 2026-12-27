package com.college.attendance.service;

import com.college.attendance.dto.Dto.*;
import com.college.attendance.model.*;
import com.college.attendance.repo.AttendanceRecordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AttendanceDashboardService {
  private record SubjectKey(String subject, String className) {}
  private final AttendanceRecordRepository records;

  public DashboardData admin() { return build(records.findAllForDashboard()); }
  public DashboardData teacher(String username) { return build(records.findForTeacherDashboard(username)); }

  private DashboardData build(List<AttendanceRecord> all) {
    Map<java.time.LocalDate, List<AttendanceRecord>> byDate = all.stream()
        .collect(Collectors.groupingBy(r -> r.getSheet().getAttendanceDate(), TreeMap::new, Collectors.toList()));
    List<DashboardTrend> trend = byDate.entrySet().stream().map(e -> new DashboardTrend(e.getKey(),
        e.getValue().stream().filter(r -> r.getStatus() == AttendanceStatus.PRESENT).count(),
        e.getValue().stream().filter(r -> r.getStatus() == AttendanceStatus.LATE).count(),
        e.getValue().stream().filter(r -> r.getStatus() == AttendanceStatus.ABSENT).count())).toList();
    Map<SubjectKey, List<AttendanceRecord>> bySubjectClass = all.stream().collect(Collectors.groupingBy(r ->
        new SubjectKey(r.getSheet().getSubject().getName(), r.getSheet().getClassRoom().getName() + "-" + r.getSheet().getClassRoom().getSection())));
    List<DashboardSubject> subjects = bySubjectClass.entrySet().stream().map(e -> {
      List<AttendanceRecord> group = e.getValue();
      long attended = group.stream().filter(r -> r.getStatus() != AttendanceStatus.ABSENT).count();
      return new DashboardSubject(e.getKey().subject(), e.getKey().className(), group.size(), attended, group.isEmpty() ? 0 : Math.round(attended * 1000.0 / group.size()) / 10.0);
    }).sorted(Comparator.comparingDouble(DashboardSubject::percentage).reversed()).limit(5).toList();
    List<DashboardRecent> recent = all.stream().limit(5).map(r -> new DashboardRecent(r.getSheet().getAttendanceDate(),
        r.getSheet().getSubject().getName(), r.getSheet().getClassRoom().getName() + "-" + r.getSheet().getClassRoom().getSection(), r.getStatus())).toList();
    return new DashboardData(trend, subjects, recent);
  }
}

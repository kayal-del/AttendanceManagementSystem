package com.college.attendance.service;

import com.college.attendance.dto.Dto.*;
import com.college.attendance.model.*;
import com.college.attendance.repo.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Attendance percentage is calculated HERE (backend), not in the frontend.
 * Rule: attended = PRESENT + LATE.  percentage = attended / total * 100  (e.g. 30/40 = 75.00)
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StudentAttendanceService {
  private static final LocalDate MIN = LocalDate.of(2000, 1, 1), MAX = LocalDate.of(2100, 12, 31);
  private final StudentRepository students;
  private final AttendanceRecordRepository records;
  private final SubjectRepository subjects;
  private final AttendanceCalculator calculator;
  @Value("${app.attendance.threshold}") private double threshold;

  private List<AttendanceRecord> load(String username, LocalDate from, LocalDate to) {
    if (from != null && to != null && from.isAfter(to)) throw new ApiException(HttpStatus.BAD_REQUEST, "Start date must be on or before end date");
    Student s = students.findByUserUsername(username).orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Student profile not found"));
    return records.findForStudent(s.getId(), from == null ? MIN : from, to == null ? MAX : to);
  }

  private List<AttendanceRecord> load(String username, LocalDate from, LocalDate to, Long subjectId) {
    List<AttendanceRecord> list = load(username, from, to);
    if (subjectId == null) return list;
    Student s = students.findByUserUsername(username).orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Student profile not found"));
    subjects.findById(subjectId).filter(subject -> subject.getCourse().getId().equals(s.getCourse().getId()))
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Subject not found for this student"));
    return list.stream().filter(r -> r.getSheet().getSubject().getId().equals(subjectId)).toList();
  }

  private Stat stat(Collection<AttendanceRecord> list) {
    long present = list.stream().filter(r -> r.getStatus() == AttendanceStatus.PRESENT).count();
    long late = list.stream().filter(r -> r.getStatus() == AttendanceStatus.LATE).count();
    long absent = list.stream().filter(r -> r.getStatus() == AttendanceStatus.ABSENT).count();
    return calculator.calc(present, late, absent);
  }

  public Summary summary(String username, LocalDate from, LocalDate to) {
    return summary(username, from, to, null);
  }

  public Summary summary(String username, LocalDate from, LocalDate to, Long subjectId) {
    List<AttendanceRecord> list = load(username, from, to, subjectId);
    Stat overall = stat(list);
    List<SubjectStat> subs = list.stream().collect(Collectors.groupingBy(r -> r.getSheet().getSubject().getName(), TreeMap::new, Collectors.toList()))
        .entrySet().stream().map(e -> { Stat st = stat(e.getValue()); return new SubjectStat(e.getKey(), st, st.percentage() < threshold); }).toList();
    List<MonthStat> months = list.stream().collect(Collectors.groupingBy(r -> YearMonth.from(r.getSheet().getAttendanceDate()).toString(), TreeMap::new, Collectors.toList()))
        .entrySet().stream().map(e -> new MonthStat(e.getKey(), stat(e.getValue()))).toList();
    boolean warn = overall.total() > 0 && overall.percentage() < threshold;
    String msg = warn ? "Warning: your attendance is " + overall.percentage() + "%, below the required " + threshold + "%." : "";
    return new Summary(overall, subs, months, warn, msg, threshold);
  }

  public List<HistoryItem> history(String username, LocalDate from, LocalDate to) {
    return history(username, from, to, null);
  }

  public List<HistoryItem> history(String username, LocalDate from, LocalDate to, Long subjectId) {
    return load(username, from, to, subjectId).stream().map(r -> new HistoryItem(r.getSheet().getAttendanceDate(), r.getSheet().getSessionNo(),
        r.getSheet().getSubject().getName(), r.getStatus())).toList();
  }

  public byte[] csv(String username, LocalDate from, LocalDate to) {
    return csv(username, from, to, null);
  }

  public byte[] csv(String username, LocalDate from, LocalDate to, Long subjectId) {
    List<HistoryItem> h = history(username, from, to, subjectId);
    Summary s = summary(username, from, to, subjectId);
    StringBuilder sb = new StringBuilder("Date,Session,Subject,Status\n");
    for (HistoryItem i : h) sb.append(i.date()).append(',').append(i.sessionNo()).append(',').append(q(i.subject())).append(',').append(i.status()).append('\n');
    sb.append('\n').append("Total,").append(s.overall().total()).append('\n')
      .append("Present,").append(s.overall().present()).append('\n')
      .append("Late,").append(s.overall().late()).append('\n')
      .append("Absent,").append(s.overall().absent()).append('\n')
      .append("Attendance %,").append(s.overall().percentage()).append('\n');
    return sb.toString().getBytes(StandardCharsets.UTF_8);
  }

  private static String q(String v) { return "\"" + v.replace("\"", "\"\"") + "\""; }
}

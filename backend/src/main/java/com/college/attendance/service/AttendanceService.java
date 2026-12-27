package com.college.attendance.service;

import com.college.attendance.dto.Dto.*;
import com.college.attendance.model.*;
import com.college.attendance.repo.*;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/** Teacher side: marking, editing, audit. All business rules are enforced here (backend). */
@Service
@RequiredArgsConstructor
public class AttendanceService {
  private final TeacherRepository teachers;
  private final TeacherAssignmentRepository assignments;
  private final StudentRepository students;
  private final AttendanceSheetRepository sheets;
  private final AttendanceRecordRepository records;
  private final AuditLogRepository audits;

  private Teacher teacher(String username) {
    return teachers.findByUserUsername(username).orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Teacher profile not found"));
  }

  /** Business rule: teacher can only act on classes+subjects assigned to them. */
  private TeacherAssignment assigned(Teacher t, Long subjectId, Long classId) {
    return assignments.findByTeacherIdAndSubjectIdAndClassRoomId(t.getId(), subjectId, classId)
        .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "You are not assigned to this class/subject"));
  }

  public List<AssignView> myAssignments(String username) {
    return assignments.findByTeacherId(teacher(username).getId()).stream().map(a -> new AssignView(a.getId(), a.getTeacher().getId(),
        a.getTeacher().getUser().getFullName(), a.getSubject().getId(), a.getSubject().getName(), a.getClassRoom().getId(),
        a.getClassRoom().getName() + "-" + a.getClassRoom().getSection())).toList();
  }

  @Transactional(readOnly = true)
  public List<TeacherClassView> myClasses(String username) {
    Teacher t = teacher(username);
    List<AttendanceSheet> ownedSheets = sheets.findByTeacherUserUsernameOrderByAttendanceDateDescSessionNoDesc(username);
    return assignments.findByTeacherId(t.getId()).stream().map(a -> {
      List<Student> roster = students.findByClassRoomIdAndUserActiveTrue(a.getClassRoom().getId());
      List<AttendanceSheet> classSheets = ownedSheets.stream().filter(s -> s.getClassRoom().getId().equals(a.getClassRoom().getId())
          && s.getSubject().getId().equals(a.getSubject().getId())).toList();
      long total = 0, present = 0;
      for (AttendanceSheet sheet : classSheets) for (AttendanceRecord record : records.findBySheetId(sheet.getId())) {
        total++;
        if (record.getStatus() != AttendanceStatus.ABSENT) present++;
      }
      return new TeacherClassView(a.getId(), a.getClassRoom().getId(), className(a.getClassRoom()), a.getSubject().getId(),
          a.getSubject().getName(), a.getSubject().getCode(), roster.size(), classSheets.size(), pct(present, total));
    }).toList();
  }

  @Transactional(readOnly = true)
  public PageResult<TeacherStudentView> students(String username, Long classId, Long subjectId, String query, int page, int size) {
    Teacher t = teacher(username);
    List<TeacherAssignment> own = assignments.findByTeacherId(t.getId()).stream()
        .filter(a -> classId == null || a.getClassRoom().getId().equals(classId))
        .filter(a -> subjectId == null || a.getSubject().getId().equals(subjectId)).toList();
    if (classId != null && own.stream().noneMatch(a -> a.getClassRoom().getId().equals(classId)))
      throw new ApiException(HttpStatus.FORBIDDEN, "You are not assigned to this class");
    if (subjectId != null && own.stream().noneMatch(a -> a.getSubject().getId().equals(subjectId)))
      throw new ApiException(HttpStatus.FORBIDDEN, "You are not assigned to this subject");
    Map<Long, List<TeacherAssignment>> byClass = own.stream().collect(Collectors.groupingBy(a -> a.getClassRoom().getId()));
    String needle = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
    List<TeacherStudentView> found = byClass.entrySet().stream().flatMap(entry -> {
      ClassRoom classroom = entry.getValue().get(0).getClassRoom();
      return students.findByClassRoomIdAndUserActiveTrue(entry.getKey()).stream().map(student -> {
        Set<Long> subjectIds = entry.getValue().stream().map(a -> a.getSubject().getId()).collect(Collectors.toSet());
        List<AttendanceRecord> history = records.findBySheetTeacherUserUsernameAndStudentId(username, student.getId()).stream()
            .filter(r -> r.getSheet().getClassRoom().getId().equals(entry.getKey()) && subjectIds.contains(r.getSheet().getSubject().getId())).toList();
        long attended = history.stream().filter(r -> r.getStatus() != AttendanceStatus.ABSENT).count();
        return new TeacherStudentView(student.getId(), student.getRollNo(), student.getUser().getFullName(), student.getUser().getEmail(),
            student.getUser().getPhone(), student.getUser().isActive(), classroom.getId(), className(classroom), pct(attended, history.size()));
      });
    }).filter(s -> needle.isEmpty() || contains(s.fullName(), needle) || contains(s.rollNo(), needle) || contains(s.email(), needle))
        .sorted(Comparator.comparing(TeacherStudentView::className).thenComparing(TeacherStudentView::rollNo)).toList();
    return page(found, page, size);
  }

  @Transactional(readOnly = true)
  public PageResult<TeacherRecordRow> records(String username, LocalDate from, LocalDate to, Long classId, Long subjectId, String query, int page, int size) {
    validateRange(from, to);
    validateTeacherFilters(username, classId, subjectId);
    Page<AttendanceSheet> result = sheets.findAll(sheetFilter(username, from, to, classId, subjectId, query),
        PageRequest.of(Math.max(page, 0), boundedSize(size), sheetSort()));
    return new PageResult<>(result.getContent().stream().map(this::recordRow).toList(), result.getNumber(), result.getSize(),
        result.getTotalElements(), result.getTotalPages());
  }

  @Transactional(readOnly = true)
  public TeacherRecordDetail recordDetail(String username, Long sheetId) {
    AttendanceSheet sheet = sheets.findByIdAndTeacherUserUsername(sheetId, username)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Attendance record not found"));
    assigned(teacher(username), sheet.getSubject().getId(), sheet.getClassRoom().getId());
    List<TeacherStudentAttendance> detail = records.findBySheetIdOrderByStudentRollNoAsc(sheetId).stream()
        .map(r -> new TeacherStudentAttendance(r.getStudent().getId(), r.getStudent().getRollNo(), r.getStudent().getUser().getFullName(),
            r.getStatus() == AttendanceStatus.ABSENT ? AttendanceStatus.ABSENT : AttendanceStatus.PRESENT, sheet.getCreatedAt())).toList();
    return new TeacherRecordDetail(recordRow(sheet), detail);
  }

  @Transactional(readOnly = true)
  public TeacherReportData report(String username, LocalDate from, LocalDate to, Long classId, Long subjectId, int page, int size) {
    validateRange(from, to);
    validateTeacherFilters(username, classId, subjectId);
    List<AttendanceSheet> matching = sheets.findAll(sheetFilter(username, from, to, classId, subjectId, null), sheetSort());
    Map<LocalDate, long[]> daily = new TreeMap<>();
    Map<Long, long[]> bySubject = new LinkedHashMap<>();
    long totalStudents = 0, present = 0;
    for (AttendanceSheet sheet : matching) {
      long[] subject = bySubject.computeIfAbsent(sheet.getSubject().getId(), id -> new long[4]);
      subject[0]++;
      for (AttendanceRecord r : records.findBySheetId(sheet.getId())) {
        totalStudents++;
        long[] day = daily.computeIfAbsent(sheet.getAttendanceDate(), d -> new long[2]);
        long[] values = bySubject.get(sheet.getSubject().getId());
        values[1]++;
        if (r.getStatus() == AttendanceStatus.ABSENT) { day[1]++; values[3]++; }
        else { day[0]++; present++; values[2]++; }
      }
    }
    List<DashboardTrend> trend = daily.entrySet().stream().map(e -> new DashboardTrend(e.getKey(), e.getValue()[0], 0, e.getValue()[1])).toList();
    List<TeacherSubjectReport> subjects = matching.stream().map(s -> s.getSubject()).distinct()
        .map(s -> { long[] v = bySubject.getOrDefault(s.getId(), new long[4]); return new TeacherSubjectReport(s.getId(), s.getName(), s.getCode(), v[0], v[1], v[2], v[3], pct(v[2], v[1])); })
        .sorted(Comparator.comparingDouble(TeacherSubjectReport::attendancePercentage).reversed()).toList();
    PageResult<TeacherRecordRow> rows = records(username, from, to, classId, subjectId, null, page, size);
    return new TeacherReportData(matching.size(), totalStudents, present, totalStudents - present, pct(present, totalStudents), trend, subjects, rows);
  }

  public List<StudentLite> classStudents(String username, Long classId) {
    Teacher t = teacher(username);
    if (!assignments.existsByTeacherIdAndClassRoomId(t.getId(), classId)) throw new ApiException(HttpStatus.FORBIDDEN, "You are not assigned to this class");
    return students.findByClassRoomIdAndUserActiveTrue(classId).stream()
        .sorted(Comparator.comparing(Student::getRollNo))
        .map(s -> new StudentLite(s.getId(), s.getRollNo(), s.getUser().getFullName())).toList();
  }

  private Map<Long, Student> validStudents(Long classId, List<Entry> entries) {
    Map<Long, Student> valid = students.findByClassRoomIdAndUserActiveTrue(classId).stream().collect(Collectors.toMap(Student::getId, s -> s));
    Set<Long> seen = new HashSet<>();
    for (Entry e : entries) {
      if (!valid.containsKey(e.studentId())) throw new ApiException(HttpStatus.BAD_REQUEST, "Student " + e.studentId() + " is not an active student of this class");
      if (!seen.add(e.studentId())) throw new ApiException(HttpStatus.BAD_REQUEST, "Duplicate student in request: " + e.studentId());
    }
    return valid;
  }

  private void validateStatuses(List<Entry> entries) {
    if (entries.stream().anyMatch(e -> e.status() != AttendanceStatus.PRESENT && e.status() != AttendanceStatus.ABSENT))
      throw new ApiException(HttpStatus.BAD_REQUEST, "Teacher attendance can only be Present or Absent");
  }

  private void validateTeacherFilters(String username, Long classId, Long subjectId) {
    if (classId == null && subjectId == null) return;
    Teacher t = teacher(username);
    boolean allowed = assignments.findByTeacherId(t.getId()).stream().anyMatch(a ->
        (classId == null || a.getClassRoom().getId().equals(classId)) && (subjectId == null || a.getSubject().getId().equals(subjectId)));
    if (!allowed) throw new ApiException(HttpStatus.FORBIDDEN, "You are not assigned to the selected class and subject");
  }

  private void validateRange(LocalDate from, LocalDate to) {
    if (from != null && to != null && from.isAfter(to)) throw new ApiException(HttpStatus.BAD_REQUEST, "Start date must be on or before end date");
  }

  private Specification<AttendanceSheet> sheetFilter(String username, LocalDate from, LocalDate to,
                                                        Long classId, Long subjectId, String query) {
    return (root, criteria, cb) -> {
      List<jakarta.persistence.criteria.Predicate> predicates = new ArrayList<>();
      predicates.add(cb.equal(root.get("teacher").get("user").get("username"), username));
      if (from != null) predicates.add(cb.greaterThanOrEqualTo(root.get("attendanceDate"), from));
      if (to != null) predicates.add(cb.lessThanOrEqualTo(root.get("attendanceDate"), to));
      if (classId != null) predicates.add(cb.equal(root.get("classRoom").get("id"), classId));
      if (subjectId != null) predicates.add(cb.equal(root.get("subject").get("id"), subjectId));
      if (query != null && !query.isBlank()) {
        String pattern = "%" + query.trim().toLowerCase(Locale.ROOT) + "%";
        var classroom = root.join("classRoom");
        var subject = root.join("subject");
        predicates.add(cb.or(cb.like(cb.lower(classroom.get("name")), pattern),
            cb.like(cb.lower(classroom.get("section")), pattern), cb.like(cb.lower(subject.get("name")), pattern),
            cb.like(cb.lower(subject.get("code")), pattern)));
      }
      return cb.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
    };
  }

  private Sort sheetSort() { return Sort.by(Sort.Order.desc("attendanceDate"), Sort.Order.desc("sessionNo")); }

  private TeacherRecordRow recordRow(AttendanceSheet s) {
    List<AttendanceRecord> list = records.findBySheetId(s.getId());
    long present = list.stream().filter(r -> r.getStatus() != AttendanceStatus.ABSENT).count();
    return new TeacherRecordRow(s.getId(), s.getAttendanceDate(), s.getClassRoom().getId(), className(s.getClassRoom()),
        s.getSubject().getId(), s.getSubject().getName(), s.getSubject().getCode(), s.getSessionNo(), list.size(), present,
        list.size() - present, pct(present, list.size()));
  }

  private String className(ClassRoom classroom) { return classroom.getName() + " - Section " + classroom.getSection(); }
  private double pct(long part, long total) { return total == 0 ? 0 : Math.round(part * 1000.0 / total) / 10.0; }
  private boolean contains(String value, String query) { return value != null && value.toLowerCase(Locale.ROOT).contains(query); }
  private int boundedSize(int size) { return Math.max(1, Math.min(size, 100)); }
  private <T> PageResult<T> page(List<T> data, int requestedPage, int requestedSize) {
    int size = boundedSize(requestedSize), page = Math.max(0, requestedPage), start = Math.min(page * size, data.size());
    int end = Math.min(start + size, data.size());
    return new PageResult<>(data.subList(start, end), page, size, data.size(), (data.size() + size - 1) / size);
  }

  private void audit(Long sheetId, Long studentId, String oldS, String newS, String action, String by) {
    AuditLog a = new AuditLog();
    a.setSheetId(sheetId); a.setStudentId(studentId); a.setOldStatus(oldS); a.setNewStatus(newS); a.setAction(action); a.setPerformedBy(by);
    audits.save(a);
  }

  @Transactional
  public SheetView submit(String username, MarkReq r) {
    validateStatuses(r.entries());
    Teacher t = teacher(username);
    TeacherAssignment a = assigned(t, r.subjectId(), r.classId());
    if (r.date().isAfter(LocalDate.now())) throw new ApiException(HttpStatus.BAD_REQUEST, "Cannot mark attendance for a future date");
    if (sheets.existsByClassRoomIdAndSubjectIdAndAttendanceDateAndSessionNo(r.classId(), r.subjectId(), r.date(), r.sessionNo()))
      throw new ApiException(HttpStatus.CONFLICT, "Attendance already submitted for this class, subject, date and session. Use edit instead.");
    Map<Long, Student> valid = validStudents(r.classId(), r.entries());
    if (valid.size() != r.entries().size() || r.entries().size() != students.findByClassRoomIdAndUserActiveTrue(r.classId()).size())
      throw new ApiException(HttpStatus.BAD_REQUEST, "Attendance must be recorded once for every active student in the class");

    AttendanceSheet s = new AttendanceSheet();
    s.setClassRoom(a.getClassRoom()); s.setSubject(a.getSubject()); s.setTeacher(t); s.setAttendanceDate(r.date()); s.setSessionNo(r.sessionNo());
    try { s = sheets.saveAndFlush(s); }
    catch (DataIntegrityViolationException e) { throw new ApiException(HttpStatus.CONFLICT, "Attendance already submitted for this session"); }

    for (Entry e : r.entries()) {
      AttendanceRecord rec = new AttendanceRecord();
      rec.setSheet(s); rec.setStudent(valid.get(e.studentId())); rec.setStatus(e.status());
      records.save(rec);
      audit(s.getId(), e.studentId(), null, e.status().name(), "CREATE", username);
    }
    return view(s);
  }

  @Transactional
  public SheetView edit(String username, Long sheetId, EditReq r) {
    validateStatuses(r.entries());
    Teacher t = teacher(username);
    AttendanceSheet s = sheets.findById(sheetId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Attendance sheet not found"));
    assigned(t, s.getSubject().getId(), s.getClassRoom().getId()); // only authorized teacher can edit
    Map<Long, Student> valid = validStudents(s.getClassRoom().getId(), r.entries());
    Map<Long, AttendanceRecord> existing = records.findBySheetId(sheetId).stream().collect(Collectors.toMap(x -> x.getStudent().getId(), x -> x));
    for (Entry e : r.entries()) {
      AttendanceRecord rec = existing.get(e.studentId());
      if (rec == null) {
        rec = new AttendanceRecord(); rec.setSheet(s); rec.setStudent(valid.get(e.studentId())); rec.setStatus(e.status());
        records.save(rec);
        audit(sheetId, e.studentId(), null, e.status().name(), "CREATE", username);
      } else if (rec.getStatus() != e.status()) {
        audit(sheetId, e.studentId(), rec.getStatus().name(), e.status().name(), "UPDATE", username);
        rec.setStatus(e.status());
      }
    }
    return view(s);
  }

  @Transactional(readOnly = true)
  public Optional<SheetView> find(String username, Long classId, Long subjectId, LocalDate date, Integer sessionNo) {
    assigned(teacher(username), subjectId, classId);
    return sheets.findByClassRoomIdAndSubjectIdAndAttendanceDateAndSessionNo(classId, subjectId, date, sessionNo).map(this::view);
  }

  @Transactional(readOnly = true)
  public List<AuditLog> auditTrail(String username, Long sheetId) {
    AttendanceSheet s = sheets.findById(sheetId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Attendance sheet not found"));
    assigned(teacher(username), s.getSubject().getId(), s.getClassRoom().getId());
    return audits.findBySheetIdOrderByPerformedAtDesc(sheetId);
  }

  private SheetView view(AttendanceSheet s) {
    List<Entry> entries = records.findBySheetId(s.getId()).stream().map(r -> new Entry(r.getStudent().getId(), r.getStatus())).toList();
    return new SheetView(s.getId(), s.getClassRoom().getId(), s.getSubject().getId(), s.getAttendanceDate(), s.getSessionNo(), entries);
  }
}

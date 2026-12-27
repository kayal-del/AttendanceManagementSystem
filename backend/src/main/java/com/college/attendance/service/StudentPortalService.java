package com.college.attendance.service;

import com.college.attendance.dto.Dto.*;
import com.college.attendance.model.*;
import com.college.attendance.repo.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.time.LocalDate;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StudentPortalService {
  private final StudentRepository students;
  private final UserRepository users;
  private final SubjectRepository subjects;
  private final AttendanceRecordRepository records;
  private final TeacherAssignmentRepository assignments;
  private final ScheduleEntryRepository schedules;
  private final AttendanceCalculator calculator;
  private final PasswordEncoder passwordEncoder;
  @Value("${app.attendance.threshold}") private double attendanceThreshold;

  private Student student(String username) {
    return students.findByUserUsername(username).orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Student profile not found"));
  }

  public StudentProfile profile(String username) { return profile(student(username)); }
  private StudentProfile profile(Student s) {
    ClassRoom c = s.getClassRoom();
    return new StudentProfile(s.getUser().getFullName(), s.getUser().getEmail(), s.getUser().getPhone(), s.getRollNo(), s.getSemester(),
        s.getCourse().getName(), s.getCourse().getDepartment().getName(), c.getName(), c.getSection(), s.getUser().isActive());
  }

  @Transactional
  public StudentProfile updateProfile(String username, StudentProfileUpdate update) {
    Student s = student(username); User user = s.getUser();
    users.findByEmailIgnoreCase(update.email().trim()).filter(other -> !other.getId().equals(user.getId()))
        .ifPresent(other -> { throw new ApiException(HttpStatus.CONFLICT, "Email address is already in use"); });
    users.findByUsername(update.email().trim()).filter(other -> !other.getId().equals(user.getId()))
        .ifPresent(other -> { throw new ApiException(HttpStatus.CONFLICT, "Email address is already in use"); });
    String phone = update.phone() == null || update.phone().isBlank() ? null : update.phone().trim();
    if (phone != null && users.existsByPhone(phone) && !phone.equals(user.getPhone()))
      throw new ApiException(HttpStatus.CONFLICT, "Phone number is already in use");
    String fullName = update.fullName().trim();
    String[] names = fullName.split("\\s+", 2);
    user.setFullName(fullName); user.setFirstName(names[0]); user.setLastName(names.length > 1 ? names[1] : "");
    user.setEmail(update.email().trim().toLowerCase()); user.setPhone(phone);
    return profile(s);
  }

  @Transactional
  public void changePassword(String username, PasswordChange request) {
    User user = users.findByUsername(username).orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Student account not found"));
    if (!passwordEncoder.matches(request.currentPassword(), user.getPassword()))
      throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
    if (request.newPassword().equals(request.currentPassword()))
      throw new ApiException(HttpStatus.BAD_REQUEST, "Choose a new password different from your current password");
    if (!request.newPassword().equals(request.confirmPassword()))
      throw new ApiException(HttpStatus.BAD_REQUEST, "New password and confirmation do not match");
    user.setPassword(passwordEncoder.encode(request.newPassword()));
  }

  public List<SubjectAttendance> subjects(String username, LocalDate from, LocalDate to) {
    validateRange(from, to);
    Student s = student(username);
    List<AttendanceRecord> ownRecords = records.findForStudent(s.getId(), from == null ? LocalDate.of(2000, 1, 1) : from, to == null ? LocalDate.of(2100, 12, 31) : to);
    return subjects.findByCourseIdOrderByNameAsc(s.getCourse().getId()).stream().map(subject -> {
      List<AttendanceRecord> matched = ownRecords.stream().filter(r -> r.getSheet().getSubject().getId().equals(subject.getId())).toList();
      long present = matched.stream().filter(r -> r.getStatus() == AttendanceStatus.PRESENT).count();
      long late = matched.stream().filter(r -> r.getStatus() == AttendanceStatus.LATE).count();
      long absent = matched.stream().filter(r -> r.getStatus() == AttendanceStatus.ABSENT).count();
      TeacherAssignment assignment = assignments.findByClassRoomIdAndSubjectId(s.getClassRoom().getId(), subject.getId()).orElse(null);
      String teacher = matched.isEmpty() ? assignment == null ? null : assignment.getTeacher().getUser().getFullName()
          : matched.get(0).getSheet().getTeacher().getUser().getFullName();
      Stat stat = calculator.calc(present, late, absent);
      return new SubjectAttendance(subject.getId(), subject.getName(), subject.getCode(), subject.getCourse().getName(), teacher, stat, attendanceThreshold, stat.total() > 0 && stat.percentage() < attendanceThreshold);
    }).toList();
  }

  public List<SubjectHistoryItem> subjectHistory(String username, Long subjectId, LocalDate from, LocalDate to) {
    validateRange(from, to);
    Student s = student(username);
    Subject subject = subjects.findById(subjectId).filter(sub -> sub.getCourse().getId().equals(s.getCourse().getId()))
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Subject not found for this student"));
    return records.findForStudent(s.getId(), from == null ? LocalDate.of(2000, 1, 1) : from, to == null ? LocalDate.of(2100, 12, 31) : to).stream()
        .filter(r -> r.getSheet().getSubject().getId().equals(subject.getId()))
        .map(r -> new SubjectHistoryItem(r.getSheet().getAttendanceDate(), r.getSheet().getSessionNo(), r.getStatus().name(), r.getSheet().getTeacher().getUser().getFullName())).toList();
  }

  public List<ScheduleItem> schedule(String username) {
    return schedules.findByAssignmentClassRoomIdOrderByDayOfWeekAscStartTimeAsc(student(username).getClassRoom().getId()).stream()
        .map(StudentPortalService::scheduleItem).toList();
  }

  public static ScheduleItem scheduleItem(ScheduleEntry e) {
    TeacherAssignment a = e.getAssignment();
    return new ScheduleItem(e.getId(), e.getDayOfWeek(), e.getStartTime(), e.getEndTime(), a.getSubject().getName(), a.getSubject().getCode(),
        a.getClassRoom().getName() + "-" + a.getClassRoom().getSection(), a.getTeacher().getUser().getFullName(), e.getLocation());
  }

  private void validateRange(LocalDate from, LocalDate to) {
    if (from != null && to != null && from.isAfter(to)) throw new ApiException(HttpStatus.BAD_REQUEST, "Start date must be on or before end date");
  }
}

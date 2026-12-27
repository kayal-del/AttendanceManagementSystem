package com.college.attendance.web;

import com.college.attendance.dto.Dto.*;
import com.college.attendance.model.AuditLog;
import com.college.attendance.service.AttendanceService;
import com.college.attendance.service.AttendanceDashboardService;
import com.college.attendance.service.TeacherPortalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/teacher")
@RequiredArgsConstructor
public class TeacherController {
  private final AttendanceService service;
  private final AttendanceDashboardService dashboard;
  private final TeacherPortalService portal;

  @GetMapping("/dashboard")
  public DashboardData dashboard(Authentication a) { return dashboard.teacher(a.getName()); }

  @GetMapping("/assignments")
  public List<AssignView> assignments(Authentication a) { return service.myAssignments(a.getName()); }

  @GetMapping("/classes")
  public List<TeacherClassView> classes(Authentication a) { return service.myClasses(a.getName()); }

  @GetMapping("/students")
  public PageResult<TeacherStudentView> students(Authentication a, @RequestParam(required = false) Long classId,
      @RequestParam(required = false) Long subjectId, @RequestParam(required = false) String q,
      @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "10") int size) {
    return service.students(a.getName(), classId, subjectId, q, page, size);
  }

  @GetMapping("/schedule")
  public List<ScheduleItem> schedule(Authentication a) { return portal.schedule(a.getName()); }

  @GetMapping("/profile")
  public TeacherProfileView profile(Authentication a) { return portal.profile(a.getName()); }

  @PutMapping("/profile")
  public TeacherProfileView updateProfile(Authentication a, @Valid @RequestBody TeacherProfileUpdate request) {
    return portal.updateProfile(a.getName(), request);
  }

  @PostMapping("/change-password")
  public ResponseEntity<Void> changePassword(Authentication a, @Valid @RequestBody PasswordChange request) {
    portal.changePassword(a.getName(), request);
    return ResponseEntity.noContent().build();
  }

  @GetMapping("/records")
  public PageResult<TeacherRecordRow> records(Authentication a,
      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
      @RequestParam(required = false) Long classId, @RequestParam(required = false) Long subjectId,
      @RequestParam(required = false) String q,
      @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "10") int size) {
    return service.records(a.getName(), from, to, classId, subjectId, q, page, size);
  }

  @GetMapping("/records/{sheetId}")
  public TeacherRecordDetail record(Authentication a, @PathVariable Long sheetId) { return service.recordDetail(a.getName(), sheetId); }

  @GetMapping("/reports")
  public TeacherReportData report(Authentication a,
      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
      @RequestParam(required = false) Long classId, @RequestParam(required = false) Long subjectId,
      @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "10") int size) {
    return service.report(a.getName(), from, to, classId, subjectId, page, size);
  }

  @GetMapping("/classes/{classId}/students")
  public List<StudentLite> students(Authentication a, @PathVariable Long classId) { return service.classStudents(a.getName(), classId); }

  @GetMapping("/attendance")
  public ResponseEntity<SheetView> find(Authentication a, @RequestParam Long classId, @RequestParam Long subjectId,
                                        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date, @RequestParam Integer sessionNo) {
    return service.find(a.getName(), classId, subjectId, date, sessionNo).map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.noContent().build());
  }

  @PostMapping("/attendance")
  public SheetView mark(Authentication a, @Valid @RequestBody MarkReq r) { return service.submit(a.getName(), r); }

  @PutMapping("/attendance/{sheetId}")
  public SheetView edit(Authentication a, @PathVariable Long sheetId, @Valid @RequestBody EditReq r) { return service.edit(a.getName(), sheetId, r); }

  @GetMapping("/attendance/{sheetId}/audit")
  public List<AuditLog> audit(Authentication a, @PathVariable Long sheetId) { return service.auditTrail(a.getName(), sheetId); }
}

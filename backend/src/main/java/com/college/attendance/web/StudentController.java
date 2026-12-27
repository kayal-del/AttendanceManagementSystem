package com.college.attendance.web;

import com.college.attendance.dto.Dto.*;
import com.college.attendance.service.StudentAttendanceService;
import com.college.attendance.service.StudentPortalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/student")
@RequiredArgsConstructor
public class StudentController {
  private final StudentAttendanceService service;
  private final StudentPortalService portal;
  private static final String ISO = "yyyy-MM-dd";

  @GetMapping("/profile")
  public StudentProfile profile(Authentication a) { return portal.profile(a.getName()); }

  @PutMapping("/profile")
  public StudentProfile updateProfile(Authentication a, @Valid @RequestBody StudentProfileUpdate request) { return portal.updateProfile(a.getName(), request); }

  @PostMapping("/change-password")
  public ResponseEntity<Void> changePassword(Authentication a, @Valid @RequestBody PasswordChange request) {
    portal.changePassword(a.getName(), request); return ResponseEntity.noContent().build();
  }

  @GetMapping("/subjects")
  public List<SubjectAttendance> subjects(Authentication a, @RequestParam(required = false) @DateTimeFormat(pattern = ISO) LocalDate from,
                                          @RequestParam(required = false) @DateTimeFormat(pattern = ISO) LocalDate to) { return portal.subjects(a.getName(), from, to); }

  @GetMapping("/subjects/{subjectId}/history")
  public List<SubjectHistoryItem> subjectHistory(Authentication a, @PathVariable Long subjectId,
      @RequestParam(required = false) @DateTimeFormat(pattern = ISO) LocalDate from,
      @RequestParam(required = false) @DateTimeFormat(pattern = ISO) LocalDate to) { return portal.subjectHistory(a.getName(), subjectId, from, to); }

  @GetMapping("/schedule")
  public List<ScheduleItem> schedule(Authentication a) { return portal.schedule(a.getName()); }

  @GetMapping("/summary")
  public Summary summary(Authentication a, @RequestParam(required = false) @DateTimeFormat(pattern = ISO) LocalDate from,
                         @RequestParam(required = false) @DateTimeFormat(pattern = ISO) LocalDate to,
                         @RequestParam(required = false) Long subjectId) { return service.summary(a.getName(), from, to, subjectId); }

  @GetMapping("/history")
  public List<HistoryItem> history(Authentication a, @RequestParam(required = false) @DateTimeFormat(pattern = ISO) LocalDate from,
                                   @RequestParam(required = false) @DateTimeFormat(pattern = ISO) LocalDate to,
                                   @RequestParam(required = false) Long subjectId) { return service.history(a.getName(), from, to, subjectId); }

  @GetMapping("/report.csv")
  public ResponseEntity<byte[]> csv(Authentication a, @RequestParam(required = false) @DateTimeFormat(pattern = ISO) LocalDate from,
                                    @RequestParam(required = false) @DateTimeFormat(pattern = ISO) LocalDate to,
                                    @RequestParam(required = false) Long subjectId) {
    return ResponseEntity.ok()
        .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=attendance-report.csv")
        .contentType(MediaType.parseMediaType("text/csv"))
        .body(service.csv(a.getName(), from, to, subjectId));
  }
}

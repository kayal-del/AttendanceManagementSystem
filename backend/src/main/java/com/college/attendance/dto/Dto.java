package com.college.attendance.dto;

import com.college.attendance.model.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public class Dto {
  // auth
  public record LoginReq(@NotBlank String username, @NotBlank String password, Role role) {}
  public record LoginRes(String token, String username, String fullName, Role role) {}
  public record SignupReq(@NotBlank(message = "First name is required")
                          @Pattern(regexp = "[\\p{L}][\\p{L}\\p{M} '\u2019-]*", message = "First name may contain letters, spaces, apostrophes, or hyphens") String firstName,
                          @NotBlank(message = "Last name is required")
                          @Pattern(regexp = "[\\p{L}][\\p{L}\\p{M} '\u2019-]*", message = "Last name may contain letters, spaces, apostrophes, or hyphens") String lastName,
                          @NotBlank(message = "Gmail address is required") @Email(message = "Enter a valid Gmail address") String email,
                          @NotBlank(message = "Phone number is required")
                          @Pattern(regexp = "[6-9][0-9]{9}", message = "Phone number must be 10 digits and start with 6, 7, 8, or 9") String phone,
                          @NotNull Role role,
                          @NotBlank(message = "Password is required") @Size(min = 6, message = "Password must be at least 6 characters")
                          @Pattern(regexp = "(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{6,}", message = "Password must include an uppercase letter, a lowercase letter, a digit, and a symbol") String password,
                          @NotBlank(message = "Confirm password is required") String confirmPassword, String department,
                          @Min(1) @Max(8) Integer semester) {}
  public record SignupRes(String token, String username, String fullName, Role role, String generatedId) {}
  public record PendingUserView(Long id, String fullName, String email, String phone, Role role,
                                String department, String generatedId, ApprovalStatus approvalStatus) {}

  // admin requests
  public record NameReq(@NotBlank String name) {}
  public record CourseReq(@NotBlank String name, @NotNull Long departmentId) {}
  public record SubjectReq(@NotBlank String name, @NotBlank String code, @NotNull Long courseId) {}
  public record ClassReq(@NotBlank String name, @NotBlank String section, @NotNull Long courseId) {}
  public record StudentReq(@NotBlank String username, @NotBlank @Size(min = 6) String password, @NotBlank String fullName,
                           String email, @NotBlank String rollNo, @NotNull Long courseId, @NotNull Long classId) {}
  public record StudentUpdateReq(@NotBlank String fullName, String email, @NotNull Long courseId, @NotNull Long classId) {}
  public record TeacherReq(@NotBlank String username, @NotBlank @Size(min = 6) String password, @NotBlank String fullName,
                           String email, @NotNull Long departmentId) {}
  public record TeacherUpdateReq(@NotBlank String fullName, String email, @NotNull Long departmentId) {}
  public record AssignReq(@NotNull Long teacherId, @NotNull Long subjectId, @NotNull Long classId) {}

  // admin views
  public record StudentView(Long id, Long userId, String username, String fullName, String email, String rollNo, Long courseId, String course, Long classId, String className, boolean active, ApprovalStatus approvalStatus) {}
  public record TeacherView(Long id, Long userId, String username, String fullName, String email, Long departmentId, String department, boolean active, ApprovalStatus approvalStatus) {}
  public record AssignView(Long id, Long teacherId, String teacher, Long subjectId, String subject, Long classId, String className) {}

  // attendance marking
  public record Entry(@NotNull Long studentId, @NotNull AttendanceStatus status) {}
  public record MarkReq(@NotNull Long classId, @NotNull Long subjectId, @NotNull LocalDate date,
                        @NotNull @Min(1) Integer sessionNo, @NotEmpty List<@Valid Entry> entries) {}
  public record EditReq(@NotEmpty List<@Valid Entry> entries) {}
  public record SheetView(Long sheetId, Long classId, Long subjectId, LocalDate date, Integer sessionNo, List<Entry> entries) {}
  public record StudentLite(Long id, String rollNo, String fullName) {}

  // student reports
  public record Stat(long total, long present, long late, long absent, double percentage) {}
  public record SubjectStat(String subject, Stat stat, boolean low) {}
  public record MonthStat(String month, Stat stat) {}
  public record Summary(Stat overall, List<SubjectStat> subjects, List<MonthStat> monthly, boolean warning, String message, double threshold) {}
  public record HistoryItem(LocalDate date, int sessionNo, String subject, AttendanceStatus status) {}
  public record DashboardTrend(LocalDate date, long present, long late, long absent) {}
  public record DashboardSubject(String subject, String className, long total, long attended, double percentage) {}
  public record DashboardRecent(LocalDate date, String subject, String className, AttendanceStatus status) {}
  public record DashboardData(List<DashboardTrend> trend, List<DashboardSubject> subjects, List<DashboardRecent> recent) {}
  public record StudentProfile(String fullName, String email, String phone, String rollNo, Integer semester,
                               String course, String department, String className, String section, boolean active) {}
  public record StudentProfileUpdate(@NotBlank @Size(max = 120) String fullName, @NotBlank @Email @Size(max = 254) String email,
                                     @Pattern(regexp = "^$|[6-9][0-9]{9}") String phone) {}
  public record PasswordChange(@NotBlank String currentPassword, @NotBlank @Size(min = 8, max = 72) String newPassword,
                               @NotBlank String confirmPassword) {}
  public record SubjectAttendance(Long subjectId, String subject, String code, String course, String teacher, Stat stat, double threshold, boolean low) {}
  public record SubjectHistoryItem(LocalDate date, int sessionNo, String status, String teacher) {}
  public record ScheduleRequest(@NotNull Long assignmentId, @NotNull @Min(1) @Max(7) Integer dayOfWeek,
                                @NotNull LocalTime startTime, @NotNull LocalTime endTime, @Size(max = 100) String location) {}
  public record ScheduleItem(Long id, Integer dayOfWeek, LocalTime startTime, LocalTime endTime,
                             String subject, String code, String className, String teacher, String location) {}

  // Teacher portal views; teacher identity is always supplied by the authenticated principal.
  public record TeacherProfileView(String fullName, String email, String phone, String employeeId,
                                   String department, boolean active) {}
  public record TeacherProfileUpdate(@NotBlank @Size(max = 120) String fullName,
                                     @NotBlank @Email @Size(max = 254) String email,
                                     @Pattern(regexp = "^$|[6-9][0-9]{9}") String phone) {}
  public record TeacherClassView(Long assignmentId, Long classId, String className, Long subjectId,
                                 String subject, String code, long studentCount, long sessions,
                                 double attendancePercentage) {}
  public record TeacherStudentView(Long id, String rollNo, String fullName, String email, String phone,
                                   boolean active, Long classId, String className, double attendancePercentage) {}
  public record TeacherRecordRow(Long sheetId, LocalDate date, Long classId, String className,
                                 Long subjectId, String subject, String code, Integer sessionNo,
                                 long totalStudents, long present, long absent, double attendancePercentage) {}
  public record TeacherStudentAttendance(Long studentId, String rollNo, String fullName,
                                        AttendanceStatus status, java.time.LocalDateTime markedAt) {}
  public record TeacherRecordDetail(TeacherRecordRow record, List<TeacherStudentAttendance> students) {}
  public record PageResult<T>(List<T> items, int page, int size, long totalItems, int totalPages) {}
  public record TeacherSubjectReport(Long subjectId, String subject, String code, long sessions,
                                     long totalStudents, long present, long absent, double attendancePercentage) {}
  public record TeacherReportData(long totalSessions, long totalStudents, long present, long absent,
                                  double attendancePercentage, List<DashboardTrend> trend,
                                  List<TeacherSubjectReport> subjects, PageResult<TeacherRecordRow> records) {}

  public record AdminAttendanceRow(Long sheetId, LocalDate date, Integer sessionNo, Long classId, String className,
                                   Long subjectId, String subject, Long teacherId, String teacher,
                                   long totalStudents, long present, long late, long absent, double attendancePercentage) {}
  public record AdminStudentAttendance(Long studentId, String rollNo, String fullName, AttendanceStatus status) {}
  public record AdminAttendanceDetail(AdminAttendanceRow record, List<AdminStudentAttendance> students) {}
  public record AdminReportData(long totalSessions, long totalStudents, long present, long absent,
                                double attendancePercentage, List<DashboardTrend> trend,
                                List<DashboardSubject> subjects, PageResult<AdminAttendanceRow> records) {}
  public record AdminProfile(String fullName, String email, String phone) {}
  public record AdminProfileUpdate(@NotBlank @Size(max = 120) String fullName, @NotBlank @Email @Size(max = 254) String email,
                                   @Pattern(regexp = "^$|[6-9][0-9]{9}") String phone) {}
}

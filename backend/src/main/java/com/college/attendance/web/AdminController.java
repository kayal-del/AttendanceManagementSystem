package com.college.attendance.web;

import com.college.attendance.dto.Dto.*;
import com.college.attendance.model.*;
import com.college.attendance.repo.*;
import com.college.attendance.service.ApiException;
import com.college.attendance.service.AttendanceDashboardService;
import com.college.attendance.service.StudentPortalService;
import com.college.attendance.service.AdminAttendanceService;
import com.college.attendance.service.AdminPortalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Transactional
public class AdminController {
  private final UserRepository users;
  private final DepartmentRepository depts;
  private final CourseRepository courses;
  private final SubjectRepository subjects;
  private final ClassRoomRepository classes;
  private final StudentRepository students;
  private final TeacherRepository teachers;
  private final TeacherAssignmentRepository assigns;
  private final PasswordEncoder encoder;
  private final AttendanceDashboardService dashboard;
  private final ScheduleEntryRepository schedules;
  private final TeacherAssignmentRepository teacherAssignments;
  private final AdminAttendanceService attendance;
  private final AdminPortalService portal;

  private <T> T find(JpaRepository<T, Long> repo, Long id, String what) {
    return repo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, what + " not found"));
  }

  private User newUser(String username, String pw, String fullName, String email, Role role) {
    if (users.existsByUsername(username)) throw new ApiException(HttpStatus.CONFLICT, "Username already exists");
    User u = new User();
    u.setUsername(username); u.setPassword(encoder.encode(pw)); u.setFullName(fullName); u.setEmail(email); u.setRole(role);
    return users.save(u);
  }

  @GetMapping("/pending-users")
  public List<PendingUserView> pendingUsers() {
    return users.findByApprovalStatusAndRoleInOrderByIdAsc(ApprovalStatus.PENDING, List.of(Role.STUDENT, Role.TEACHER))
        .stream().map(this::pendingView).toList();
  }

  private PendingUserView pendingView(User user) {
    String department = null;
    String generatedId = null;
    if (user.getRole() == Role.STUDENT) {
      Student student = students.findByUserUsername(user.getUsername()).orElse(null);
      if (student != null) {
        department = student.getCourse().getDepartment().getName();
        generatedId = student.getRollNo();
      }
    } else if (user.getRole() == Role.TEACHER) {
      Teacher teacher = teachers.findByUserUsername(user.getUsername()).orElse(null);
      if (teacher != null) {
        department = teacher.getDepartment().getName();
        generatedId = teacher.getEmployeeId();
      }
    }
    return new PendingUserView(user.getId(), user.getFullName(), user.getEmail(), user.getPhone(), user.getRole(),
        department, generatedId, user.getApprovalStatus());
  }

  @PatchMapping("/users/{id}/approve")
  public PendingUserView approveUser(@PathVariable Long id) { return updateApproval(id, ApprovalStatus.APPROVED); }

  @PatchMapping("/users/{id}/reject")
  public PendingUserView rejectUser(@PathVariable Long id) { return updateApproval(id, ApprovalStatus.REJECTED); }

  private PendingUserView updateApproval(Long id, ApprovalStatus status) {
    User user = find(users, id, "User");
    if (user.getRole() != Role.STUDENT && user.getRole() != Role.TEACHER)
      throw new ApiException(HttpStatus.BAD_REQUEST, "Only student and teacher accounts can be approved or rejected");
    if (user.getApprovalStatus() != ApprovalStatus.PENDING)
      throw new ApiException(HttpStatus.CONFLICT, "Only pending accounts can be approved or rejected");
    user.setApprovalStatus(status);
    user.setActive(status == ApprovalStatus.APPROVED);
    return pendingView(user);
  }

  // ---------- stats ----------
  @GetMapping("/stats")
  public Map<String, Long> stats() {
    return Map.of("students", students.count(), "teachers", teachers.count(), "classes", classes.count(),
        "courses", courses.count(), "departments", depts.count(), "subjects", subjects.count());
  }

  @GetMapping("/attendance-dashboard")
  public DashboardData attendanceDashboard() { return dashboard.admin(); }

  @GetMapping("/attendance-records")
  public PageResult<AdminAttendanceRow> attendanceRecords(
      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
      @RequestParam(required = false) Long classId, @RequestParam(required = false) Long subjectId,
      @RequestParam(required = false) Long teacherId, @RequestParam(required = false) String q,
      @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "10") int size) {
    return attendance.records(from, to, classId, subjectId, teacherId, q, page, size);
  }

  @GetMapping("/attendance-records/{sheetId}")
  public AdminAttendanceDetail attendanceRecord(@PathVariable Long sheetId) { return attendance.detail(sheetId); }

  @GetMapping("/reports")
  public AdminReportData reports(
      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
      @RequestParam(required = false) Long classId, @RequestParam(required = false) Long subjectId,
      @RequestParam(required = false) Long teacherId,
      @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "5") int size) {
    return attendance.report(from, to, classId, subjectId, teacherId, page, size);
  }

  @GetMapping("/profile")
  public AdminProfile profile(Authentication authentication) { return portal.profile(authentication.getName()); }

  @PutMapping("/profile")
  public AdminProfile updateProfile(Authentication authentication, @Valid @RequestBody AdminProfileUpdate update) {
    return portal.update(authentication.getName(), update);
  }

  @PostMapping("/change-password")
  public ResponseEntity<Void> changePassword(Authentication authentication, @Valid @RequestBody PasswordChange request) {
    portal.changePassword(authentication.getName(), request);
    return ResponseEntity.noContent().build();
  }

  @GetMapping("/schedule")
  public List<ScheduleItem> schedule() { return schedules.findAllByOrderByDayOfWeekAscStartTimeAsc().stream().map(StudentPortalService::scheduleItem).toList(); }

  @PostMapping("/schedule")
  public ScheduleItem addSchedule(@Valid @RequestBody ScheduleRequest request) { return saveSchedule(null, request); }

  @PutMapping("/schedule/{id}")
  public ScheduleItem updateSchedule(@PathVariable Long id, @Valid @RequestBody ScheduleRequest request) { return saveSchedule(id, request); }

  @DeleteMapping("/schedule/{id}")
  public void deleteSchedule(@PathVariable Long id) { schedules.delete(find(schedules, id, "Schedule entry")); }

  private ScheduleItem saveSchedule(Long id, ScheduleRequest request) {
    if (!request.endTime().isAfter(request.startTime())) throw new ApiException(HttpStatus.BAD_REQUEST, "End time must be after start time");
    TeacherAssignment assignment = find(teacherAssignments, request.assignmentId(), "Teacher assignment");
    ScheduleEntry entry = id == null ? new ScheduleEntry() : find(schedules, id, "Schedule entry");
    boolean conflict = schedules.findAll().stream().filter(other -> !other.getId().equals(entry.getId()))
        .filter(other -> other.getDayOfWeek().equals(request.dayOfWeek()))
        .filter(other -> other.getAssignment().getClassRoom().getId().equals(assignment.getClassRoom().getId())
            || other.getAssignment().getTeacher().getId().equals(assignment.getTeacher().getId()))
        .anyMatch(other -> request.startTime().isBefore(other.getEndTime()) && request.endTime().isAfter(other.getStartTime()));
    if (conflict) throw new ApiException(HttpStatus.CONFLICT, "This class or teacher already has a session during that time");
    entry.setAssignment(assignment); entry.setDayOfWeek(request.dayOfWeek()); entry.setStartTime(request.startTime());
    entry.setEndTime(request.endTime()); entry.setLocation(request.location() == null || request.location().isBlank() ? null : request.location().trim());
    return StudentPortalService.scheduleItem(schedules.save(entry));
  }

  // ---------- departments / courses / subjects / classes ----------
  @GetMapping("/departments") public List<Department> departments() { return depts.findAll(); }

  @PostMapping("/departments")
  public Department addDepartment(@Valid @RequestBody NameReq r) {
    if (depts.existsByName(r.name())) throw new ApiException(HttpStatus.CONFLICT, "Department already exists");
    Department d = new Department(); d.setName(r.name()); return depts.save(d);
  }

  @PutMapping("/departments/{id}")
  public Department updateDepartment(@PathVariable Long id, @Valid @RequestBody NameReq request) {
    Department department = find(depts, id, "Department");
    depts.findByNameIgnoreCase(request.name().trim()).filter(other -> !other.getId().equals(id))
        .ifPresent(other -> { throw new ApiException(HttpStatus.CONFLICT, "Department already exists"); });
    department.setName(request.name().trim());
    return department;
  }

  @DeleteMapping("/departments/{id}") public void deleteDepartment(@PathVariable Long id) { depts.delete(find(depts, id, "Department")); }

  @GetMapping("/courses") public List<Course> courses() { return courses.findAll(); }

  @PostMapping("/courses")
  public Course addCourse(@Valid @RequestBody CourseReq r) {
    Course c = new Course(); c.setName(r.name()); c.setDepartment(find(depts, r.departmentId(), "Department")); return courses.save(c);
  }

  @PutMapping("/courses/{id}")
  public Course updateCourse(@PathVariable Long id, @Valid @RequestBody CourseReq request) {
    Course course = find(courses, id, "Course");
    course.setName(request.name().trim()); course.setDepartment(find(depts, request.departmentId(), "Department"));
    return course;
  }

  @DeleteMapping("/courses/{id}") public void deleteCourse(@PathVariable Long id) { courses.delete(find(courses, id, "Course")); }

  @GetMapping("/subjects") public List<Subject> subjects() { return subjects.findAll(); }

  @PostMapping("/subjects")
  public Subject addSubject(@Valid @RequestBody SubjectReq r) {
    Subject s = new Subject(); s.setName(r.name()); s.setCode(r.code()); s.setCourse(find(courses, r.courseId(), "Course")); return subjects.save(s);
  }

  @PutMapping("/subjects/{id}")
  public Subject updateSubject(@PathVariable Long id, @Valid @RequestBody SubjectReq request) {
    Subject subject = find(subjects, id, "Subject");
    subject.setName(request.name().trim()); subject.setCode(request.code().trim()); subject.setCourse(find(courses, request.courseId(), "Course"));
    return subject;
  }

  @DeleteMapping("/subjects/{id}") public void deleteSubject(@PathVariable Long id) { subjects.delete(find(subjects, id, "Subject")); }

  @GetMapping("/classes") public List<ClassRoom> classes() { return classes.findAll(); }

  @PostMapping("/classes")
  public ClassRoom addClass(@Valid @RequestBody ClassReq r) {
    ClassRoom c = new ClassRoom(); c.setName(r.name()); c.setSection(r.section()); c.setCourse(find(courses, r.courseId(), "Course")); return classes.save(c);
  }

  @PutMapping("/classes/{id}")
  public ClassRoom updateClass(@PathVariable Long id, @Valid @RequestBody ClassReq request) {
    ClassRoom room = find(classes, id, "Class");
    room.setName(request.name().trim()); room.setSection(request.section().trim()); room.setCourse(find(courses, request.courseId(), "Course"));
    return room;
  }

  @DeleteMapping("/classes/{id}") public void deleteClass(@PathVariable Long id) { classes.delete(find(classes, id, "Class")); }

  // ---------- students ----------
  private StudentView view(Student s) {
    return new StudentView(s.getId(), s.getUser().getId(), s.getUser().getUsername(), s.getUser().getFullName(), s.getUser().getEmail(), s.getRollNo(),
        s.getCourse().getId(), s.getCourse().getName(), s.getClassRoom().getId(), s.getClassRoom().getName() + "-" + s.getClassRoom().getSection(),
        s.getUser().isActive(), s.getUser().getApprovalStatus());
  }

  private void checkClassCourse(ClassRoom c, Course course) {
    if (!c.getCourse().getId().equals(course.getId())) throw new ApiException(HttpStatus.BAD_REQUEST, "Class does not belong to the selected course");
  }

  @GetMapping("/students") public List<StudentView> students() { return students.findAll().stream().map(this::view).toList(); }

  @PostMapping("/students")
  public StudentView addStudent(@Valid @RequestBody StudentReq r) {
    if (students.existsByRollNo(r.rollNo())) throw new ApiException(HttpStatus.CONFLICT, "Roll number already exists");
    Course course = find(courses, r.courseId(), "Course");
    ClassRoom cls = find(classes, r.classId(), "Class");
    checkClassCourse(cls, course);
    Student s = new Student();
    s.setUser(newUser(r.username(), r.password(), r.fullName(), r.email(), Role.STUDENT));
    s.setRollNo(r.rollNo()); s.setCourse(course); s.setClassRoom(cls);
    return view(students.save(s));
  }

  @PutMapping("/students/{id}")
  public StudentView updateStudent(@PathVariable Long id, @Valid @RequestBody StudentUpdateReq r) {
    Student s = find(students, id, "Student");
    Course course = find(courses, r.courseId(), "Course");
    ClassRoom cls = find(classes, r.classId(), "Class");
    checkClassCourse(cls, course);
    s.getUser().setFullName(r.fullName()); s.getUser().setEmail(r.email()); s.setCourse(course); s.setClassRoom(cls);
    return view(s);
  }

  @PatchMapping("/students/{id}/active")
  public StudentView setStudentActive(@PathVariable Long id, @RequestParam boolean value) {
    Student s = find(students, id, "Student");
    if (value && s.getUser().getApprovalStatus() != ApprovalStatus.APPROVED)
      throw new ApiException(HttpStatus.CONFLICT, "Approve this account before activating it");
    s.getUser().setActive(value);
    return view(s);
  }

  // ---------- teachers ----------
  private TeacherView view(Teacher t) {
    return new TeacherView(t.getId(), t.getUser().getId(), t.getUser().getUsername(), t.getUser().getFullName(), t.getUser().getEmail(),
        t.getDepartment().getId(), t.getDepartment().getName(), t.getUser().isActive(), t.getUser().getApprovalStatus());
  }

  @GetMapping("/teachers") public List<TeacherView> teachers() { return teachers.findAll().stream().map(this::view).toList(); }

  @PostMapping("/teachers")
  public TeacherView addTeacher(@Valid @RequestBody TeacherReq r) {
    Teacher t = new Teacher();
    t.setUser(newUser(r.username(), r.password(), r.fullName(), r.email(), Role.TEACHER));
    t.setDepartment(find(depts, r.departmentId(), "Department"));
    t.setEmployeeId("ADM" + String.format("%06d", teachers.count() + 1));
    return view(teachers.save(t));
  }

  @PutMapping("/teachers/{id}")
  public TeacherView updateTeacher(@PathVariable Long id, @Valid @RequestBody TeacherUpdateReq r) {
    Teacher t = find(teachers, id, "Teacher");
    t.getUser().setFullName(r.fullName()); t.getUser().setEmail(r.email()); t.setDepartment(find(depts, r.departmentId(), "Department"));
    return view(t);
  }

  @PatchMapping("/teachers/{id}/active")
  public TeacherView setTeacherActive(@PathVariable Long id, @RequestParam boolean value) {
    Teacher t = find(teachers, id, "Teacher");
    if (value && t.getUser().getApprovalStatus() != ApprovalStatus.APPROVED)
      throw new ApiException(HttpStatus.CONFLICT, "Approve this account before activating it");
    t.getUser().setActive(value);
    return view(t);
  }

  // ---------- teacher <-> subject <-> class assignment ----------
  private AssignView view(TeacherAssignment a) {
    return new AssignView(a.getId(), a.getTeacher().getId(), a.getTeacher().getUser().getFullName(), a.getSubject().getId(), a.getSubject().getName(),
        a.getClassRoom().getId(), a.getClassRoom().getName() + "-" + a.getClassRoom().getSection());
  }

  @GetMapping("/assignments") public List<AssignView> assignments() { return assigns.findAll().stream().map(this::view).toList(); }

  @PostMapping("/assignments")
  public AssignView assign(@Valid @RequestBody AssignReq r) {
    Teacher t = find(teachers, r.teacherId(), "Teacher");
    Subject s = find(subjects, r.subjectId(), "Subject");
    ClassRoom c = find(classes, r.classId(), "Class");
    if (!s.getCourse().getId().equals(c.getCourse().getId())) throw new ApiException(HttpStatus.BAD_REQUEST, "Subject and class belong to different courses");
    if (assigns.existsByTeacherIdAndSubjectIdAndClassRoomId(t.getId(), s.getId(), c.getId())) throw new ApiException(HttpStatus.CONFLICT, "Already assigned");
    TeacherAssignment a = new TeacherAssignment(); a.setTeacher(t); a.setSubject(s); a.setClassRoom(c);
    return view(assigns.save(a));
  }

  @DeleteMapping("/assignments/{id}")
  public void unassign(@PathVariable Long id) { assigns.delete(find(assigns, id, "Assignment")); }
}

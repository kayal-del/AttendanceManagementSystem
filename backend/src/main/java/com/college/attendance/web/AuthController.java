
package com.college.attendance.web;

import com.college.attendance.dto.Dto.*;
import com.college.attendance.model.*;
import com.college.attendance.repo.*;
import com.college.attendance.security.JwtService;
import com.college.attendance.service.ApiException;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.Year;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final StudentRepository students;
    private final TeacherRepository teachers;
    private final DepartmentRepository departments;
    private final CourseRepository courses;
    private final ClassRoomRepository classes;

    @Value("${app.cookie.secure:false}")
    private boolean cookieSecure;

    @Value("${app.cookie.same-site:Lax}")
    private String cookieSameSite;

    @Value("${app.jwt.expiration-ms:86400000}")
    private long jwtExpirationMs;

    private static final String COOKIE_NAME = "accessToken";

    private static final Map<String, String[]> DEPTS = Map.ofEntries(
        Map.entry("Computer Science", new String[]{"CSE", "Computer Science"}),
        Map.entry("Information Technology", new String[]{"IT", "Information Technology"}),
        Map.entry("Electronics & Communication", new String[]{"ECE", "Electronics & Communication"}),
        Map.entry("Electrical", new String[]{"EEE", "Electrical"}),
        Map.entry("Mechanical", new String[]{"ME", "Mechanical"}),
        Map.entry("Chemical", new String[]{"CHE", "Chemical"}),
        Map.entry("Civil", new String[]{"CIV", "Civil"}),
        Map.entry("Data Science", new String[]{"DS", "Data Science"}),
        Map.entry("Internet of Things", new String[]{"IOT", "Internet of Things"}),
        Map.entry("Cyber Security", new String[]{"CYB", "Cyber Security"}),
        Map.entry("AI & ML", new String[]{"AIM", "AI & ML"}),
        Map.entry("Biotechnology", new String[]{"BIO", "Biotechnology"}),
        Map.entry("Aerospace", new String[]{"AER", "Aerospace"}),
        Map.entry("Robotics", new String[]{"ROB", "Robotics"})
    );

    // =========================
    // LOGIN
    // =========================

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(
            @Valid @RequestBody LoginReq r,
            HttpServletResponse response
    ) {

        User u = users.findByUsername(r.username())
            .or(() -> users.findByEmailIgnoreCase(r.username()))
            .orElseThrow(() ->
                new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid credentials"
                )
            );

        boolean bad =
            !encoder.matches(r.password(), u.getPassword())
            || (r.role() != null && r.role() != u.getRole());

        if (bad) {
            throw new ApiException(
                HttpStatus.UNAUTHORIZED,
                "Invalid credentials"
            );
        }

        if (u.getRole() != Role.ADMIN
                && u.getApprovalStatus() == ApprovalStatus.PENDING) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "Your account is pending admin approval."
            );
        }

        if (u.getRole() != Role.ADMIN
                && u.getApprovalStatus() == ApprovalStatus.REJECTED) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "Your account registration has been rejected. Please contact the administrator."
            );
        }

        if (!u.isActive()) {
            throw new ApiException(
                HttpStatus.UNAUTHORIZED,
                "Invalid credentials"
            );
        }

        String token = jwt.generate(u);

        ResponseCookie cookie = createAuthCookie(
            token,
            Duration.ofMillis(jwtExpirationMs)
        );

        response.addHeader(
            HttpHeaders.SET_COOKIE,
            cookie.toString()
        );

        Map<String, Object> result = new HashMap<>();
        result.put("username", u.getUsername());
        result.put("fullName", u.getFullName());
        result.put("role", u.getRole());

        return ResponseEntity.ok(result);
    }

    // =========================
    // LOGOUT
    // =========================

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            HttpServletResponse response
    ) {

        ResponseCookie cookie = createAuthCookie(
            "",
            Duration.ZERO
        );

        response.addHeader(
            HttpHeaders.SET_COOKIE,
            cookie.toString()
        );

        return ResponseEntity.noContent().build();
    }

    // =========================
    // CURRENT LOGGED-IN USER
    // =========================

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(
            Authentication authentication
    ) {

        if (authentication == null
                || !authentication.isAuthenticated()) {
            throw new ApiException(
                HttpStatus.UNAUTHORIZED,
                "Not authenticated"
            );
        }

        User u = users.findByUsername(authentication.getName())
            .orElseThrow(() ->
                new ApiException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
                )
            );

        if (!u.isActive()) {
            throw new ApiException(
                HttpStatus.UNAUTHORIZED,
                "Account is inactive"
            );
        }

        Map<String, Object> result = new HashMap<>();
        result.put("username", u.getUsername());
        result.put("fullName", u.getFullName());
        result.put("role", u.getRole());

        return ResponseEntity.ok(result);
    }

    // =========================
    // SIGNUP
    // =========================

    @PostMapping("/signup")
    @Transactional
    public SignupRes signup(
            @Valid @RequestBody SignupReq r
    ) {

        if (r.role() == Role.ADMIN) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "Public signup cannot create admin accounts"
            );
        }

        if (!r.password().equals(r.confirmPassword())) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "Passwords do not match"
            );
        }

        String email = r.email().trim().toLowerCase();

        if (!email.endsWith("@gmail.com")) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "Please use a Gmail address"
            );
        }

        String phone = r.phone().trim();

        if (users.existsByPhone(phone)) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "Phone number already exists"
            );
        }

        if (users.existsByUsername(email)
                || users.findByEmailIgnoreCase(email).isPresent()) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "An account with this Gmail already exists"
            );
        }

        String generatedId = null;
        Department department = null;

        String[] deptInfo = DEPTS.get(r.department());

        if (deptInfo == null) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "Choose a valid department"
            );
        }

        department = departments.findByNameIgnoreCase(deptInfo[1])
            .orElseGet(() -> {
                Department d = new Department();
                d.setName(deptInfo[1]);
                return departments.save(d);
            });

        if (r.role() == Role.STUDENT
                && (r.semester() == null
                || r.semester() < 1
                || r.semester() > 8)) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "Choose a semester from 1 to 8"
            );
        }

        // Create user
        User u = new User();

        u.setUsername(email);
        u.setEmail(email);
        u.setPhone(phone);

        String firstName = r.firstName().trim();
        String lastName = r.lastName().trim();

        u.setFirstName(firstName);
        u.setLastName(lastName);
        u.setFullName(firstName + " " + lastName);

        u.setPassword(encoder.encode(r.password()));
        u.setRole(r.role());

        boolean requiresApproval =
            r.role() == Role.STUDENT
            || r.role() == Role.TEACHER;

        if (requiresApproval) {
            u.setApprovalStatus(ApprovalStatus.PENDING);
            u.setActive(false);
        }

        u = users.save(u);

        // Student registration
        if (r.role() == Role.STUDENT) {

            Department studentDepartment = department;

            Course course = courses
                .findByDepartmentIdAndNameIgnoreCase(
                    studentDepartment.getId(),
                    studentDepartment.getName()
                )
                .orElseGet(() -> {
                    Course c = new Course();
                    c.setName(studentDepartment.getName());
                    c.setDepartment(studentDepartment);
                    return courses.save(c);
                });

            String className = "Semester " + r.semester();

            ClassRoom classroom = classes
                .findByCourseIdAndNameAndSection(
                    course.getId(),
                    className,
                    "A"
                )
                .orElseGet(() -> {
                    ClassRoom c = new ClassRoom();
                    c.setName(className);
                    c.setSection("A");
                    c.setCourse(course);
                    return classes.save(c);
                });

            long serial =
                students.countByCourseDepartmentId(
                    studentDepartment.getId()
                ) + 1;

            generatedId =
                deptInfoFor(studentDepartment.getName())[0]
                + (Year.now().getValue() % 100)
                + String.format("%04d", serial);

            Student s = new Student();
            s.setUser(u);
            s.setRollNo(generatedId);
            s.setSemester(r.semester());
            s.setCourse(course);
            s.setClassRoom(classroom);

            students.save(s);
        }

        // Teacher registration
        else if (r.role() == Role.TEACHER) {

            Department teacherDepartment = department;

            String code =
                deptInfoFor(teacherDepartment.getName())[0];

            generatedId =
                code
                + (Year.now().getValue() % 100)
                + String.format(
                    "%06d",
                    teachers.countByDepartmentId(
                        teacherDepartment.getId()
                    ) + 1
                );

            Teacher t = new Teacher();
            t.setUser(u);
            t.setDepartment(teacherDepartment);
            t.setEmployeeId(generatedId);

            teachers.save(t);
        }

        return new SignupRes(
            null,
            u.getUsername(),
            u.getFullName(),
            u.getRole(),
            generatedId
        );
    }

    // =========================
    // COOKIE HELPER
    // =========================

    private ResponseCookie createAuthCookie(
            String token,
            Duration maxAge
    ) {

        return ResponseCookie
            .from(COOKIE_NAME, token)
            .httpOnly(true)
            .secure(cookieSecure)
            .sameSite(cookieSameSite)
            .path("/")
            .maxAge(maxAge)
            .build();
    }

    // =========================
    // DEPARTMENT HELPER
    // =========================

    private String[] deptInfoFor(String name) {

        return DEPTS.values()
            .stream()
            .filter(v -> v[1].equals(name))
            .findFirst()
            .orElseThrow();
    }
}


package com.college.attendance.web;

import com.college.attendance.config.SecurityConfig;
import com.college.attendance.model.*;
import com.college.attendance.repo.*;
import com.college.attendance.security.JwtService;
import com.college.attendance.service.AttendanceDashboardService;
import com.college.attendance.service.AdminAttendanceService;
import com.college.attendance.service.AdminPortalService;
import com.college.attendance.dto.Dto.PageResult;

import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AdminController.class)
@Import({SecurityConfig.class, JwtService.class})
class AdminApprovalSecurityTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    JwtService jwt;

    @MockBean
    UserRepository users;

    @MockBean
    DepartmentRepository departments;

    @MockBean
    CourseRepository courses;

    @MockBean
    SubjectRepository subjects;

    @MockBean
    ClassRoomRepository classes;

    @MockBean
    StudentRepository students;

    @MockBean
    TeacherRepository teachers;

    @MockBean
    TeacherAssignmentRepository assignments;

    @MockBean
    ScheduleEntryRepository schedules;

    @MockBean
    AttendanceDashboardService dashboard;

    @MockBean
    PasswordEncoder encoder;

    @MockBean
    AdminAttendanceService attendance;

    @MockBean
    AdminPortalService portal;


    // =========================
    // SETUP
    // =========================

    @BeforeEach
    void configureAdminToken() {

        User admin = user(
            "admin",
            Role.ADMIN,
            ApprovalStatus.APPROVED
        );

        when(users.findByUsername("admin"))
            .thenReturn(Optional.of(admin));

        when(users.findByApprovalStatusAndRoleInOrderByIdAsc(
            eq(ApprovalStatus.PENDING),
            anyList()
        )).thenReturn(List.of());
    }


    // =========================
    // UNAUTHENTICATED ACCESS
    // =========================

    @Test
    void unauthenticatedRequestCannotListPendingUsers()
            throws Exception {

        mvc.perform(get("/api/admin/pending-users"))
            .andExpect(status().isUnauthorized());
    }


    // =========================
    // NON-ADMIN ACCESS
    // =========================

    @Test
    void nonAdminCannotListOrApproveRegistrations()
            throws Exception {

        User student = user(
            "student",
            Role.STUDENT,
            ApprovalStatus.APPROVED
        );

        when(users.findByUsername("student"))
            .thenReturn(Optional.of(student));

        User pending = user(
            "pending",
            Role.TEACHER,
            ApprovalStatus.PENDING
        );

        pending.setId(7L);

        when(users.findById(7L))
            .thenReturn(Optional.of(pending));


        mvc.perform(get("/api/admin/pending-users")
                .cookie(authCookie("student")))
            .andExpect(status().isForbidden());


        mvc.perform(patch("/api/admin/users/7/approve")
                .cookie(authCookie("student")))
            .andExpect(status().isForbidden());


        verify(users, never()).findById(7L);
    }


    // =========================
    // ADMIN CAN APPROVE USER
    // =========================

    @Test
    void adminCanListAndApprovePendingUser()
            throws Exception {

        User pending = user(
            "pending",
            Role.STUDENT,
            ApprovalStatus.PENDING
        );

        pending.setFullName("Pending Student");
        pending.setEmail("pending@gmail.com");
        pending.setPhone("9876543210");
        pending.setId(7L);

        when(users.findByApprovalStatusAndRoleInOrderByIdAsc(
            eq(ApprovalStatus.PENDING),
            anyList()
        )).thenReturn(List.of(pending));

        when(users.findById(7L))
            .thenReturn(Optional.of(pending));

        when(students.findByUserUsername("pending"))
            .thenReturn(Optional.empty());


        mvc.perform(get("/api/admin/pending-users")
                .cookie(authCookie("admin")))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].approvalStatus")
                .value("PENDING"));


        mvc.perform(patch("/api/admin/users/7/approve")
                .cookie(authCookie("admin")))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.approvalStatus")
                .value("APPROVED"));
    }


    // =========================
    // ADMIN CAN REJECT TEACHER
    // ADMIN CANNOT BE TRANSITIONED
    // =========================

    @Test
    void adminCanRejectPendingTeacherAndAdminCannotBeTransitioned()
            throws Exception {

        User pending = user(
            "pending-teacher",
            Role.TEACHER,
            ApprovalStatus.PENDING
        );

        pending.setId(12L);
        pending.setFullName("Pending Teacher");

        when(users.findById(12L))
            .thenReturn(Optional.of(pending));

        when(teachers.findByUserUsername("pending-teacher"))
            .thenReturn(Optional.empty());


        mvc.perform(patch("/api/admin/users/12/reject")
                .cookie(authCookie("admin")))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.approvalStatus")
                .value("REJECTED"));


        User admin = user(
            "other-admin",
            Role.ADMIN,
            ApprovalStatus.PENDING
        );

        admin.setId(13L);

        when(users.findById(13L))
            .thenReturn(Optional.of(admin));


        mvc.perform(patch("/api/admin/users/13/approve")
                .cookie(authCookie("admin")))
            .andExpect(status().isBadRequest());
    }


    // =========================
    // INVALID ID AND TRANSITIONS
    // =========================

    @Test
    void invalidIdAndInvalidTransitionReturnExpectedStatuses()
            throws Exception {

        when(users.findById(99L))
            .thenReturn(Optional.empty());

        User approved = user(
            "approved",
            Role.TEACHER,
            ApprovalStatus.APPROVED
        );

        when(users.findById(8L))
            .thenReturn(Optional.of(approved));


        mvc.perform(patch("/api/admin/users/99/reject")
                .cookie(authCookie("admin")))
            .andExpect(status().isNotFound());


        mvc.perform(patch("/api/admin/users/8/reject")
                .cookie(authCookie("admin")))
            .andExpect(status().isConflict());
    }


    // =========================
    // ATTENDANCE AND REPORT ACCESS
    // =========================

    @Test
    void attendanceRecordAndReportEndpointsRequireAdminAndExposePagedResults()
            throws Exception {

        when(attendance.records(
            null, null, null, null, null, null, 0, 10
        )).thenReturn(
            new PageResult<>(List.of(), 0, 10, 0, 0)
        );


        mvc.perform(get(
                "/api/admin/attendance-records?page=0&size=10"
            ).cookie(authCookie("admin")))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items").isArray())
            .andExpect(jsonPath("$.totalItems").value(0));


        mvc.perform(get("/api/admin/reports")
                .cookie(authCookie("admin")))
            .andExpect(status().isOk());


        mvc.perform(get("/api/admin/reports"))
            .andExpect(status().isUnauthorized());
    }


    // =========================
    // JWT COOKIE HELPER
    // =========================

    private Cookie authCookie(String subject) {

        User user = new User();

        user.setUsername(subject);

        user.setRole(
            subject.equals("admin")
                ? Role.ADMIN
                : Role.STUDENT
        );

        return new Cookie(
            "accessToken",
            jwt.generate(user)
        );
    }


    // =========================
    // USER HELPER
    // =========================

    private User user(
            String username,
            Role role,
            ApprovalStatus status
    ) {

        User user = new User();

        user.setUsername(username);
        user.setRole(role);
        user.setApprovalStatus(status);
        user.setActive(true);

        return user;
    }
}

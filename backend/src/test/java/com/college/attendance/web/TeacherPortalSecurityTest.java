
package com.college.attendance.web;

import com.college.attendance.config.SecurityConfig;
import com.college.attendance.model.ApprovalStatus;
import com.college.attendance.model.Role;
import com.college.attendance.model.User;
import com.college.attendance.repo.UserRepository;
import com.college.attendance.security.JwtService;
import com.college.attendance.service.AttendanceDashboardService;
import com.college.attendance.service.AttendanceService;
import com.college.attendance.service.TeacherPortalService;

import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Optional;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(TeacherController.class)
@Import({SecurityConfig.class, JwtService.class})
class TeacherPortalSecurityTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    JwtService jwt;

    @MockBean
    UserRepository users;

    @MockBean
    AttendanceService service;

    @MockBean
    AttendanceDashboardService dashboard;

    @MockBean
    TeacherPortalService portal;


    // 1. All teacher endpoints require authentication
    @Test
    void teacherEndpointsRequireAuthentication() throws Exception {

        for (String path : new String[]{
                "/api/teacher/dashboard",
                "/api/teacher/classes",
                "/api/teacher/students",
                "/api/teacher/schedule",
                "/api/teacher/profile",
                "/api/teacher/records",
                "/api/teacher/reports"
        }) {

            mvc.perform(get(path))
                    .andExpect(status().isUnauthorized());
        }
    }


    // 2. Student cannot access teacher portal
    @Test
    void nonTeacherCannotAccessTeacherPortal() throws Exception {

        User student = user("student", Role.STUDENT);

        when(users.findByUsername("student"))
                .thenReturn(Optional.of(student));

        mvc.perform(get("/api/teacher/profile")
                        .cookie(authCookie(student)))
                .andExpect(status().isForbidden());
    }


    // 3. Authenticated teacher identity is passed to scoped services
    @Test
    void authenticatedTeacherIdentityIsPassedToScopedServices() throws Exception {

        User teacher = user("teacher@example.test", Role.TEACHER);

        when(users.findByUsername(teacher.getUsername()))
                .thenReturn(Optional.of(teacher));

        Cookie cookie = authCookie(teacher);

        mvc.perform(get("/api/teacher/classes")
                        .cookie(cookie))
                .andExpect(status().isOk());

        mvc.perform(get("/api/teacher/schedule")
                        .cookie(cookie))
                .andExpect(status().isOk());

        mvc.perform(get("/api/teacher/profile")
                        .cookie(cookie))
                .andExpect(status().isOk());

        verify(service).myClasses(teacher.getUsername());

        verify(portal).schedule(teacher.getUsername());

        verify(portal).profile(teacher.getUsername());
    }


    // Generate JWT authentication cookie
    private Cookie authCookie(User user) {

        Cookie cookie = new Cookie(
                "accessToken",
                jwt.generate(user)
        );

        cookie.setHttpOnly(true);
        cookie.setPath("/");

        return cookie;
    }


    // Create test user
    private User user(String username, Role role) {

        User user = new User();

        user.setUsername(username);
        user.setRole(role);
        user.setApprovalStatus(ApprovalStatus.APPROVED);
        user.setActive(true);

        return user;
    }
}

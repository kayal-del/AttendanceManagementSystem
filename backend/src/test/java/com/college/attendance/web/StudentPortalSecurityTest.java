
package com.college.attendance.web;

import com.college.attendance.config.SecurityConfig;
import com.college.attendance.dto.Dto.StudentProfile;
import com.college.attendance.model.*;
import com.college.attendance.repo.*;
import com.college.attendance.security.JwtService;
import com.college.attendance.service.StudentAttendanceService;
import com.college.attendance.service.StudentPortalService;

import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertNotNull;

import static org.springframework.http.MediaType.APPLICATION_JSON;

import static org.mockito.Mockito.*;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest({StudentController.class, AuthController.class})
@Import({SecurityConfig.class, JwtService.class})
class StudentPortalSecurityTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    JwtService jwt;

    @MockBean
    UserRepository users;

    @MockBean
    StudentRepository students;

    @MockBean
    TeacherRepository teachers;

    @MockBean
    DepartmentRepository departments;

    @MockBean
    CourseRepository courses;

    @MockBean
    ClassRoomRepository classes;

    @MockBean
    PasswordEncoder encoder;

    @MockBean
    StudentAttendanceService attendance;

    @MockBean
    StudentPortalService portal;


    @Test
    void profileRequiresStudentAuthentication() throws Exception {

        mvc.perform(get("/api/student/profile"))
                .andExpect(status().isUnauthorized());
    }


    @Test
    void nonStudentCannotReadStudentProfile() throws Exception {

        User teacher = account("teacher", Role.TEACHER);

        when(users.findByUsername("teacher"))
                .thenReturn(Optional.of(teacher));

        mvc.perform(get("/api/student/profile")
                        .cookie(authCookie(teacher)))
                .andExpect(status().isForbidden());

        verifyNoInteractions(portal);
    }


    @Test
    void studentCanReadOnlyTheirAuthenticatedProfileRoute() throws Exception {

        User student = account("student", Role.STUDENT);

        when(users.findByUsername("student"))
                .thenReturn(Optional.of(student));

        when(portal.profile("student"))
                .thenReturn(new StudentProfile(
                        "Avery Student",
                        "avery@example.com",
                        null,
                        "CSE260001",
                        3,
                        "BCA",
                        "Computer Science",
                        "Semester 3",
                        "A",
                        true
                ));

        mvc.perform(get("/api/student/profile")
                        .cookie(authCookie(student)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rollNo").value("CSE260001"))
                .andExpect(jsonPath("$.course").value("BCA"));

        verify(portal).profile("student");
    }


    @Test
    void loginTokenAuthenticatesEveryStudentPortalEndpoint() throws Exception {

        User student = account("student", Role.STUDENT);

        student.setPassword("encoded-password");
        student.setFullName("Avery Student");

        when(users.findByUsername("student"))
                .thenReturn(Optional.of(student));

        when(encoder.matches("correct-password", "encoded-password"))
                .thenReturn(true);

        when(portal.profile("student"))
                .thenReturn(new StudentProfile(
                        "Avery Student",
                        "avery@example.com",
                        null,
                        "CSE260001",
                        3,
                        "BCA",
                        "Computer Science",
                        "Semester 3",
                        "A",
                        true
                ));

        // Login using valid credentials
        MvcResult loginResult = mvc.perform(
                        post("/api/auth/login")
                                .contentType(APPLICATION_JSON)
                                .content(
                                        "{\"username\":\"student\","
                                                + "\"password\":\"correct-password\","
                                                + "\"role\":\"STUDENT\"}"
                                )
                )
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("STUDENT"))
                .andReturn();

        // Extract JWT from accessToken cookie
        Cookie loginCookie = loginResult.getResponse()
                .getCookie("accessToken");

        assertNotNull(
                loginCookie,
                "Login response should contain accessToken cookie"
        );

        assertNotNull(
                loginCookie.getValue(),
                "accessToken cookie should contain JWT"
        );

        // Authenticate all student portal endpoints using cookie
        for (String path : new String[]{
                "/api/student/summary",
                "/api/student/history",
                "/api/student/subjects",
                "/api/student/schedule",
                "/api/student/profile"
        }) {

            mvc.perform(get(path)
                            .cookie(loginCookie))
                    .andExpect(status().isOk());
        }

        // Verify authenticated username is passed to services
        verify(attendance).summary(
                eq("student"),
                isNull(),
                isNull(),
                isNull()
        );

        verify(attendance).history(
                eq("student"),
                isNull(),
                isNull(),
                isNull()
        );

        verify(portal).subjects(
                eq("student"),
                isNull(),
                isNull()
        );

        verify(portal).schedule("student");

        verify(portal).profile("student");
    }


    // Generate authentication cookie for security tests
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
    private User account(String username, Role role) {

        User user = new User();

        user.setUsername(username);
        user.setRole(role);
        user.setApprovalStatus(ApprovalStatus.APPROVED);
        user.setActive(true);

        return user;
    }
}

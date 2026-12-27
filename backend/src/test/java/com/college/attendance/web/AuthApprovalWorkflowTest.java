
package com.college.attendance.web;

import com.college.attendance.dto.Dto.LoginReq;
import com.college.attendance.dto.Dto.SignupReq;
import com.college.attendance.model.*;
import com.college.attendance.repo.*;
import com.college.attendance.security.JwtService;
import com.college.attendance.service.ApiException;

import jakarta.servlet.http.Cookie;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthApprovalWorkflowTest {

    @Mock
    UserRepository users;

    @Mock
    PasswordEncoder encoder;

    @Mock
    JwtService jwt;

    @Mock
    StudentRepository students;

    @Mock
    TeacherRepository teachers;

    @Mock
    DepartmentRepository departments;

    @Mock
    CourseRepository courses;

    @Mock
    ClassRoomRepository classes;

    AuthController controller;


    @BeforeEach
    void setUp() {

        controller = new AuthController(
                users,
                encoder,
                jwt,
                students,
                teachers,
                departments,
                courses,
                classes
        );
    }


    @Test
    void studentSignupCreatesPendingAccountWithoutToken() {

        Department department = department();

        Course course = new Course();
        course.setId(2L);
        course.setName(department.getName());
        course.setDepartment(department);

        ClassRoom classroom = new ClassRoom();
        classroom.setId(3L);
        classroom.setName("Semester 2");
        classroom.setSection("A");
        classroom.setCourse(course);

        when(users.existsByPhone("9876543210")).thenReturn(false);

        when(users.existsByUsername("student@gmail.com"))
                .thenReturn(false);

        when(users.findByEmailIgnoreCase("student@gmail.com"))
                .thenReturn(Optional.empty());

        when(users.save(any(User.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        when(departments.findByNameIgnoreCase("Computer Science"))
                .thenReturn(Optional.of(department));

        when(courses.findByDepartmentIdAndNameIgnoreCase(
                1L,
                "Computer Science"
        )).thenReturn(Optional.of(course));

        when(classes.findByCourseIdAndNameAndSection(
                2L,
                "Semester 2",
                "A"
        )).thenReturn(Optional.of(classroom));

        when(students.countByCourseDepartmentId(1L))
                .thenReturn(0L);

        var response = controller.signup(
                signup(
                        "student@gmail.com",
                        "9876543210",
                        Role.STUDENT
                )
        );

        assertNull(response.token());

        assertTrue(
                response.generatedId().matches("CSE\\d{6}")
        );

        verify(students).save(argThat(student ->
                student.getUser().getApprovalStatus() == ApprovalStatus.PENDING
                        && !student.getUser().isActive()
        ));
    }


    @Test
    void teacherSignupCreatesPendingAccountWithoutToken() {

        Department department = department();

        when(users.existsByPhone("9876543210"))
                .thenReturn(false);

        when(users.existsByUsername("teacher@gmail.com"))
                .thenReturn(false);

        when(users.findByEmailIgnoreCase("teacher@gmail.com"))
                .thenReturn(Optional.empty());

        when(users.save(any(User.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        when(departments.findByNameIgnoreCase("Computer Science"))
                .thenReturn(Optional.of(department));

        when(teachers.countByDepartmentId(1L))
                .thenReturn(0L);

        when(teachers.save(any(Teacher.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        var response = controller.signup(
                signup(
                        "teacher@gmail.com",
                        "9876543210",
                        Role.TEACHER
                )
        );

        assertNull(response.token());

        assertTrue(
                response.generatedId().matches("CSE\\d{8}")
        );

        verify(teachers).save(argThat(teacher ->
                teacher.getUser().getApprovalStatus() == ApprovalStatus.PENDING
                        && !teacher.getUser().isActive()
        ));
    }


    @Test
    void duplicatePhoneAndEmailRemainRejected() {

        when(users.existsByPhone("9876543210"))
                .thenReturn(true);

        ApiException phoneError = assertThrows(
                ApiException.class,
                () -> controller.signup(
                        signup(
                                "new@gmail.com",
                                "9876543210",
                                Role.TEACHER
                        )
                )
        );

        assertEquals(
                HttpStatus.CONFLICT,
                phoneError.getStatus()
        );

        when(users.existsByPhone("9876543210"))
                .thenReturn(false);

        when(users.existsByUsername("new@gmail.com"))
                .thenReturn(true);

        ApiException emailError = assertThrows(
                ApiException.class,
                () -> controller.signup(
                        signup(
                                "new@gmail.com",
                                "9876543210",
                                Role.TEACHER
                        )
                )
        );

        assertEquals(
                HttpStatus.CONFLICT,
                emailError.getStatus()
        );
    }


    @Test
    void publicSignupCannotCreateAdmin() {

        ApiException error = assertThrows(
                ApiException.class,
                () -> controller.signup(
                        signup(
                                "admin@gmail.com",
                                "9876543210",
                                Role.ADMIN
                        )
                )
        );

        assertEquals(
                HttpStatus.FORBIDDEN,
                error.getStatus()
        );

        verifyNoInteractions(users);
    }


    @Test
    void pendingAndRejectedUsersCannotLogin() {

        for (Role role : new Role[]{
                Role.STUDENT,
                Role.TEACHER
        }) {

            for (ApprovalStatus status : new ApprovalStatus[]{
                    ApprovalStatus.PENDING,
                    ApprovalStatus.REJECTED
            }) {

                User user = user(role, status);

                when(users.findByUsername("person@gmail.com"))
                        .thenReturn(Optional.of(user));

                when(encoder.matches("GoodPass1!", "hash"))
                        .thenReturn(true);

                MockHttpServletResponse servletResponse =
                        new MockHttpServletResponse();

                ApiException error = assertThrows(
                        ApiException.class,
                        () -> controller.login(
                                new LoginReq(
                                        "person@gmail.com",
                                        "GoodPass1!",
                                        role
                                ),
                                servletResponse
                        )
                );

                assertEquals(
                        HttpStatus.FORBIDDEN,
                        error.getStatus()
                );

                assertTrue(
                        error.getMessage().contains(
                                status == ApprovalStatus.PENDING
                                        ? "pending admin approval"
                                        : "registration has been rejected"
                        )
                );
            }
        }

        verifyNoInteractions(jwt);
    }


    @Test
    void approvedUsersAndAdminCanLogin() {

        for (Role role : new Role[]{
                Role.STUDENT,
                Role.TEACHER,
                Role.ADMIN
        }) {

            User user = user(
                    role,
                    ApprovalStatus.APPROVED
            );

            when(users.findByUsername("person@gmail.com"))
                    .thenReturn(Optional.of(user));

            when(encoder.matches("GoodPass1!", "hash"))
                    .thenReturn(true);

            when(jwt.generate(user))
                    .thenReturn("signed-token");

            MockHttpServletResponse servletResponse =
                    new MockHttpServletResponse();

            var loginResponse = controller.login(
                    new LoginReq(
                            "person@gmail.com",
                            "GoodPass1!",
                            role
                    ),
                    servletResponse
            );

            assertEquals(
                    HttpStatus.OK,
                    loginResponse.getStatusCode()
            );

            assertNotNull(loginResponse.getBody());

            // JWT is returned through accessToken cookie
            Cookie accessTokenCookie =
                    servletResponse.getCookie("accessToken");

            assertNotNull(
                    accessTokenCookie,
                    "Login should return accessToken cookie"
            );

            assertEquals(
                    "signed-token",
                    accessTokenCookie.getValue()
            );
        }
    }


    private Department department() {

        Department d = new Department();

        d.setId(1L);
        d.setName("Computer Science");

        return d;
    }


    private User user(Role role, ApprovalStatus status) {

        User u = new User();

        u.setUsername("person@gmail.com");
        u.setRole(role);
        u.setApprovalStatus(status);
        u.setActive(true);
        u.setPassword("hash");
        u.setFullName("Test Person");

        return u;
    }


    private SignupReq signup(
            String email,
            String phone,
            Role role
    ) {

        return new SignupReq(
                "Test",
                "Person",
                email,
                phone,
                role,
                "GoodPass1!",
                "GoodPass1!",
                "Computer Science",
                role == Role.STUDENT ? 2 : null
        );
    }
}

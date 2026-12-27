package com.college.attendance.service;

import com.college.attendance.dto.Dto.PasswordChange;
import com.college.attendance.dto.Dto.StudentProfileUpdate;
import com.college.attendance.model.*;
import com.college.attendance.repo.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StudentPortalServiceTest {
  @Mock StudentRepository students;
  @Mock UserRepository users;
  @Mock SubjectRepository subjects;
  @Mock AttendanceRecordRepository records;
  @Mock TeacherAssignmentRepository assignments;
  @Mock ScheduleEntryRepository schedules;
  @Mock PasswordEncoder encoder;
  StudentPortalService portal;
  User account;
  Student student;

  @BeforeEach void setUp() {
    portal = new StudentPortalService(students, users, subjects, records, assignments, schedules,
        new AttendanceCalculator(true), encoder);
    ReflectionTestUtils.setField(portal, "attendanceThreshold", 75.0);
    account = new User(); account.setId(9L); account.setUsername("student@example.com"); account.setFullName("Avery Student"); account.setEmail("student@example.com"); account.setPassword("old-hash"); account.setRole(Role.STUDENT); account.setActive(true);
    Department department = new Department(); department.setName("Computer Science");
    Course course = new Course(); course.setId(4L); course.setName("BCA"); course.setDepartment(department);
    ClassRoom classroom = new ClassRoom(); classroom.setId(5L); classroom.setName("Semester 3"); classroom.setSection("A"); classroom.setCourse(course);
    student = new Student(); student.setUser(account); student.setRollNo("CSE260001"); student.setSemester(3); student.setCourse(course); student.setClassRoom(classroom);
    lenient().when(students.findByUserUsername(account.getUsername())).thenReturn(Optional.of(student));
  }

  @Test void profileEditUpdatesOnlyPersonalFieldsAndReturnsAcademicData() {
    when(users.findByEmailIgnoreCase("avery@example.com")).thenReturn(Optional.empty());
    when(users.existsByPhone("9876543210")).thenReturn(false);
    var updated = portal.updateProfile(account.getUsername(), new StudentProfileUpdate("Avery New Name", "avery@example.com", "9876543210"));
    assertEquals("Avery New Name", updated.fullName());
    assertEquals("avery@example.com", updated.email());
    assertEquals("CSE260001", updated.rollNo());
    assertEquals("BCA", updated.course());
    assertEquals("Avery", account.getFirstName());
    assertEquals("New Name", account.getLastName());
  }

  @Test void profileEditRejectsAnEmailOwnedByAnotherAccount() {
    User other = new User(); other.setId(10L);
    when(users.findByEmailIgnoreCase("taken@example.com")).thenReturn(Optional.of(other));
    assertThrows(ApiException.class, () -> portal.updateProfile(account.getUsername(), new StudentProfileUpdate("Avery Student", "taken@example.com", null)));
    assertEquals("student@example.com", account.getEmail());
  }

  @Test void passwordChangeVerifiesCurrentPasswordAndStoresOnlyEncodedValue() {
    when(users.findByUsername(account.getUsername())).thenReturn(Optional.of(account));
    when(encoder.matches("Old-pass1", "old-hash")).thenReturn(true);
    when(encoder.encode("New-pass2")).thenReturn("new-hash");
    portal.changePassword(account.getUsername(), new PasswordChange("Old-pass1", "New-pass2", "New-pass2"));
    assertEquals("new-hash", account.getPassword());
  }

  @Test void passwordChangeRejectsIncorrectCurrentPassword() {
    when(users.findByUsername(account.getUsername())).thenReturn(Optional.of(account));
    when(encoder.matches("wrong", "old-hash")).thenReturn(false);
    assertThrows(ApiException.class, () -> portal.changePassword(account.getUsername(), new PasswordChange("wrong", "New-pass2", "New-pass2")));
    verify(encoder, never()).encode(anyString());
  }

  @Test void subjectListIsLimitedToStudentCourseAndUsesZeroRecordState() {
    Subject subject = new Subject(); subject.setId(14L); subject.setName("Databases"); subject.setCode("DB101"); subject.setCourse(student.getCourse());
    when(subjects.findByCourseIdOrderByNameAsc(4L)).thenReturn(java.util.List.of(subject));
    when(records.findForStudent(eq(student.getId()), any(), any())).thenReturn(java.util.List.of());
    when(assignments.findByClassRoomIdAndSubjectId(5L, 14L)).thenReturn(Optional.empty());
    var result = portal.subjects(account.getUsername(), null, null);
    assertEquals(1, result.size());
    assertEquals("DB101", result.get(0).code());
    assertEquals(0, result.get(0).stat().total());
    verify(records).findForStudent(eq(student.getId()), any(), any());
  }

  @Test void subjectHistoryRejectsSubjectsOutsideStudentCourse() {
    Course anotherCourse = new Course(); anotherCourse.setId(88L);
    Subject otherSubject = new Subject(); otherSubject.setId(25L); otherSubject.setCourse(anotherCourse);
    when(subjects.findById(25L)).thenReturn(Optional.of(otherSubject));
    ApiException error = assertThrows(ApiException.class, () -> portal.subjectHistory(account.getUsername(), 25L, null, null));
    assertEquals(org.springframework.http.HttpStatus.NOT_FOUND, error.getStatus());
    verifyNoInteractions(records);
  }

  @Test void scheduleQueryUsesOnlyAuthenticatedStudentsClass() {
    when(schedules.findByAssignmentClassRoomIdOrderByDayOfWeekAscStartTimeAsc(5L)).thenReturn(java.util.List.of());
    assertTrue(portal.schedule(account.getUsername()).isEmpty());
    verify(schedules).findByAssignmentClassRoomIdOrderByDayOfWeekAscStartTimeAsc(5L);
  }
}

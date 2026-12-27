package com.college.attendance.service;

import com.college.attendance.dto.Dto.Entry;
import com.college.attendance.dto.Dto.MarkReq;
import com.college.attendance.model.AttendanceStatus;
import com.college.attendance.repo.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class TeacherAttendanceValidationTest {
  @Mock TeacherRepository teachers;
  @Mock TeacherAssignmentRepository assignments;
  @Mock StudentRepository students;
  @Mock AttendanceSheetRepository sheets;
  @Mock AttendanceRecordRepository records;
  @Mock AuditLogRepository audits;

  @Test void lateStatusIsRejectedBeforeAnyDatabaseWork() {
    AttendanceService service = new AttendanceService(teachers, assignments, students, sheets, records, audits);
    MarkReq request = new MarkReq(1L, 2L, LocalDate.now(), 1, List.of(new Entry(3L, AttendanceStatus.LATE)));

    ApiException error = assertThrows(ApiException.class, () -> service.submit("teacher", request));

    assertEquals(HttpStatus.BAD_REQUEST, error.getStatus());
    assertEquals("Teacher attendance can only be Present or Absent", error.getMessage());
    verifyNoInteractions(teachers, assignments, students, sheets, records, audits);
  }
}

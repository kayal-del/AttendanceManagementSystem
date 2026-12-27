package com.college.attendance.repo;
import com.college.attendance.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
import java.time.LocalDate;
public interface AttendanceRecordRepository extends JpaRepository<AttendanceRecord, Long> {
  List<AttendanceRecord> findBySheetId(Long sheetId);
  List<AttendanceRecord> findBySheetIdIn(Collection<Long> sheetIds);
  List<AttendanceRecord> findBySheetIdOrderByStudentRollNoAsc(Long sheetId);
  List<AttendanceRecord> findBySheetTeacherUserUsernameAndStudentId(String username, Long studentId);
  @Query("select r from AttendanceRecord r where r.student.id = :sid and r.sheet.attendanceDate between :from and :to order by r.sheet.attendanceDate desc, r.sheet.sessionNo desc")
  List<AttendanceRecord> findForStudent(@Param("sid") Long sid, @Param("from") LocalDate from, @Param("to") LocalDate to);
  @Query("select r from AttendanceRecord r order by r.sheet.attendanceDate desc, r.sheet.sessionNo desc")
  List<AttendanceRecord> findAllForDashboard();
  @Query("select r from AttendanceRecord r where r.sheet.teacher.user.username = :username order by r.sheet.attendanceDate desc, r.sheet.sessionNo desc")
  List<AttendanceRecord> findForTeacherDashboard(@Param("username") String username);
}

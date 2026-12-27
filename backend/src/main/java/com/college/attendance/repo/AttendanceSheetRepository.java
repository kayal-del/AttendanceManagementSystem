package com.college.attendance.repo;
import com.college.attendance.model.*;
import org.springframework.data.jpa.repository.*;
import java.util.*;
import java.time.LocalDate;
public interface AttendanceSheetRepository extends JpaRepository<AttendanceSheet, Long>, JpaSpecificationExecutor<AttendanceSheet> {
  Optional<AttendanceSheet> findByClassRoomIdAndSubjectIdAndAttendanceDateAndSessionNo(Long c, Long s, LocalDate d, Integer n);
  boolean existsByClassRoomIdAndSubjectIdAndAttendanceDateAndSessionNo(Long c, Long s, LocalDate d, Integer n);
  List<AttendanceSheet> findByTeacherUserUsernameOrderByAttendanceDateDescSessionNoDesc(String username);
  Optional<AttendanceSheet> findByIdAndTeacherUserUsername(Long id, String username);
}

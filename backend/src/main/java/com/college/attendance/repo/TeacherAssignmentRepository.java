package com.college.attendance.repo;
import com.college.attendance.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
import java.time.LocalDate;
public interface TeacherAssignmentRepository extends JpaRepository<TeacherAssignment, Long> {
  List<TeacherAssignment> findByTeacherId(Long teacherId);
  boolean existsByTeacherIdAndSubjectIdAndClassRoomId(Long t, Long s, Long c);
  boolean existsByTeacherIdAndClassRoomId(Long t, Long c);
  Optional<TeacherAssignment> findByTeacherIdAndSubjectIdAndClassRoomId(Long t, Long s, Long c);
  Optional<TeacherAssignment> findByClassRoomIdAndSubjectId(Long classRoomId, Long subjectId);
}

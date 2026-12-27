package com.college.attendance.repo;
import com.college.attendance.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
import java.time.LocalDate;
public interface StudentRepository extends JpaRepository<Student, Long> {
  Optional<Student> findByUserUsername(String username);
  List<Student> findByClassRoomIdAndUserActiveTrue(Long classId);
  boolean existsByRollNo(String rollNo);
  long countByCourseDepartmentId(Long departmentId);
}

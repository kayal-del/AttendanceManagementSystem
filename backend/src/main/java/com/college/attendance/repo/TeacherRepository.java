package com.college.attendance.repo;
import com.college.attendance.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
import java.time.LocalDate;
public interface TeacherRepository extends JpaRepository<Teacher, Long> {
  Optional<Teacher> findByUserUsername(String username);
  long countByDepartmentId(Long departmentId);
}

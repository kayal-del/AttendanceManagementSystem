package com.college.attendance.repo;
import com.college.attendance.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
import java.time.LocalDate;
public interface DepartmentRepository extends JpaRepository<Department, Long> {
  boolean existsByName(String name);
  Optional<Department> findByNameIgnoreCase(String name);
}

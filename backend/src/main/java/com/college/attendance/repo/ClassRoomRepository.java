package com.college.attendance.repo;
import com.college.attendance.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
import java.time.LocalDate;
public interface ClassRoomRepository extends JpaRepository<ClassRoom, Long> {
  Optional<ClassRoom> findByCourseIdAndNameAndSection(Long courseId, String name, String section);
}

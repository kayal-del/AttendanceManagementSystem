package com.college.attendance.repo;
import com.college.attendance.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
import java.time.LocalDate;
public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
  List<AuditLog> findBySheetIdOrderByPerformedAtDesc(Long sheetId);
}

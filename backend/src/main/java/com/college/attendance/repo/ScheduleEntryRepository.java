package com.college.attendance.repo;

import com.college.attendance.model.ScheduleEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ScheduleEntryRepository extends JpaRepository<ScheduleEntry, Long> {
  List<ScheduleEntry> findByAssignmentClassRoomIdOrderByDayOfWeekAscStartTimeAsc(Long classRoomId);
  List<ScheduleEntry> findAllByOrderByDayOfWeekAscStartTimeAsc();
  List<ScheduleEntry> findByAssignmentTeacherUserUsernameOrderByDayOfWeekAscStartTimeAsc(String username);
}

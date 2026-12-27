package com.college.attendance.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalTime;

@Entity
@Getter @Setter @NoArgsConstructor
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"assignment_id", "day_of_week", "start_time"}))
public class ScheduleEntry {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  @ManyToOne(optional = false) private TeacherAssignment assignment;
  @Column(name = "day_of_week", nullable = false) private Integer dayOfWeek;
  @Column(name = "start_time", nullable = false) private LocalTime startTime;
  @Column(name = "end_time", nullable = false) private LocalTime endTime;
  @Column(length = 100) private String location;
}

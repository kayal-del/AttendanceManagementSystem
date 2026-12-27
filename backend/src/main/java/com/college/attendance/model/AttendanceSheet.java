package com.college.attendance.model;
import jakarta.persistence.*;
import lombok.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.time.*;
/** One lecture/session of one subject for one class. DB unique constraint prevents duplicates. */
@Entity @Getter @Setter @NoArgsConstructor
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"class_room_id", "subject_id", "attendance_date", "session_no"}))
public class AttendanceSheet {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  @ManyToOne(optional = false) private ClassRoom classRoom;
  @ManyToOne(optional = false) private Subject subject;
  @ManyToOne(optional = false) private Teacher teacher;
  @Column(nullable = false) private LocalDate attendanceDate;
  @Column(nullable = false) private Integer sessionNo;
  private LocalDateTime createdAt = LocalDateTime.now();
}

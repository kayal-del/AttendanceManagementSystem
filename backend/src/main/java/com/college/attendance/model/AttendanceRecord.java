package com.college.attendance.model;
import jakarta.persistence.*;
import lombok.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.time.*;
@Entity @Getter @Setter @NoArgsConstructor
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"sheet_id", "student_id"}))
public class AttendanceRecord {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  @ManyToOne(optional = false) private AttendanceSheet sheet;
  @ManyToOne(optional = false) private Student student;
  @Enumerated(EnumType.STRING) @Column(nullable = false) private AttendanceStatus status;
}

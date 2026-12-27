package com.college.attendance.model;
import jakarta.persistence.*;
import lombok.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.time.*;
@Entity @Getter @Setter @NoArgsConstructor
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"teacher_id", "subject_id", "class_room_id"}))
public class TeacherAssignment {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  @ManyToOne(optional = false) private Teacher teacher;
  @ManyToOne(optional = false) private Subject subject;
  @ManyToOne(optional = false) private ClassRoom classRoom;
}

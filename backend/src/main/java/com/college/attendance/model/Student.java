package com.college.attendance.model;
import jakarta.persistence.*;
import lombok.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.time.*;
@Entity @Getter @Setter @NoArgsConstructor
public class Student {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  @OneToOne(optional = false) private User user;
  @Column(unique = true, nullable = false) private String rollNo;
  private Integer semester;
  @ManyToOne(optional = false) private Course course;
  @ManyToOne(optional = false) private ClassRoom classRoom;
}

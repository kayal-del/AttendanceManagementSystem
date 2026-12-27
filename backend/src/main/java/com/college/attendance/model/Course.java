package com.college.attendance.model;
import jakarta.persistence.*;
import lombok.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.time.*;
@Entity @Getter @Setter @NoArgsConstructor
public class Course {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  @Column(nullable = false) private String name;
  @ManyToOne(optional = false) private Department department;
}

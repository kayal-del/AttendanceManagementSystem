package com.college.attendance.model;
import jakarta.persistence.*;
import lombok.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.time.*;
@Entity @Getter @Setter @NoArgsConstructor
public class Teacher {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  @OneToOne(optional = false) private User user;
  @Column(unique = true) private String employeeId;
  @ManyToOne(optional = false) private Department department;
}

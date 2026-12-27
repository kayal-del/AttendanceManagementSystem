package com.college.attendance.model;
import jakarta.persistence.*;
import lombok.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.time.*;
@Entity @Table(name = "users") @Getter @Setter @NoArgsConstructor
public class User {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  @Column(unique = true, nullable = false) private String username;
  @JsonIgnore @Column(nullable = false) private String password;
  private String fullName;
  private String firstName;
  private String lastName;
  private String email;
  @Column(unique = true) private String phone;
  @Enumerated(EnumType.STRING) @Column(nullable = false) private Role role;
  @Enumerated(EnumType.STRING)
  @Column(name = "approval_status", nullable = false, columnDefinition = "varchar(20)")
  private ApprovalStatus approvalStatus = ApprovalStatus.APPROVED;
  private boolean active = true;
}

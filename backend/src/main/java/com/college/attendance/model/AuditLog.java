package com.college.attendance.model;
import jakarta.persistence.*;
import lombok.*;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.time.*;
@Entity @Getter @Setter @NoArgsConstructor
public class AuditLog {
  @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
  private Long sheetId;
  private Long studentId;
  private String oldStatus;
  private String newStatus;
  private String action;
  private String performedBy;
  private LocalDateTime performedAt = LocalDateTime.now();
}

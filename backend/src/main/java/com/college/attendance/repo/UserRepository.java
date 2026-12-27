package com.college.attendance.repo;
import com.college.attendance.model.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
import java.time.LocalDate;
public interface UserRepository extends JpaRepository<User, Long> {
  Optional<User> findByUsername(String username);
  Optional<User> findByEmailIgnoreCase(String email);
  boolean existsByUsername(String username);
  boolean existsByPhone(String phone);
  boolean existsByPhoneAndUsernameNot(String phone, String username);
  boolean existsByEmailIgnoreCaseAndUsernameNot(String email, String username);
  List<User> findByApprovalStatusAndRoleInOrderByIdAsc(ApprovalStatus approvalStatus, Collection<Role> roles);
}

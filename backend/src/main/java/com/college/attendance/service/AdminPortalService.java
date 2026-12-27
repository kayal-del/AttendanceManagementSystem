package com.college.attendance.service;

import com.college.attendance.dto.Dto.AdminProfile;
import com.college.attendance.dto.Dto.AdminProfileUpdate;
import com.college.attendance.dto.Dto.PasswordChange;
import com.college.attendance.model.User;
import com.college.attendance.repo.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminPortalService {
  private final UserRepository users;
  private final PasswordEncoder passwords;

  public AdminProfile profile(String username) {
    User user = admin(username);
    return new AdminProfile(user.getFullName(), user.getEmail(), user.getPhone());
  }

  @Transactional
  public AdminProfile update(String username, AdminProfileUpdate update) {
    User user = admin(username);
    String email = update.email().trim().toLowerCase();
    if (users.existsByEmailIgnoreCaseAndUsernameNot(email, username))
      throw new ApiException(HttpStatus.CONFLICT, "Email address is already in use");
    String phone = update.phone() == null || update.phone().isBlank() ? null : update.phone().trim();
    if (phone != null && users.existsByPhoneAndUsernameNot(phone, username))
      throw new ApiException(HttpStatus.CONFLICT, "Phone number is already in use");
    user.setFullName(update.fullName().trim());
    user.setEmail(email);
    user.setPhone(phone);
    return profile(username);
  }

  @Transactional
  public void changePassword(String username, PasswordChange request) {
    User user = admin(username);
    if (!passwords.matches(request.currentPassword(), user.getPassword()))
      throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
    if (request.newPassword().equals(request.currentPassword()))
      throw new ApiException(HttpStatus.BAD_REQUEST, "Choose a new password different from your current password");
    if (!request.newPassword().equals(request.confirmPassword()))
      throw new ApiException(HttpStatus.BAD_REQUEST, "New password and confirmation do not match");
    user.setPassword(passwords.encode(request.newPassword()));
  }

  private User admin(String username) {
    return users.findByUsername(username).filter(u -> u.getRole().name().equals("ADMIN"))
        .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Administrator account not found"));
  }
}

package com.college.attendance.service;

import com.college.attendance.dto.Dto.PasswordChange;
import com.college.attendance.dto.Dto.ScheduleItem;
import com.college.attendance.dto.Dto.TeacherProfileUpdate;
import com.college.attendance.dto.Dto.TeacherProfileView;
import com.college.attendance.model.Teacher;
import com.college.attendance.repo.ScheduleEntryRepository;
import com.college.attendance.repo.TeacherRepository;
import com.college.attendance.repo.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TeacherPortalService {
  private final TeacherRepository teachers;
  private final ScheduleEntryRepository schedules;
  private final PasswordEncoder encoder;
  private final UserRepository users;

  private Teacher teacher(String username) {
    return teachers.findByUserUsername(username)
        .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Teacher profile not found"));
  }

  public TeacherProfileView profile(String username) { return profileView(teacher(username)); }

  @Transactional
  public TeacherProfileView updateProfile(String username, TeacherProfileUpdate request) {
    Teacher teacher = teacher(username);
    if (users.existsByEmailIgnoreCaseAndUsernameNot(request.email().trim(), username))
      throw new ApiException(HttpStatus.CONFLICT, "Email address is already in use");
    if (request.phone() != null && !request.phone().isBlank() && users.existsByPhoneAndUsernameNot(request.phone().trim(), username))
      throw new ApiException(HttpStatus.CONFLICT, "Phone number is already in use");
    teacher.getUser().setFullName(request.fullName().trim());
    teacher.getUser().setEmail(request.email().trim().toLowerCase());
    teacher.getUser().setPhone(request.phone() == null || request.phone().isBlank() ? null : request.phone().trim());
    return profileView(teacher);
  }

  @Transactional
  public void changePassword(String username, PasswordChange request) {
    if (!request.newPassword().equals(request.confirmPassword()))
      throw new ApiException(HttpStatus.BAD_REQUEST, "New password and confirmation do not match");
    Teacher teacher = teacher(username);
    var user = teacher.getUser();
    if (!encoder.matches(request.currentPassword(), user.getPassword()))
      throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
    if (encoder.matches(request.newPassword(), user.getPassword()))
      throw new ApiException(HttpStatus.BAD_REQUEST, "Choose a new password different from your current password");
    user.setPassword(encoder.encode(request.newPassword()));
  }

  public List<ScheduleItem> schedule(String username) {
    return schedules.findByAssignmentTeacherUserUsernameOrderByDayOfWeekAscStartTimeAsc(username).stream()
        .map(StudentPortalService::scheduleItem).toList();
  }

  private TeacherProfileView profileView(Teacher teacher) {
    var user = teacher.getUser();
    return new TeacherProfileView(user.getFullName(), user.getEmail(), user.getPhone(), teacher.getEmployeeId(),
        teacher.getDepartment().getName(), user.isActive());
  }
}

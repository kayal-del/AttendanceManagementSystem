package com.college.attendance.config;

import com.college.attendance.model.*;
import com.college.attendance.repo.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataSeeder {
  @Bean
  CommandLineRunner seedAdmin(UserRepository users, PasswordEncoder enc,
                              @Value("${app.admin.username}") String username, @Value("${app.admin.password}") String password) {
    return args -> {
      if (!users.existsByUsername(username)) {
        User u = new User();
        u.setUsername(username); u.setPassword(enc.encode(password)); u.setFullName("System Admin"); u.setRole(Role.ADMIN);
        if (username.contains("@")) u.setEmail(username.trim().toLowerCase());
        users.save(u);
      }
    };
  }
}

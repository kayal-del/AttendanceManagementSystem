package com.college.attendance.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.env.MockEnvironment;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class TestDataSourceConfigTest {
  private static final String URL = "jdbc:postgresql://127.0.0.1:55432/attendance_test_db";
  private static final List<String> REQUIRED = List.of(
      "TEST_DB_USERNAME", "TEST_DB_PASSWORD", "TEST_ADMIN_USERNAME", "TEST_ADMIN_PASSWORD", "TEST_JWT_SECRET");

  @ParameterizedTest
  @ValueSource(strings = {"TEST_DB_USERNAME", "TEST_DB_PASSWORD", "TEST_ADMIN_USERNAME", "TEST_ADMIN_PASSWORD", "TEST_JWT_SECRET"})
  void missingEnvironmentVariableFailsBeforeOpeningDataSource(String missing) {
    MockEnvironment environment = validEnvironment();
    environment.setProperty(missing, "");

    IllegalStateException error = assertThrows(IllegalStateException.class,
        () -> new TestDataSourceConfig().dataSource(environment));

    assertEquals("Required test environment variable is missing: " + missing, error.getMessage());
  }

  @Test
  void wrongDatabaseRoleFailsBeforeConnecting() {
    MockEnvironment environment = validEnvironment().withProperty("TEST_DB_USERNAME", "postgres");

    IllegalStateException error = assertThrows(IllegalStateException.class,
        () -> new TestDataSourceConfig().dataSource(environment));

    assertEquals("Test profile requires the dedicated attendance_test_app database role.", error.getMessage());
  }

  @Test
  void overriddenJdbcUrlFailsBeforeConnecting() {
    MockEnvironment environment = validEnvironment().withProperty(
        "spring.datasource.url", "jdbc:postgresql://localhost:5432/attendance_db");

    IllegalStateException error = assertThrows(IllegalStateException.class,
        () -> new TestDataSourceConfig().dataSource(environment));

    assertEquals("Test profile JDBC URL does not match the isolated database endpoint.", error.getMessage());
  }

  private MockEnvironment validEnvironment() {
    MockEnvironment environment = new MockEnvironment().withProperty("spring.datasource.url", URL);
    for (String name : REQUIRED) {
      environment.setProperty(name, name.equals("TEST_DB_USERNAME") ? "attendance_test_app" : "test-only-value-long-enough-for-validation");
    }
    return environment;
  }
}

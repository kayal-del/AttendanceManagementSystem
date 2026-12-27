package com.college.attendance.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

/**
 * Fail-closed datasource for live tests. It validates identity and isolation before
 * returning the DataSource to Hibernate, so schema generation cannot run first.
 */
@Configuration(proxyBeanMethods = false)
@Profile("test")
public class TestDataSourceConfig {
  private static final String JDBC_URL = "jdbc:postgresql://127.0.0.1:55432/attendance_test_db";
  private static final String DATABASE = "attendance_test_db";
  private static final String DATABASE_USER = "attendance_test_app";

  @Bean(destroyMethod = "close")
  @Primary
  HikariDataSource dataSource(Environment environment) {
    require(environment, "TEST_DB_USERNAME");
    require(environment, "TEST_DB_PASSWORD");
    require(environment, "TEST_ADMIN_USERNAME");
    require(environment, "TEST_ADMIN_PASSWORD");
    String jwtSecret = require(environment, "TEST_JWT_SECRET");
    if (jwtSecret.length() < 32) {
      throw new IllegalStateException("TEST_JWT_SECRET must be at least 32 characters.");
    }

    String user = environment.getProperty("TEST_DB_USERNAME");
    if (!DATABASE_USER.equals(user)) {
      throw new IllegalStateException("Test profile requires the dedicated attendance_test_app database role.");
    }
    if (!JDBC_URL.equals(environment.getProperty("spring.datasource.url"))) {
      throw new IllegalStateException("Test profile JDBC URL does not match the isolated database endpoint.");
    }

    HikariConfig config = new HikariConfig();
    config.setJdbcUrl(JDBC_URL);
    config.setUsername(user);
    config.setPassword(environment.getProperty("TEST_DB_PASSWORD"));
    config.setPoolName("attendance-test-hikari");
    config.setInitializationFailTimeout(5_000);
    HikariDataSource dataSource = new HikariDataSource(config);
    try {
      verifyIdentity(dataSource);
      return dataSource;
    } catch (SQLException | RuntimeException exception) {
      dataSource.close();
      throw new IllegalStateException("Test datasource isolation verification failed; startup refused.", exception);
    }
  }

  private static String require(Environment environment, String name) {
    String value = environment.getProperty(name);
    if (value == null || value.isBlank()) {
      throw new IllegalStateException("Required test environment variable is missing: " + name);
    }
    return value;
  }

  private static void verifyIdentity(DataSource dataSource) throws SQLException {
    try (Connection connection = dataSource.getConnection()) {
      if (!JDBC_URL.equals(connection.getMetaData().getURL())
          || !DATABASE_USER.equalsIgnoreCase(connection.getMetaData().getUserName())) {
        throw new IllegalStateException("JDBC metadata does not match the isolated test target.");
      }
      try (Statement statement = connection.createStatement();
           ResultSet result = statement.executeQuery(
               "SELECT current_database(), current_user, " +
               "EXISTS (SELECT 1 FROM pg_database WHERE datname = 'attendance_db'), " +
               "has_database_privilege(current_user, 'postgres', 'CONNECT'), " +
               "has_database_privilege(current_user, 'template1', 'CONNECT'), " +
               "r.rolsuper, r.rolcreatedb, r.rolcreaterole " +
               "FROM pg_roles r WHERE r.rolname = current_user")) {
        if (!result.next()
            || !DATABASE.equals(result.getString(1))
            || !DATABASE_USER.equals(result.getString(2))
            || result.getBoolean(3)
            || result.getBoolean(4)
            || result.getBoolean(5)
            || result.getBoolean(6)
            || result.getBoolean(7)
            || result.getBoolean(8)) {
          throw new IllegalStateException("Connected database or role violates test isolation requirements.");
        }
      }
    }
  }
}

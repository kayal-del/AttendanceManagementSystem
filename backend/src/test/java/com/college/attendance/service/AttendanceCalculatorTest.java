package com.college.attendance.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.college.attendance.dto.Dto.Stat;
import org.junit.jupiter.api.Test;

class AttendanceCalculatorTest {
  @Test void thirtyOfFortyIsSeventyFivePercent() {
    Stat s = new AttendanceCalculator(true).calc(30, 0, 10);
    assertEquals(40, s.total());
    assertEquals(75.0, s.percentage());
  }

  @Test void lateCountsAsAttendedWhenEnabled() {
    assertEquals(75.0, new AttendanceCalculator(true).calc(20, 10, 10).percentage());
  }

  @Test void lateNotCountedWhenDisabled() {
    assertEquals(50.0, new AttendanceCalculator(false).calc(20, 10, 10).percentage());
  }

  @Test void zeroClassesGivesZeroNotError() {
    assertEquals(0.0, new AttendanceCalculator(true).calc(0, 0, 0).percentage());
  }

  @Test void roundsToTwoDecimals() {
    assertEquals(66.67, new AttendanceCalculator(true).calc(2, 0, 1).percentage());
  }
}

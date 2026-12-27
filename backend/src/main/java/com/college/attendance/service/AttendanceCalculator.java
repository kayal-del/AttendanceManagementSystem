package com.college.attendance.service;

import com.college.attendance.dto.Dto.Stat;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Single source of truth for attendance percentage.
 * Attendance % = Classes Attended / Total Classes Held * 100   (30 of 40 -> 75.00)
 * Attended = PRESENT (+ LATE when app.attendance.count-late-as-attended=true).
 */
@Component
public class AttendanceCalculator {
  private final boolean lateCountsAsAttended;

  public AttendanceCalculator(@Value("${app.attendance.count-late-as-attended:true}") boolean lateCountsAsAttended) {
    this.lateCountsAsAttended = lateCountsAsAttended;
  }

  public Stat calc(long present, long late, long absent) {
    long total = present + late + absent;
    long attended = present + (lateCountsAsAttended ? late : 0);
    double pct = total == 0 ? 0 : Math.round(attended * 10000.0 / total) / 100.0;
    return new Stat(total, present, late, absent, pct);
  }
}

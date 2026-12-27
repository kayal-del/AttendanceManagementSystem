import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Building2,
  BookOpen,
  BookMarked,
  DoorOpen,
  FileChartColumn,
  Settings,
  CalendarCheck,
  UsersRound,
  History,
  NotebookTabs,
  UserRound,
} from 'lucide-react';

export const navigation = {
  ADMIN: [
    ['dashboard', 'Dashboard', LayoutDashboard],
    ['students', 'Students', Users],
    ['teachers', 'Teachers', GraduationCap],
    ['departments', 'Departments', Building2],
    ['courses', 'Courses', BookOpen],
    ['subjects', 'Subjects', BookMarked],
    ['classes', 'Classes & Sections', DoorOpen],
    ['teacher-assignments', 'Teacher Assignments', UsersRound],
    ['schedule', 'Schedule', CalendarCheck],
    ['attendance-records', 'Attendance Records', CalendarCheck],
    ['reports', 'Reports', FileChartColumn],
    ['settings', 'Settings', Settings],
  ],

  TEACHER: [
    ['dashboard', 'Dashboard', LayoutDashboard],
    ['mark-attendance', 'Mark Attendance', CalendarCheck],
    ['my-classes', 'My Classes', UsersRound],
    ['my-schedule', 'My Schedule', CalendarCheck],
    ['attendance-records', 'Attendance Records', History],
    ['students', 'Students', Users],
    ['reports', 'Reports', FileChartColumn],
    ['profile', 'Profile', UserRound],
  ],

  STUDENT: [
    ['dashboard', 'Dashboard', LayoutDashboard],
    ['my-attendance', 'My Attendance', CalendarCheck],
    ['subject-wise', 'Subject Wise', NotebookTabs],
    ['attendance-history', 'Attendance History', History],
    ['my-schedule', 'My Schedule', CalendarCheck],
    ['reports', 'Reports', FileChartColumn],
    ['profile', 'Profile', UserRound],
  ],
};

export const roleTitles = {
  ADMIN: 'Administrator',
  TEACHER: 'Teacher',
  STUDENT: 'Student',
};

export function rolePath(role) {
  return role === 'ADMIN'
    ? 'admin'
    : role === 'TEACHER'
      ? 'teacher'
      : 'student';
}

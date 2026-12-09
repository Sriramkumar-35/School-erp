import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  GraduationCap,
  LayoutDashboard,
  Users,
  UserPlus,
  Briefcase,
  UserCheck,
  Calendar,
  Layers,
  BookOpen,
  GitBranch,
  Clock,
  CalendarCheck,
  ClipboardList,
  BarChart3,
  Grid,
  AlertTriangle,
  CalendarOff,
  Bell,
  Award,
  FileSpreadsheet,
  SlidersHorizontal,
  Tag,
  LogOut,
  ChevronRight,
  X
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();

  const navGroups = [
    {
      title: 'Students',
      items: [
        {
          label: 'Student Overview',
          to: '/dashboard',
          icon: LayoutDashboard,
          end: true
        },
        {
          label: 'Students Directory',
          to: '/students',
          icon: Users,
          end: true
        },
        {
          label: 'Enroll New Student',
          to: '/students/new',
          icon: UserPlus,
          end: true
        }
      ]
    },
    {
      title: 'Teachers',
      items: [
        {
          label: 'Dashboard',
          to: '/teachers/dashboard',
          icon: Briefcase,
          end: true
        },
        {
          label: 'Teacher List',
          to: '/teachers',
          icon: UserCheck,
          end: true
        },
        {
          label: 'Add Teacher',
          to: '/teachers/new',
          icon: UserPlus,
          end: true
        }
      ]
    },
    {
      title: 'Academics',
      items: [
        {
          label: 'Dashboard',
          to: '/academics/dashboard',
          icon: LayoutDashboard,
          end: true
        },
        {
          label: 'Academic Years',
          to: '/academics/years',
          icon: Calendar,
          end: true
        },
        {
          label: 'Classes & Sections',
          to: '/academics/classes',
          icon: Layers,
          end: true
        },
        {
          label: 'Subjects',
          to: '/academics/subjects',
          icon: BookOpen,
          end: true
        },
        {
          label: 'Allocations',
          to: '/academics/allocations',
          icon: GitBranch,
          end: true
        },
        {
          label: 'Timetable',
          to: '/academics/timetable',
          icon: Clock,
          end: true
        }
      ]
    },
    {
      title: 'Attendance',
      items: [
        {
          label: 'Dashboard',
          to: '/attendance/dashboard',
          icon: LayoutDashboard,
          end: true
        },
        {
          label: 'Student Attendance',
          to: '/attendance/students',
          icon: CalendarCheck,
          end: true
        },
        {
          label: 'Teacher Attendance',
          to: '/attendance/teachers',
          icon: ClipboardList,
          end: true
        },
        {
          label: 'Daily Report',
          to: '/attendance/reports/daily',
          icon: BarChart3,
          end: true
        },
        {
          label: 'Monthly Grid',
          to: '/attendance/reports/monthly',
          icon: Grid,
          end: true
        },
        {
          label: 'Low Attendance',
          to: '/attendance/low-attendance',
          icon: AlertTriangle,
          end: true
        },
        {
          label: 'Holidays',
          to: '/attendance/holidays',
          icon: CalendarOff,
          end: true
        },
        {
          label: 'Notifications',
          to: '/attendance/notifications',
          icon: Bell,
          end: true
        }
      ]
    },
    {
      title: 'Examinations',
      items: [
        {
          label: 'Dashboard',
          to: '/examinations/dashboard',
          icon: LayoutDashboard,
          end: true
        },
        {
          label: 'Exams',
          to: '/examinations/exams',
          icon: Award,
          end: true
        },
        {
          label: 'Marks Entry',
          to: '/examinations/marks',
          icon: FileSpreadsheet,
          end: true
        },
        {
          label: 'Results',
          to: '/examinations/results',
          icon: ClipboardList,
          end: true
        },
        {
          label: 'Analytics & Reports',
          to: '/examinations/reports',
          icon: BarChart3,
          end: true
        },
        {
          label: 'Grading Scales',
          to: '/examinations/grading-scales',
          icon: SlidersHorizontal,
          end: true
        },
        {
          label: 'Exam Types',
          to: '/examinations/exam-types',
          icon: Tag,
          end: true
        }
      ]
    }
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Aside */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-white border-r border-slate-200/80 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 print:hidden ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-18 px-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-md shadow-brand-500/20">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="font-bold text-slate-900 text-lg tracking-tight block">EduManage</span>
              <span className="text-[10px] font-semibold tracking-wider uppercase text-brand-600 block">School ERP</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 px-4 py-6 space-y-6 overflow-y-auto">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-1.5">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                {group.title}
              </p>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-brand-50 text-brand-700 font-semibold shadow-xs'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-3">
                        <item.icon
                          className={`w-5 h-5 ${
                            isActive ? 'text-brand-600' : 'text-slate-400'
                          }`}
                        />
                        <span>{item.label}</span>
                      </div>
                      {isActive && <ChevronRight className="w-4 h-4 text-brand-600" />}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </div>

        {/* User Card & Logout */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center justify-between gap-3 p-2 rounded-xl bg-white border border-slate-200/80 shadow-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-sm shrink-0">
                {user?.name ? user.name[0].toUpperCase() : 'A'}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">{user?.name || 'Admin'}</p>
                <p className="text-[11px] text-slate-500 capitalize">{user?.role || 'Administrator'}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Sign Out"
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

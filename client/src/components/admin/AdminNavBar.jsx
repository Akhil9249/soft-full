import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { RxPerson } from "react-icons/rx";
import useAuth from "../../hooks/useAuth";
import { useAppDispatch } from "../../redux/hooks";
import { logoutUser, clearCredentials } from "../../redux/slices/authSlice";
import AdminService from "../../services/admin-api-service/AdminService";
import logo from "../../assets/image/soft-log.svg";

import {
  BellRing,
  Settings,
  User,
  LayoutDashboard,
  Users,
  Book,
  FileText,
  Calendar,
  LogOut,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  SquarePen,
  Download,
  X,
  Send,
  Menu
} from 'lucide-react';

const Icon = ({ path, className, viewBox = "0 0 24 24" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox={viewBox} xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={path}></path>
  </svg>
);

const Sidebar = ({ isMobileMenuOpen, setIsMobileMenuOpen }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { auth, setAuth } = useAuth();
  const dispatch = useAppDispatch();
  const { getUserProfile, getRolePermissions } = AdminService();

  const [permissions, setPermissions] = useState(() => {
    try {
      const saved = localStorage.getItem("permissions");
      return saved ? JSON.parse(saved) : (auth?.permissions || null);
    } catch {
      return null;
    }
  });

  const userRole = (auth?.role || localStorage.getItem("role") || "").toLowerCase().trim();
  const isSuperAdmin = userRole === "super admin" || userRole === "superadmin";

  // Fetch permissions if not already present or when user role is active
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token || isSuperAdmin) return;

    let isMounted = true;
    const fetchPerms = async () => {
      try {
        const res = await getUserProfile();
        let userPerms = res?.data?.user?.permissions;
        if (!userPerms && userRole && getRolePermissions) {
          const roleRes = await getRolePermissions(userRole);
          userPerms = roleRes?.data?.permissions || roleRes?.permissions;
        }
        if (userPerms && isMounted) {
          setPermissions(userPerms);
          localStorage.setItem("permissions", JSON.stringify(userPerms));
          setAuth((prev) => ({ ...prev, permissions: userPerms }));
        }
      } catch (err) {
        if (userRole && getRolePermissions) {
          try {
            const roleRes = await getRolePermissions(userRole);
            const userPerms = roleRes?.data?.permissions || roleRes?.permissions;
            if (userPerms && isMounted) {
              setPermissions(userPerms);
              localStorage.setItem("permissions", JSON.stringify(userPerms));
              setAuth((prev) => ({ ...prev, permissions: userPerms }));
            }
          } catch (rErr) {
            console.error("Error fetching permissions for role in Sidebar:", rErr);
          }
        }
      }
    };

    fetchPerms();

    return () => {
      isMounted = false;
    };
  }, [userRole, isSuperAdmin, setAuth]);

  const [permissionsVersion, setPermissionsVersion] = useState(0);

  useEffect(() => {
    const handlePermissionsUpdated = () => {
      setPermissionsVersion((v) => v + 1);
    };
    window.addEventListener('permissionsUpdated', handlePermissionsUpdated);
    window.addEventListener('storage', handlePermissionsUpdated);
    return () => {
      window.removeEventListener('permissionsUpdated', handlePermissionsUpdated);
      window.removeEventListener('storage', handlePermissionsUpdated);
    };
  }, []);

  // Helper to check permission for a specific matrix item ID or backend permission fallback
  const checkMatrixOrPerm = (matrixId, fallbackPerm) => {
    if (isSuperAdmin) return true;
    try {
      const savedMatrix = localStorage.getItem('permissions_matrix_v2');
      if (savedMatrix && userRole) {
        const matrix = JSON.parse(savedMatrix);
        const roleKey = Object.keys(matrix).find(
          (k) => k.toLowerCase() === userRole.toLowerCase()
        );
        if (roleKey && matrix[roleKey] && matrix[roleKey][matrixId] !== undefined) {
          return Boolean(matrix[roleKey][matrixId]?.view);
        }
      }
    } catch (e) {
      // ignore
    }
    return Boolean(fallbackPerm);
  };

  // Section & Sub-section display rules based on role permissions (add permission required)
  // Super Admin has full access across all modules
  const canAddRole = checkMatrixOrPerm('role_management', permissions?.roleManagement?.addRole);
  const canAddStaff = checkMatrixOrPerm('staff_management', permissions?.mentorManagement?.addMentor);
  const canAddIntern = checkMatrixOrPerm('intern_management', permissions?.studentManagement?.addStudent);
  const canAccessAdministration = canAddRole || canAddStaff || canAddIntern;

  const canAddCategory = checkMatrixOrPerm('categories', permissions?.categoryManagement?.addCategory);
  const canAddCourse = checkMatrixOrPerm('courses', permissions?.courseManagement?.addCourse);
  const canAccessCourse = canAddCategory || canAddCourse;

  const canAddModule = checkMatrixOrPerm('modules', permissions?.moduleManagement?.addModule);
  const canAddTopic = checkMatrixOrPerm('topics', permissions?.topicManagement?.addTopic);
  const canAccessSyllabus = canAddModule || canAddTopic;

  const canAddTask = checkMatrixOrPerm('task_management', permissions?.taskManagement?.addTask);
  const canAddMaterial = checkMatrixOrPerm('material', permissions?.materialManagement?.addMaterial);
  const canAddTaskEvaluation = checkMatrixOrPerm('task_evaluation', permissions?.taskEvaluation?.addTaskEvaluation || permissions?.taskEvaluation?.viewTaskEvaluation || permissions?.taskManagement?.editTask || permissions?.taskManagement?.addTaskEvaluation);
  const canAccessTask = canAddTask || canAddMaterial || canAddTaskEvaluation;

  const canAddBatch = checkMatrixOrPerm('batches', permissions?.batchManagement?.addBatch);
  const canAddTiming = checkMatrixOrPerm('timings', permissions?.scheduleTiming?.addTiming || permissions?.timingManagement?.addTiming);
  const canAddWeeklySchedule = checkMatrixOrPerm('weekly_schedule', permissions?.weeklySchedule?.addSchedule);
  const canAddMentorBatch = checkMatrixOrPerm('mentor_batches', permissions?.mentorBatches?.addMentorBatches || permissions?.mentorBatches?.viewMentorBatches || permissions?.mentorCard?.addMentorCard || permissions?.batchManagement?.addBatch);
  const canAccessSchedule = canAddBatch || canAddTiming || canAddWeeklySchedule || canAddMentorBatch;

  const canAddAttendance = checkMatrixOrPerm('student_attendance', permissions?.attendanceManagement?.addAttendance);
  const canAddLeaveRequest = checkMatrixOrPerm('leave_request', permissions?.leaveRequestManagement?.addLeaveRequest);
  const canAccessAttendance = canAddAttendance || canAddLeaveRequest;

  const canAddStaticPage = checkMatrixOrPerm('static_pages', permissions?.staticPage?.addPage);
  const canAddBranch = checkMatrixOrPerm('branch', permissions?.branchManagement?.addBranch);
  const canAddNotification = checkMatrixOrPerm('notification', permissions?.notificationManagement?.addNotification);
  const canAddSettings = checkMatrixOrPerm('settings', null) || permissions?.settingsManagement?.addSettings || permissions?.settingsManagement?.viewSettings || checkMatrixOrPerm('permissions', permissions?.roleManagement?.addRole);
  const canAccessSettings = canAddStaticPage || canAddBranch || canAddNotification || canAddSettings;

  const [openSections, setOpenSections] = useState({
    administration: true,
    course: false,
    syllabus: false,
    task: false,
    schedule: false,
    attendance: false,
    settings: false,
  });

  // Track active navigation item
  const [activeNavItem, setActiveNavItem] = useState('');

  const toggleSection = (section) => {
    setOpenSections(prevState => ({
      ...prevState,
      [section]: !prevState[section],
    }));
  };

  // Handle navigation item click
  const handleNavItemClick = (itemPath) => {
    setActiveNavItem(itemPath);
    // Close mobile menu when a link is clicked
    if (setIsMobileMenuOpen) {
      setIsMobileMenuOpen(false);
    }
  };

  // Automatically set active navigation item based on current URL
  useEffect(() => {
    setActiveNavItem(location.pathname);
  }, [location.pathname]);

  const handleLogout = async () => {
    try {
      // Clear localStorage
      localStorage.removeItem("accessToken");
      localStorage.removeItem("role");
      localStorage.removeItem("profileImage");
      localStorage.removeItem("name");
      localStorage.removeItem("permissions");

      // Clear Context API auth state
      setAuth({});

      // Clear Redux auth state
      dispatch(clearCredentials());

      // Navigate to login page
      navigate("/login");

      // Optional: Show success message
      console.log("Logged out successfully");
    } catch (error) {
      console.error("Logout error:", error);
      // Even if there's an error, still clear local data and redirect
      localStorage.clear();
      setAuth({});
      dispatch(clearCredentials());
      navigate("/login");
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setIsMobileMenuOpen && setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static
        w-64 shrink-0 bg-white p-6 pb-10 md:pb-6 shadow-md flex flex-col justify-between rounded-r-xl h-screen h-[100dvh] overflow-hidden z-50
        transform transition-transform duration-300 ease-in-out
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="overflow-y-auto flex-1 scrollbar-hide">
          <div className="flex items-center justify-center mb-6 md:mb-8">
            <img
              src={logo}
              alt="Softroniics Logo"
              className="h-10 w-auto object-contain mx-auto"
            />
          </div>
          <nav className="space-y-3 md:space-y-4">
            <Link
              to="/dashboard"
              onClick={() => handleNavItemClick('/dashboard')}
              className={`flex items-center font-medium p-2 rounded-lg transition-colors duration-200 ${activeNavItem === '/dashboard'
                ? 'bg-orange-100 text-orange-500'
                : 'text-gray-600 hover:text-orange-500 hover:bg-gray-100'
                }`}
            >
              <LayoutDashboard className="w-5 h-5 mr-3" />
              Dashboard
            </Link>

            {/* Administration Section */}
            {canAccessAdministration && (
              <div className={`font-medium ${openSections.administration ? 'text-orange-500' : 'text-gray-600'}`}>
                <div onClick={() => toggleSection('administration')} className="flex items-center cursor-pointer p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200">
                  <Users className="w-5 h-5 mr-3" />
                  Administration
                  <svg className={`ml-auto w-4 h-4 transform transition-transform duration-200 ${openSections.administration ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd"></path>
                  </svg>
                </div>
                {openSections.administration && (
                  <ul className="pl-8 mt-2 space-y-2 text-sm text-gray-500">
                    {/* Role Management */}
                    {canAddRole && (
                      <li>
                        <Link
                          to="/"
                          onClick={() => handleNavItemClick('/')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : ' font-semibold hover:bg-orange-50 hover:text-orange-600'
                            }`}
                        >
                          Role Management
                        </Link>
                      </li>
                    )}

                    {/* Staff Management */}
                    {canAddStaff && (
                      <li>
                        <Link
                          to="/staff-management"
                          onClick={() => handleNavItemClick('/staff-management')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/staff-management'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Staff Management
                        </Link>
                      </li>
                    )}

                    {/* Intern Management */}
                    {canAddIntern && (
                      <li>
                        <Link
                          to="/student-management"
                          onClick={() => handleNavItemClick('/student-management')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/student-management'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Intern Management
                        </Link>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            )}

            {/* Course Section */}
            {canAccessCourse && (
              <div className={`font-medium ${openSections.course ? 'text-orange-500' : 'text-gray-600'}`}>
                <div onClick={() => toggleSection('course')} className="flex items-center cursor-pointer p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200">
                  <Book className="w-5 h-5 mr-3" />
                  Course
                  <svg className={`ml-auto w-4 h-4 transform transition-transform duration-200 ${openSections.course ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd"></path>
                  </svg>
                </div>
                {openSections.course && (
                  <ul className="pl-8 mt-2 space-y-2 text-sm text-gray-500">
                    {canAddCategory && (
                      <li>
                        <Link
                          to="/category"
                          onClick={() => handleNavItemClick('/category')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/category'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Categories
                        </Link>
                      </li>
                    )}
                    {canAddCourse && (
                      <li>
                        <Link
                          to="/courses"
                          onClick={() => handleNavItemClick('/courses')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/courses'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Courses
                        </Link>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            )}

            {/* Syllabus Section */}
            {canAccessSyllabus && (
              <div className={`font-medium ${openSections.syllabus ? 'text-orange-500' : 'text-gray-600'}`}>
                <div onClick={() => toggleSection('syllabus')} className="flex items-center cursor-pointer p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200">
                  <FileText className="w-5 h-5 mr-3" />
                  Syllabus
                  <svg className={`ml-auto w-4 h-4 transform transition-transform duration-200 ${openSections.syllabus ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd"></path>
                  </svg>
                </div>
                {openSections.syllabus && (
                  <ul className="pl-8 mt-2 space-y-2 text-sm text-gray-500">
                    {canAddModule && (
                      <li>
                        <Link
                          to="/modules"
                          onClick={() => handleNavItemClick('/modules')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/modules'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Modules
                        </Link>
                      </li>
                    )}
                    {canAddTopic && (
                      <li>
                        <Link
                          to="/topics"
                          onClick={() => handleNavItemClick('/topics')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/topics'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Topics
                        </Link>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            )}

            {/* Task & Materials Section */}
            {canAccessTask && (
              <div className={`font-medium ${openSections.task ? 'text-orange-500' : 'text-gray-600'}`}>
                <div onClick={() => toggleSection('task')} className="flex items-center cursor-pointer p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200">
                  <SquarePen className="w-5 h-5 mr-3" />
                  Task & Materials
                  <svg className={`ml-auto w-4 h-4 transform transition-transform duration-200 ${openSections.task ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd"></path>
                  </svg>
                </div>
                {openSections.task && (
                  <ul className="pl-8 mt-2 space-y-2 text-sm text-gray-500">
                    {canAddTask && (
                      <li>
                        <Link
                          to="/task-management"
                          onClick={() => handleNavItemClick('/task-management')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/task-management'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Task
                        </Link>
                      </li>
                    )}
                    {canAddMaterial && (
                      <li>
                        <Link
                          to="/material"
                          onClick={() => handleNavItemClick('/material')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/material'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Material
                        </Link>
                      </li>
                    )}
                    {canAddTaskEvaluation && (
                      <li>
                        <Link
                          to="/task-evaluation"
                          onClick={() => handleNavItemClick('/task-evaluation')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/task-evaluation'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Task Evaluation
                        </Link>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            )}

            {/* Schedule Section */}
            {canAccessSchedule && (
              <div className={`font-medium ${openSections.schedule ? 'text-orange-500' : 'text-gray-600'}`}>
                <div onClick={() => toggleSection('schedule')} className="flex items-center cursor-pointer p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200">
                  <Calendar className="w-5 h-5 mr-3" />
                  Schedule
                  <svg className={`ml-auto w-4 h-4 transform transition-transform duration-200 ${openSections.schedule ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd"></path>
                  </svg>
                </div>
                {openSections.schedule && (
                  <ul className="pl-8 mt-2 space-y-2 text-sm text-gray-500">
                    {canAddBatch && (
                      <li>
                        <Link
                          to="/batches"
                          onClick={() => handleNavItemClick('/batches')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/batches'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Batches
                        </Link>
                      </li>
                    )}
                    {canAddTiming && (
                      <li>
                        <Link
                          to="/timings"
                          onClick={() => handleNavItemClick('/timings')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/timings'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Timings
                        </Link>
                      </li>
                    )}
                    {canAddWeeklySchedule && (
                      <li>
                        <Link
                          to="/weekly-schedule"
                          onClick={() => handleNavItemClick('/weekly-schedule')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/weekly-schedule'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Weekly Schedule
                        </Link>
                      </li>
                    )}
                    {canAddMentorBatch && (
                      <li>
                        <Link
                          to="/mentor-batches"
                          onClick={() => handleNavItemClick('/mentor-batches')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/mentor-batches'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Mentor Batches
                        </Link>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            )}

            {/* Attendance Section */}
            {canAccessAttendance && (
              <div className={`font-medium ${openSections.attendance ? 'text-orange-500' : 'text-gray-600'}`}>
                <div onClick={() => toggleSection('attendance')} className="flex items-center cursor-pointer p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200">
                  <Calendar className="w-5 h-5 mr-3" />
                  Attendance
                  <svg className={`ml-auto w-4 h-4 transform transition-transform duration-200 ${openSections.attendance ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd"></path>
                  </svg>
                </div>
                {openSections.attendance && (
                  <ul className="pl-8 mt-2 space-y-2 text-sm text-gray-500">
                    {canAddAttendance && (
                      <li>
                        <Link
                          to="/student-attendance"
                          onClick={() => handleNavItemClick('/student-attendance')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/student-attendance'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Student Attendance
                        </Link>
                      </li>
                    )}
                    {canAddLeaveRequest && (
                      <li>
                        <Link
                          to="/leave-request"
                          onClick={() => handleNavItemClick('/leave-request')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/leave-request'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Leave Request
                        </Link>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            )}

            {/* Settings Section */}
            {canAccessSettings && (
              <div className={`font-medium ${openSections.settings ? 'text-orange-500' : 'text-gray-600'}`}>
                <div onClick={() => toggleSection('settings')} className="flex items-center cursor-pointer p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200">
                  <Settings className="w-5 h-5 mr-3" />
                  Settings
                  <svg className={`ml-auto w-4 h-4 transform transition-transform duration-200 ${openSections.settings ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd"></path>
                  </svg>
                </div>
                {openSections.settings && (
                  <ul className="pl-8 mt-2 space-y-2 text-sm text-gray-500">
                    {canAddStaticPage && (
                      <li>
                        <Link
                          to="/static-pages"
                          onClick={() => handleNavItemClick('/static-pages')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/static-pages'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Static Page
                        </Link>
                      </li>
                    )}
                    {canAddBranch && (
                      <li>
                        <Link
                          to="/branch"
                          onClick={() => handleNavItemClick('/branch')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/branch'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Branch
                        </Link>
                      </li>
                    )}
                    {canAddNotification && (
                      <li>
                        <Link
                          to="/notification"
                          onClick={() => handleNavItemClick('/notification')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${activeNavItem === '/notification'
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Notification
                        </Link>
                      </li>
                    )}
                    {canAddSettings && (
                      <li>
                        <Link
                          to="/settings"
                          onClick={() => handleNavItemClick('/settings')}
                          className={`block py-1 px-2 rounded-md transition-colors duration-200 ${['/settings', '/detailssettings', '/details-settings', '/detaislsettings', '/detaisl-settings'].includes(activeNavItem)
                            ? 'bg-orange-100 text-orange-600 font-semibold'
                            : 'hover:text-orange-500 hover:bg-orange-50'
                            }`}
                        >
                          Settings
                        </Link>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            )}

          </nav>
        </div>

        <div className="mt-2 md:mt-8 mb-6 md:mb-0 flex-shrink-0 pt-3 md:pt-4 border-t border-gray-200">
          <button
            onClick={handleLogout}
            className="flex items-center text-red-500 font-medium p-2 rounded-lg transition-colors duration-200 hover:bg-red-50 hover:text-red-600 w-full text-left"
          >
            <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            Log Out
          </button>
        </div>

        {/* Mobile Close Button */}
        <button
          onClick={() => setIsMobileMenuOpen && setIsMobileMenuOpen(false)}
          className="lg:hidden absolute top-4 right-4 p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </aside>
    </>
  );
};

export default Sidebar;

const Navbar = ({ headData, activeTab, children }) => {
  const navigate = useNavigate();
  const { setAuth } = useAuth();
  const dispatch = useAppDispatch();

  // Get user data from localStorage
  const userName = localStorage.getItem("name") || "User";
  const userRole = localStorage.getItem("role") || "Branch Admin";
  const userImage = localStorage.getItem("profileImage");

  const handleLogout = async () => {
    try {
      // Clear localStorage
      localStorage.removeItem("accessToken");
      localStorage.removeItem("role");
      localStorage.removeItem("profileImage");
      localStorage.removeItem("name");
      localStorage.removeItem("permissions");

      // Clear Context API auth state
      setAuth({});

      // Clear Redux auth state
      dispatch(clearCredentials());

      // Navigate to login page
      navigate("/login");

      console.log("Logged out successfully");
    } catch (error) {
      console.error("Logout error:", error);
      // Even if there's an error, still clear local data and redirect
      localStorage.clear();
      setAuth({});
      dispatch(clearCredentials());
      navigate("/login");
    }
  };

  return (
    <div className="sticky top-0 -mt-3 pt-3 pb-3 z-30 bg-gray-100 -mx-3 px-3 mb-6 border-b border-gray-200">
      <header className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${children ? 'mb-4' : ''}`}>
        <div className="flex flex-col">
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-800">{headData}</h1>
          <p className="text-xs sm:text-sm text-gray-500">{headData} &gt; {activeTab}</p>
        </div>
        <div className="flex items-center space-x-4 border border-gray-600 rounded-md p-2 w-full sm:w-auto">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center">
              {userImage ? (
                <img
                  src={userImage}
                  alt="Profile"
                  className="w-10 h-10 rounded-full object-cover"
                />
              ) : (
                <RxPerson />
              )}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-gray-800">{userName}</span>
              <span className="text-sm text-gray-500">{userRole}</span>
            </div>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
};

export { Navbar }; 

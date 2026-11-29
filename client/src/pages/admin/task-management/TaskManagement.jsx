import React, { useState, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom';
import Tabs from '../../../components/button/Tabs';
import { Navbar } from '../../../components/admin/AdminNavBar';
// import useAxiosPrivate from '../../../hooks/useAxiosPrivate';
import AdminService from '../../../services/admin-api-service/AdminService';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const TaskManagement = () => {
  const navigate = useNavigate();

  // State to manage the active tab. 'tasks-list' is the default.
  const [activeTab, setActiveTab] = useState('tasks-list');
  const [tasks, setTasks] = useState([]);
  const [batches, setBatches] = useState([]);
  const [modules, setModules] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [courseSearchTerm, setCourseSearchTerm] = useState('');
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [branches, setBranches] = useState([]);
  const [branchesLoading, setBranchesLoading] = useState(false);
  const [selectedBranches, setSelectedBranches] = useState([]);
  const [isBranchDropdownOpen, setIsBranchDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [batchesLoading, setBatchesLoading] = useState(false);
  const [modulesLoading, setModulesLoading] = useState(false);
  const [mentorsLoading, setMentorsLoading] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingTask, setEditingTask] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [formData, setFormData] = useState({});
  const [interns, setInterns] = useState([]);
  const [internsLoading, setInternsLoading] = useState(false);
  const [internSearchTerm, setInternSearchTerm] = useState('');
  const [selectedInterns, setSelectedInterns] = useState([]);
  const [batchSearchTerm, setBatchSearchTerm] = useState('');
  const [selectedBatches, setSelectedBatches] = useState([]);
  const [categorySearchTerm, setCategorySearchTerm] = useState('');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [notification, setNotification] = useState({
    show: false,
    type: 'success', // 'success', 'error', 'info'
    title: '',
    message: ''
  });
  const [errors, setErrors] = useState({});

  // View modal state
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewingTask, setViewingTask] = useState(null);
  const [attachmentPreview, setAttachmentPreview] = useState(null);
  const [isModuleDropdownOpen, setIsModuleDropdownOpen] = useState(false);
  const [isMentorDropdownOpen, setIsMentorDropdownOpen] = useState(false);


  const [pageSize, setPageSize] = useState(5);
  // Pagination state
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalCount: 0,
    hasNextPage: false,
    hasPrevPage: false,
    limit: 5
  });
  const [filters, setFilters] = useState({
    taskType: '',
    status: '',
    audience: '',
    branch: ''
  });
  const defaultBranchSet = useRef(false);
  const batchesFetchedRef = useRef(false);
  const internsFetchedRef = useRef(false);
  const categoriesFetchedRef = useRef(false);
  const coursesFetchedRef = useRef(false);

  // const axiosPrivate = useAxiosPrivate();

  const tabOptions = [
    { value: "tasks-list", label: "Tasks List" },
    { value: "new-task", label: "New Task" }
  ];

  const headData = "Task Management"

  // Notification helper functions
  const showNotification = (type, title, message) => {
    setNotification({
      show: true,
      type,
      title,
      message
    });
  };

  const hideNotification = () => {
    setNotification({
      show: false,
      type: 'success',
      title: '',
      message: ''
    });
  };

  // SVG icons, converted to React components for reusability.
  const DashboardIcon = () => (
    <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 01-1 1h-3m-6 0a1 1 0001 1h-3m0-11v10a1 1 01-1 1h-3m-6 0a1 1 0001 1h-3"></path></svg>
  );

  const AdministrationIcon = () => (
    <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.402 2.572-1.065z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 01-6 0 3 3 016 0z"></path></svg>
  );

  const CourseManagementIcon = () => (
    <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.433 9.496 5 8 5c-4 0-8 3-8 8s4 8 8 8c.94 0 1.841-.213 2.684-.606m3.56-5.894C15.687 7.159 15.589 8 15 8s-1.5-.5-1.5-.5V5a2 2 00-2-2h-2c-1.5 0-2 1-2 2v2.5M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.402 2.572-1.065z"></path></svg>
  );

  const SyllabusIcon = () => (
    <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2-2v4m-6-4h.01M21 12a9 9 01-18 0 9 9 0118 0z"></path></svg>
  );

  const TaskManagementIcon = () => (
    <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
  );

  const ScheduleIcon = () => (
    <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h.01M7 12h.01M11 12h.01M15 12h.01M21 12h.01M4.75 6.25v10.5a.75.75 0 00.75.75h14a.75.75 0 00.75-.75V6.25a.75.75 0 00-.75-.75h-14a.75.75 0 00-.75.75z"></path></svg>
  );

  const SettingsIcon = () => (
    <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.433 9.496 5 8 5c-4 0-8 3-8 8s4 8 8 8c.94 0 1.841-.213 2.684-.606m3.56-5.894C15.687 7.159 15.589 8 15 8s-1.5-.5-1.5-.5V5a2 2 00-2-2h-2c-1.5 0-2 1-2 2v2.5M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.402 2.572-1.065z"></path></svg>
  );

  const LogOutIcon = () => (
    <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 01-3 3H6a3 3 01-3-3V7a3 3 013-3h4a3 3 013 3v1"></path></svg>
  );

  const UserIcon = () => (
    <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 01-4-4A4 4 014 7v10a4 4 014 4h8a4 4 014-4V7a4 4 01-4-4z"></path></svg>
  );

  const ExportIcon = () => (
    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0006 0v-1m-4-4l4-4m0 0l4 4m-4-4v12"></path></svg>
  );

  const CalendarIcon = () => (
    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h.01M7 12h.01M11 12h.01M15 12h.01M21 12h.01M4.75 6.25v10.5a.75.75 0 00.75.75h14a.75.75 0 00.75-.75V6.25a.75.75 0 00-.75-.75h-14a.75.75 0 00-.75.75z"></path></svg>
  );

  const UploadIcon = () => (
    <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0006 0v-1m-4-4l4-4m0 0l4 4m-4-4v12"></path></svg>
  );

  const { getBatchesData, getModulesData, getStaffData, getTasksData, putTasksData, postTasksData, getInternsData, getCategoriesData, getCoursesData, deleteTasksData, downloadTaskAttachment, getBranchesData, getTaskMentorsData } = AdminService();

  // API functions to fetch data
  const fetchTasks = async (page = 1, search = '', taskType = '', status = '', audience = '', branch = '', limit = pageSize) => {
    try {
      setLoading(true);
      setError('');

      const currentLimit = limit || pageSize || 5;
      // Build query parameters
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: currentLimit.toString()
      });

      if (search) queryParams.append('search', search);
      if (taskType) queryParams.append('taskType', taskType);
      if (status) queryParams.append('status', status);
      if (audience) queryParams.append('audience', audience);
      if (branch) queryParams.append('branch', branch);

      const res = await getTasksData(queryParams.toString());
      console.log("tasks data==", res.data);
      const tasksData = res?.data || [];
      if (Array.isArray(tasksData)) {
        // Log the first task to see its structure
        if (tasksData.length > 0) {
          console.log("First task structure:", tasksData[0]);
          console.log("First task batches:", tasksData[0].batches);
          console.log("First task categories:", tasksData[0].categories);
          console.log("First task individualInterns:", tasksData[0].individualInterns);
        }
        setTasks(tasksData);
      } else {
        setTasks([]);
      }

      // Update pagination state
      if (res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err) {
      showNotification('error', 'Error', err?.response?.data?.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const fetchBatches = async () => {
    try {
      setBatchesLoading(true);
      // const res = await axiosPrivate.get('http://localhost:3000/api/batches');
      const res = await getBatchesData('page=1&limit=10000');
      const batchesData = res?.data || [];
      if (Array.isArray(batchesData)) {
        setBatches(batchesData);
      } else {
        setBatches([]);
      }
    } catch (err) {
      console.error('Failed to load batches:', err);
      setBatches([
        { _id: '1', batchName: 'Choose Batch' }
      ]);
    } finally {
      batchesFetchedRef.current = true;
      setBatchesLoading(false);
    }
  };

  const fetchModules = async () => {
    try {
      console.log("fetchModules");

      setModulesLoading(true);
      // const res = await axiosPrivate.get('http://localhost:3000/api/module');
      const res = await getModulesData('page=1&limit=10000');
      console.log("modules==", res.data);

      const modulesData = res?.data || [];
      if (Array.isArray(modulesData)) {
        setModules(modulesData);
      } else {
        setModules([]);
      }
    } catch (err) {
      console.error('Failed to load modules:', err);
      setModules([
        { _id: '1', moduleName: 'Choose Module' }
      ]);
    } finally {
      setModulesLoading(false);
    }
  };

  const fetchMentors = async () => {
    try {
      setMentorsLoading(true);
      // Fetch all mentors across all branches using dedicated endpoint
      const res = await getTaskMentorsData('branch=all');
      const mentorsData = res?.data || [];
      if (Array.isArray(mentorsData)) {
        console.log("All mentors loaded:", mentorsData.length, mentorsData);
        setMentors(mentorsData);
      } else {
        setMentors([]);
      }
    } catch (err) {
      console.error('Failed to load mentors from task endpoint, falling back to staff API:', err);
      try {
        const res = await getStaffData('page=1&limit=10000&all=true&includeSelf=true');
        const staffData = res?.data || [];
        if (Array.isArray(staffData)) {
          const mentorsData = staffData.filter(staff => {
            const roleName = staff.role?.role?.toLowerCase();
            return roleName === 'mentor' || staff.typeOfEmployee === 'Mentor';
          });
          setMentors(mentorsData);
        }
      } catch (fallbackErr) {
        console.error('Failed to load mentors:', fallbackErr);
        setMentors([]);
      }
    } finally {
      setMentorsLoading(false);
    }
  };

  const fetchInterns = async () => {
    try {
      setInternsLoading(true);
      const res = await getInternsData('page=1&limit=10000&courseStatus=Ongoing');
      const internsData = res?.data || [];
      if (Array.isArray(internsData)) {
        setInterns(internsData);
      } else {
        setInterns([]);
      }
    } catch (err) {
      console.error('Failed to load interns:', err);
      setInterns([]);
    } finally {
      internsFetchedRef.current = true;
      setInternsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      setCategoriesLoading(true);
      const res = await getCategoriesData('page=1&limit=10000');
      const categoriesData = res?.data || [];
      if (Array.isArray(categoriesData)) {
        setCategories(categoriesData);
      } else {
        setCategories([]);
      }
    } catch (err) {
      console.error('Failed to load categories:', err);
      setCategories([]);
    } finally {
      categoriesFetchedRef.current = true;
      setCategoriesLoading(false);
    }
  };

  const fetchCourses = async () => {
    try {
      setCoursesLoading(true);
      const res = await getCoursesData('page=1&limit=10000');
      const coursesData = res?.data || [];
      if (Array.isArray(coursesData)) {
        setCourses(coursesData);
      } else {
        setCourses([]);
      }
    } catch (err) {
      console.error('Failed to load courses:', err);
      setCourses([]);
    } finally {
      coursesFetchedRef.current = true;
      setCoursesLoading(false);
    }
  };

  const fetchBranches = async () => {
    try {
      setBranchesLoading(true);
      const res = await getBranchesData();
      const branchesData = (res?.data || []).filter(b => b.isActive !== false);
      setBranches(branchesData);
    } catch (err) {
      console.error('Failed to load branches:', err);
      setBranches([]);
    } finally {
      setBranchesLoading(false);
    }
  };

  // Pagination handlers
  const handleLimitChange = (newLimit) => {
    if (newLimit === pageSize) return;
    setPageSize(newLimit);
    setPagination(prev => ({ ...prev, limit: newLimit, currentPage: 1 }));
    fetchTasks(1, searchTerm, filters.taskType, filters.status, filters.audience, filters.branch, newLimit);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination(prev => ({ ...prev, currentPage: newPage }));
      fetchTasks(newPage, searchTerm, filters.taskType, filters.status, filters.audience, filters.branch, pageSize);
    }
  };

  const handleSearchChange = (value) => {
    setSearchTerm(value);
  };

  const handleFilterChange = (filterType, value) => {
    setFilters(prev => {
      const newFilters = {
        ...prev,
        [filterType]: value
      };
      fetchTasks(1, searchTerm, newFilters.taskType, newFilters.status, newFilters.audience, newFilters.branch);
      return newFilters;
    });
  };

  const handleExport = async () => {
    try {
      setLoading(true);
      setError('');

      const queryParams = new URLSearchParams({ page: '1', limit: '10000' });
      if (filters.taskType) queryParams.append('taskType', filters.taskType);
      if (filters.status) queryParams.append('status', filters.status);
      if (filters.audience) queryParams.append('audience', filters.audience);
      if (filters.branch) queryParams.append('branch', filters.branch);
      if (searchTerm) queryParams.append('search', searchTerm);

      const res = await getTasksData(queryParams.toString());
      const allTasks = res?.data || [];
      if (!Array.isArray(allTasks) || allTasks.length === 0) {
        showNotification('error', 'Export Failed', 'No tasks found to export');
        return;
      }

      const doc = new jsPDF('landscape', 'mm', 'a4');

      // Title
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(247, 147, 30);
      const title = 'Tasks Report';
      const pageWidth = doc.internal.pageSize.getWidth();
      const titleWidth = doc.getTextWidth(title);
      doc.text(title, (pageWidth - titleWidth) / 2, 15);

      // Meta
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      const exportedOn = `Exported on: ${new Date().toLocaleDateString('en-GB')}`;
      const totalText = `Total Tasks: ${allTasks.length}`;
      const exportedOnWidth = doc.getTextWidth(exportedOn);
      const totalWidth = doc.getTextWidth(totalText);
      doc.text(exportedOn, (pageWidth - exportedOnWidth) / 2, 22);
      doc.text(totalText, (pageWidth - totalWidth) / 2, 27);

      // Mentor resolver
      const resolveMentor = (task) => {
        if (!task.assignedMentor) return 'N/A';
        if (typeof task.assignedMentor === 'object') return task.assignedMentor.fullName || 'N/A';
        const m = mentors.find(x => x._id === task.assignedMentor);
        return m?.fullName || task.assignedMentor;
      };

      // Table data
      const tableData = allTasks.map(t => [
        t.title || 'N/A',
        t.taskType || 'N/A',
        t.module || 'N/A',
        resolveMentor(t),
        t.audience || 'N/A',
        t.status || 'N/A',
        t.dueDate ? new Date(t.dueDate).toLocaleDateString('en-GB') : 'N/A',
        t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-GB') : 'N/A'
      ]);

      autoTable(doc, {
        startY: 35,
        head: [['Title', 'Type', 'Module', 'Mentor', 'Audience', 'Status', 'Due Date', 'Created']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [247, 147, 30], textColor: 255, fontStyle: 'bold', fontSize: 9 },
        columnStyles: {
          0: { cellWidth: 'auto', halign: 'left', fontSize: 8 },
          1: { cellWidth: 'auto', halign: 'left', fontSize: 8 },
          2: { cellWidth: 'auto', halign: 'left', fontSize: 8 },
          3: { cellWidth: 'auto', halign: 'left', fontSize: 8 },
          4: { cellWidth: 'auto', halign: 'left', fontSize: 8 },
          5: { cellWidth: 'auto', halign: 'left', fontSize: 8 },
          6: { cellWidth: 'auto', halign: 'center', fontSize: 8 },
          7: { cellWidth: 'auto', halign: 'center', fontSize: 8 },
        },
        styles: { fontSize: 8, cellPadding: 3, overflow: 'linebreak', lineWidth: 0.1 },
        margin: { left: 10, right: 10 },
        tableWidth: 'auto'
      });

      // Page numbers
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(128, 128, 128);
        const text = `Page ${i} of ${pageCount}`;
        const textWidth = doc.getTextWidth(text);
        doc.text(text, (pageWidth - textWidth) / 2, doc.internal.pageSize.getHeight() - 8);
      }

      doc.save(`tasks_export_${new Date().toISOString().split('T')[0]}.pdf`);
      showNotification('success', 'Export Successful', `Exported ${allTasks.length} tasks to PDF successfully`);
    } catch (err) {
      console.error('Tasks export error:', err);
      showNotification('error', 'Export Failed', 'Failed to export tasks. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleDownloadAttachment = async (task) => {
    if (!task || !task.attachments) return;

    try {
      showNotification('info', 'Downloading', 'Starting download of task attachment...');
      const response = await downloadTaskAttachment(task._id);

      // Get filename from header or construct a beautiful safe one
      let filename = 'task_attachment';
      const contentDisposition = response.headers['content-disposition'];
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
        if (filenameMatch && filenameMatch[1]) {
          filename = filenameMatch[1];
        }
      } else {
        const fileUrl = task.attachments;
        const urlParts = fileUrl.split('/');
        const originalFilename = urlParts[urlParts.length - 1] || 'attachment';
        const safeName = task.title ? task.title.replace(/[^a-z0-9]/gi, '_') : 'Task';
        const ext = originalFilename.includes('.') ? originalFilename.substring(originalFilename.lastIndexOf('.')) : '';
        filename = `${safeName}_Attachment${ext}`;
      }

      // Create blob URL and trigger download
      const blob = new Blob([response.data], { type: response.headers['content-type'] });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();

      // Clean up
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
      showNotification('success', 'Download Successful', 'Task attachment downloaded successfully.');
    } catch (err) {
      console.error('Failed to download task attachment:', err);
      showNotification('error', 'Download Failed', err?.response?.data?.message || 'Failed to download task attachment.');
    }
  };

  const handleViewAttachment = async (taskOrUrl) => {
    if (!taskOrUrl) return;

    // If it's a string URL
    if (typeof taskOrUrl === 'string') {
      if (taskOrUrl.startsWith('blob:')) {
        window.open(taskOrUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      if (editingTask && editingTask._id) {
        try {
          setLoading(true);
          const response = await downloadTaskAttachment(editingTask._id);
          const blob = new Blob([response.data], {
            type: response.headers['content-type'] || 'application/pdf'
          });
          const url = URL.createObjectURL(blob);
          window.open(url, '_blank', 'noopener,noreferrer');
          setLoading(false);
        } catch (error) {
          setLoading(false);
          window.open(taskOrUrl, '_blank', 'noopener,noreferrer');
        }
        return;
      }
      window.open(taskOrUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    // If it's a task object
    try {
      setLoading(true);
      const response = await downloadTaskAttachment(taskOrUrl._id);
      const blob = new Blob([response.data], {
        type: response.headers['content-type'] || 'application/pdf'
      });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      setLoading(false);
    } catch (error) {
      setLoading(false);
      console.error('Error viewing attachment:', error);
      showNotification('error', 'View Error', 'Failed to view attachment. Please try again.');
    }
  };

  // Cleanup object URLs to avoid memory leaks
  useEffect(() => {
    return () => {
      if (attachmentPreview && attachmentPreview.startsWith('blob:')) {
        URL.revokeObjectURL(attachmentPreview);
      }
    };
  }, [attachmentPreview]);

  // Load data when component mounts
  useEffect(() => {
    fetchTasks(pagination.currentPage, searchTerm, filters.taskType, filters.status, filters.audience, filters.branch);
    fetchBatches();
    fetchModules();
    fetchMentors();
    fetchBranches();
  }, []);

  // Close branch, module and mentor dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isBranchDropdownOpen && !event.target.closest('.branch-dropdown-container')) {
        setIsBranchDropdownOpen(false);
      }
      if (isModuleDropdownOpen && !event.target.closest('.module-dropdown-container')) {
        setIsModuleDropdownOpen(false);
      }
      if (isMentorDropdownOpen && !event.target.closest('.mentor-dropdown-container')) {
        setIsMentorDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isBranchDropdownOpen, isModuleDropdownOpen, isMentorDropdownOpen]);

  // Automatically clear selected audience items (batches, categories, interns) that do not belong to the selected branches
  useEffect(() => {
    if (activeTab !== 'new-task') return;
    if (isEditMode) return; // In edit mode, initial audience data is already set from the task

    if (selectedBranches.length > 0) {
      // Clear batches
      setSelectedBatches(prev => {
        const filtered = prev.filter(batch => {
          const branchId = batch.branch?._id || batch.branch;
          return !branchId || selectedBranches.some(b => (b._id || b).toString() === branchId.toString());
        });
        return filtered.length === prev.length ? prev : filtered;
      });

      // Clear interns
      setSelectedInterns(prev => {
        const filtered = prev.filter(intern => {
          const branchId = intern.branch?._id || intern.branch;
          return !branchId || selectedBranches.some(b => (b._id || b).toString() === branchId.toString());
        });
        return filtered.length === prev.length ? prev : filtered;
      });

      // Clear categories
      setSelectedCategories(prev => {
        const filtered = prev.filter(category => {
          const catBranches = category.branch || [];
          if (catBranches.length === 0) return true; // Global category/No branch restriction
          return catBranches.some(cb => {
            const cbId = cb?._id || cb;
            return selectedBranches.some(b => (b._id || b).toString() === cbId.toString());
          });
        });
        return filtered.length === prev.length ? prev : filtered;
      });

      // Clear courses
      setSelectedCourses(prev => {
        const filtered = prev.filter(course => {
          const branchId = course.branch?._id || course.branch;
          if (!branchId) return true;
          return selectedBranches.some(b => (b._id || b).toString() === branchId.toString());
        });
        return filtered.length === prev.length ? prev : filtered;
      });

      // Fetch data based on active audience type ONLY if not already loaded!
      if ((formData.audience === 'Individual interns' || formData.audience === 'All interns') && !internsFetchedRef.current && !internsLoading) {
        fetchInterns();
      } else if (formData.audience === 'By batches' && !batchesFetchedRef.current && !batchesLoading) {
        fetchBatches();
      } else if (formData.audience === 'By Category' && !categoriesFetchedRef.current && !categoriesLoading) {
        fetchCategories();
      } else if (formData.audience === 'By Courses' && !coursesFetchedRef.current && !coursesLoading) {
        fetchCourses();
      }
    } else {
      // If no branches are selected (and not in edit mode), clear all audience selections and reset audience form field
      setSelectedBatches([]);
      setSelectedCategories([]);
      setSelectedInterns([]);
      setSelectedCourses([]);
      setFormData(prev => (prev.audience ? { ...prev, audience: "" } : prev));
    }
  }, [selectedBranches, formData.audience, activeTab, isEditMode]);

  // Set default branch filter based on user role and details once mentors/staff list and branches are loaded
  useEffect(() => {
    if (branches.length === 0) return;
    if (defaultBranchSet.current) return;

    const role = localStorage.getItem("role")?.toLowerCase() || "";
    if (role === "super admin") {
      const calicutBranch = branches.find(b => b.branchName?.toLowerCase().includes("calicut"));
      const defaultBranch = calicutBranch ? calicutBranch._id : branches[0]._id;
      setFilters(prev => ({ ...prev, branch: defaultBranch }));
      fetchTasks(1, searchTerm, filters.taskType, filters.status, filters.audience, defaultBranch);
      defaultBranchSet.current = true;
    } else {
      let ownBranchId = localStorage.getItem("branch");
      if (ownBranchId && ownBranchId !== "undefined" && ownBranchId !== "null") {
        setFilters(prev => ({ ...prev, branch: ownBranchId }));
        fetchTasks(1, searchTerm, filters.taskType, filters.status, filters.audience, ownBranchId);
        defaultBranchSet.current = true;
      } else {
        // Fallback: fetch dynamically
        adminService.getUserProfile().then(profileRes => {
          const profileBranch = profileRes?.data?.user?.branch;
          if (profileBranch) {
            const profileBranchId = typeof profileBranch === 'object' ? profileBranch._id : profileBranch;
            localStorage.setItem("branch", profileBranchId);
            setFilters(prev => ({ ...prev, branch: profileBranchId }));
            fetchTasks(1, searchTerm, filters.taskType, filters.status, filters.audience, profileBranchId);
            defaultBranchSet.current = true;
          }
        }).catch(err => console.error("Error fetching branch fallback:", err));
      }
    }
  }, [branches]);

  // Automatically select all ongoing interns of selected branches when 'All interns' is selected
  useEffect(() => {
    if (formData.audience === 'All interns' && interns.length > 0) {
      const ongoingInterns = interns.filter(intern => {
        const branchId = intern.branch?._id || intern.branch;
        const matchesBranch = selectedBranches.some(b => b._id === branchId);
        return intern.courseStatus === 'Ongoing' && matchesBranch;
      });
      setSelectedInterns(ongoingInterns);
    }
  }, [formData.audience, interns, selectedBranches]);

  const isFirstRender = useRef(true);

  // Handle search and filter changes with debounce
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const timeoutId = setTimeout(() => {
      fetchTasks(1, searchTerm, filters.taskType, filters.status, filters.audience, filters.branch, pageSize);
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  // Handle data population when editing task and data becomes available (isolated per entity)
  useEffect(() => {
    if (!isEditMode || !editingTask) return;

    if (editingTask.audience === "By batches" && editingTask.batches?.length > 0 && batches.length > 0) {
      setSelectedBatches(prev => {
        const hasAllNames = prev.length > 0 && prev.every(b => b && b._id && b.batchName);
        if (hasAllNames) return prev;

        return editingTask.batches.map(batch => {
          const batchId = typeof batch === 'object' ? batch._id : batch;
          const found = batches.find(b => b._id === batchId);
          if (found) return found;
          if (typeof batch === 'object' && batch._id) return batch;
          return { _id: batchId, batchName: 'Batch' };
        }).filter(Boolean);
      });
    }
  }, [isEditMode, editingTask?._id, batches]);

  useEffect(() => {
    if (!isEditMode || !editingTask) return;

    if (editingTask.audience === "By Category" && editingTask.categories?.length > 0 && categories.length > 0) {
      setSelectedCategories(prev => {
        const hasAllNames = prev.length > 0 && prev.every(c => c && c._id && c.categoryName);
        if (hasAllNames) return prev;

        return editingTask.categories.map(category => {
          const categoryId = typeof category === 'object' ? category._id : category;
          const found = categories.find(c => c._id === categoryId);
          if (found) return found;
          if (typeof category === 'object' && category._id) return category;
          return { _id: categoryId, categoryName: 'Category' };
        }).filter(Boolean);
      });
    }
  }, [isEditMode, editingTask?._id, categories]);

  useEffect(() => {
    if (!isEditMode || !editingTask) return;

    if (editingTask.audience === "By Courses" && editingTask.courses?.length > 0 && courses.length > 0) {
      setSelectedCourses(prev => {
        const hasAllNames = prev.length > 0 && prev.every(c => c && c._id && c.courseName);
        if (hasAllNames) return prev;

        return editingTask.courses.map(course => {
          const courseId = typeof course === 'object' ? course._id : course;
          const found = courses.find(c => c._id === courseId);
          if (found) return found;
          if (typeof course === 'object' && course._id) return course;
          return { _id: courseId, courseName: 'Course' };
        }).filter(Boolean);
      });
    }
  }, [isEditMode, editingTask?._id, courses]);

  useEffect(() => {
    if (!isEditMode || !editingTask) return;

    if (editingTask.audience === "Individual interns" && editingTask.individualInterns?.length > 0 && interns.length > 0) {
      setSelectedInterns(prev => {
        const hasAllNames = prev.length > 0 && prev.every(i => i && i._id && i.fullName);
        if (hasAllNames) return prev;

        return editingTask.individualInterns.map(intern => {
          const internId = typeof intern === 'object' ? intern._id : intern;
          const found = interns.find(i => i._id === internId);
          if (found) return found;
          if (typeof intern === 'object' && intern._id) return intern;
          return { _id: internId, fullName: 'Intern' };
        }).filter(Boolean);
      });
    }
  }, [isEditMode, editingTask?._id, interns]);

  useEffect(() => {
    if (!isEditMode || !editingTask) return;

    if (editingTask.branch?.length > 0 && branches.length > 0) {
      setSelectedBranches(prev => {
        const hasAllNames = prev.length > 0 && prev.every(b => b && b._id && b.branchName);
        if (hasAllNames) return prev;

        return editingTask.branch.map(br => {
          const branchId = typeof br === 'object' ? br._id : br;
          const found = branches.find(b => b._id === branchId);
          if (found) return found;
          if (typeof br === 'object' && br._id) return br;
          return { _id: branchId, branchName: 'Branch' };
        }).filter(Boolean);
      });
    }
  }, [isEditMode, editingTask?._id, branches]);

  // Clear messages when switching tabs
  useEffect(() => {
    setError('');
    setSuccess('');
  }, [activeTab]);

  // No client-side filtering needed - server handles it

  const handleEditTask = (task) => {
    setErrors({});
    setEditingTask(task);
    setIsEditMode(true);

    // Find mentor name from mentor ID
    const mentorName = task.assignedMentor ?
      (typeof task.assignedMentor === 'object' ? task.assignedMentor.fullName :
        mentors.find(mentor => mentor._id === task.assignedMentor)?.fullName || '') : '';

    setFormData({
      title: task.title || "",
      taskType: task.taskType || "",
      module: task.module || "",
      assignedMentor: mentorName,
      startDate: task.startDate ? new Date(task.startDate).toISOString().split('T')[0] : "",
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : "",
      description: task.description || "",
      attachments: task.attachments || null, // Store as URL string or null
      totalMarks: task.totalMarks || "",
      status: task.status || "",
      audience: task.audience || "",
    });
    setAttachmentPreview(task.attachments || null);

    // Set selected branches based on task data
    let selectedBranchObjects = [];
    if (task.branch && task.branch.length > 0) {
      console.log('Task branches data:', task.branch);
      selectedBranchObjects = task.branch.map(br => {
        const branchId = typeof br === 'object' ? br._id : br;
        return branches.find(b => b._id === branchId) || (typeof br === 'object' ? br : { _id: branchId });
      }).filter(Boolean);
    }
    setSelectedBranches(selectedBranchObjects);

    // Set selected items based on task data and audience type
    let selectedBatchObjects = [];
    if (task.audience === "By batches" && task.batches && task.batches.length > 0) {
      console.log('Task batches data:', task.batches);
      selectedBatchObjects = task.batches.map(batch => {
        const batchId = typeof batch === 'object' ? batch._id : batch;
        return batches.find(b => b._id === batchId) || (typeof batch === 'object' ? batch : { _id: batchId });
      }).filter(Boolean);
    }
    setSelectedBatches(selectedBatchObjects);

    let selectedCategoryObjects = [];
    if (task.audience === "By Category" && task.categories && task.categories.length > 0) {
      console.log('Task categories data:', task.categories);
      selectedCategoryObjects = task.categories.map(category => {
        const categoryId = typeof category === 'object' ? category._id : category;
        return categories.find(c => c._id === categoryId) || (typeof category === 'object' ? category : { _id: categoryId });
      }).filter(Boolean);
    }
    setSelectedCategories(selectedCategoryObjects);

    let selectedCourseObjects = [];
    if (task.audience === "By Courses" && task.courses && task.courses.length > 0) {
      console.log('Task courses data:', task.courses);
      selectedCourseObjects = task.courses.map(course => {
        const courseId = typeof course === 'object' ? course._id : course;
        return courses.find(c => c._id === courseId) || (typeof course === 'object' ? course : { _id: courseId });
      }).filter(Boolean);
    }
    setSelectedCourses(selectedCourseObjects);

    let selectedInternObjects = [];
    if (task.audience === "Individual interns" && task.individualInterns && task.individualInterns.length > 0) {
      console.log('Task individualInterns data:', task.individualInterns);
      selectedInternObjects = task.individualInterns.map(intern => {
        const internId = typeof intern === 'object' ? intern._id : intern;
        return interns.find(i => i._id === internId) || (typeof intern === 'object' ? intern : { _id: internId });
      }).filter(Boolean);
    }
    setSelectedInterns(selectedInternObjects);

    // Load data if needed based on audience type (only if not already loaded)
    if (task.audience === "By batches" && !batchesFetchedRef.current && !batchesLoading) {
      fetchBatches();
    }
    if ((task.audience === "Individual interns" || task.audience === "All interns") && !internsFetchedRef.current && !internsLoading) {
      fetchInterns();
    }
    if (task.audience === "By Category" && !categoriesFetchedRef.current && !categoriesLoading) {
      fetchCategories();
    }
    if (task.audience === "By Courses" && !coursesFetchedRef.current && !coursesLoading) {
      fetchCourses();
    }

    setActiveTab('new-task');
  };

  const handleCancelEdit = () => {
    setErrors({});
    setEditingTask(null);
    setIsEditMode(false);
    setFormData({});
    setAttachmentPreview(null);
    setSelectedInterns([]);
    setInternSearchTerm('');
    setSelectedBatches([]);
    setBatchSearchTerm('');
    setSelectedCategories([]);
    setCategorySearchTerm('');
    setSelectedCourses([]);
    setCourseSearchTerm('');
    setSelectedBranches([]);
    setIsBranchDropdownOpen(false);
    setIsModuleDropdownOpen(false);
    setIsMentorDropdownOpen(false);
    setActiveTab('tasks-list');
    // Note: File input will be reset automatically by the key prop
  };

  const handleTabChange = (tabName) => {
    setErrors({});
    if (tabName === 'tasks-list') {
      handleCancelEdit();
    } else {
      setActiveTab(tabName);
    }
  };

  const handleDeleteClick = (task) => {
    setTaskToDelete(task);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!taskToDelete) return;

    try {
      setLoading(true);
      setError('');

      const res = await deleteTasksData(taskToDelete._id);
      console.log('Delete response:', res);

      if (res.status === 200 || res.status === 201) {
        showNotification('success', 'Success', 'Task deleted successfully!');
        // Refresh the tasks list
        await fetchTasks(pagination.currentPage, searchTerm, filters.taskType, filters.status, filters.audience, filters.branch);
        // Close modal
        setShowDeleteModal(false);
        setTaskToDelete(null);
      } else {
        throw new Error('Delete request failed with status: ' + res.status);
      }
    } catch (err) {
      console.error('Error deleting task:', err);
      showNotification('error', 'Error', err?.response?.data?.message || err.message || 'Failed to delete task');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteModal(false);
    setTaskToDelete(null);
  };

  // View handlers
  const handleViewTask = (task) => {
    setViewingTask(task);
    setShowViewModal(true);
  };

  const closeViewModal = () => {
    setShowViewModal(false);
    setViewingTask(null);
  };

  const handleInternSearch = (searchTerm) => {
    setInternSearchTerm(searchTerm);
  };

  const handleInternSelect = (intern) => {
    const isSelected = selectedInterns.find(selected => selected._id === intern._id);
    let newInterns;
    if (isSelected) {
      newInterns = selectedInterns.filter(selected => selected._id !== intern._id);
    } else {
      newInterns = [...selectedInterns, intern];
    }
    setSelectedInterns(newInterns);
    if (errors.audienceData && newInterns.length > 0) {
      setErrors(prev => ({ ...prev, audienceData: "" }));
    }
  };

  const handleBatchSearch = (searchTerm) => {
    setBatchSearchTerm(searchTerm);
  };

  const handleBatchSelect = (batch) => {
    const isSelected = selectedBatches.find(selected => selected._id === batch._id);
    let newBatches;
    if (isSelected) {
      newBatches = selectedBatches.filter(selected => selected._id !== batch._id);
    } else {
      newBatches = [...selectedBatches, batch];
    }
    setSelectedBatches(newBatches);
    if (errors.audienceData && newBatches.length > 0) {
      setErrors(prev => ({ ...prev, audienceData: "" }));
    }
  };

  const handleCategorySearch = (searchTerm) => {
    setCategorySearchTerm(searchTerm);
  };

  const handleCategorySelect = (category) => {
    const isSelected = selectedCategories.find(selected => selected._id === category._id);
    let newCategories;
    if (isSelected) {
      newCategories = selectedCategories.filter(selected => selected._id !== category._id);
    } else {
      newCategories = [...selectedCategories, category];
    }
    setSelectedCategories(newCategories);
    if (errors.audienceData && newCategories.length > 0) {
      setErrors(prev => ({ ...prev, audienceData: "" }));
    }
  };

  const handleCourseSearch = (searchTerm) => {
    setCourseSearchTerm(searchTerm);
  };

  const handleCourseSelect = (course) => {
    const isSelected = selectedCourses.find(selected => selected._id === course._id);
    let newCourses;
    if (isSelected) {
      newCourses = selectedCourses.filter(selected => selected._id !== course._id);
    } else {
      newCourses = [...selectedCourses, course];
    }
    setSelectedCourses(newCourses);
    if (errors.audienceData && newCourses.length > 0) {
      setErrors(prev => ({ ...prev, audienceData: "" }));
    }
  };

  // Clear all functions
  const handleClearAllInterns = () => {
    setSelectedInterns([]);
    showNotification('info', 'Selection Cleared', 'Cleared all selected interns');
  };

  const handleClearAllBatches = () => {
    setSelectedBatches([]);
    showNotification('info', 'Selection Cleared', 'Cleared all selected batches');
  };

  const handleClearAllCategories = () => {
    setSelectedCategories([]);
    showNotification('info', 'Selection Cleared', 'Cleared all selected categories');
  };

  const handleClearAllCourses = () => {
    setSelectedCourses([]);
    showNotification('info', 'Selection Cleared', 'Cleared all selected courses');
  };

  const filteredInterns = interns.filter(intern => {
    const matchesSearch = intern.fullName?.toLowerCase().includes(internSearchTerm.toLowerCase()) ||
      intern.email?.toLowerCase().includes(internSearchTerm.toLowerCase());

    const matchesBranch = selectedBranches.length > 0 && selectedBranches.some(b => {
      const branchId = intern.branch?._id || intern.branch;
      return b._id === branchId;
    });

    return matchesSearch && matchesBranch;
  });

  const filteredBatches = batches.filter(batch => {
    const matchesSearch = batch.batchName?.toLowerCase().includes(batchSearchTerm.toLowerCase()) ||
      batch.description?.toLowerCase().includes(batchSearchTerm.toLowerCase());

    const matchesBranch = selectedBranches.length > 0 && selectedBranches.some(b => {
      const branchId = batch.branch?._id || batch.branch;
      return b._id === branchId;
    });

    return matchesSearch && matchesBranch;
  });

  const filteredCategories = categories.filter(category => {
    const matchesSearch = category.categoryName?.toLowerCase().includes(categorySearchTerm.toLowerCase());

    const matchesBranch = selectedBranches.length > 0 && (
      !category.branch ||
      category.branch.length === 0 ||
      selectedBranches.some(b => {
        const catBranches = category.branch || [];
        return catBranches.some(cb => {
          const cbId = cb?._id || cb;
          return b._id === cbId;
        });
      })
    );

    return matchesSearch && matchesBranch;
  });

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.courseName?.toLowerCase().includes(courseSearchTerm.toLowerCase()) ||
      course.description?.toLowerCase().includes(courseSearchTerm.toLowerCase());
    return matchesSearch;
  });

  // Determine current active branch IDs for filtering mentors in task form
  const activeBranchIds = useMemo(() => {
    if (selectedBranches && selectedBranches.length > 0) {
      return selectedBranches.map(b => (b._id || b).toString());
    }
    if (filters.branch) {
      return [filters.branch.toString()];
    }
    const storedBranch = localStorage.getItem("branch");
    if (storedBranch && storedBranch !== "undefined" && storedBranch !== "null") {
      return [storedBranch.toString()];
    }
    return [];
  }, [selectedBranches, filters.branch]);

  const filteredMentors = useMemo(() => {
    if (!mentors || mentors.length === 0) return [];
    if (activeBranchIds.length === 0) return mentors;

    return mentors.filter(mentor => {
      // Check primary branch
      const primaryBranchId = (mentor.branch?._id || mentor.branch)?.toString();
      if (primaryBranchId && activeBranchIds.includes(primaryBranchId)) {
        return true;
      }
      // Check multipleBranches if mentor is assigned across branches
      if (mentor.isMultipleBranch && Array.isArray(mentor.multipleBranches)) {
        return mentor.multipleBranches.some(mb => {
          const mbId = (mb?._id || mb)?.toString();
          return mbId && activeBranchIds.includes(mbId);
        });
      }
      return false;
    });
  }, [mentors, activeBranchIds]);

  const displayedMentors = useMemo(() => {
    if (!filteredMentors) return [];
    if (formData.assignedMentor && !filteredMentors.some(m => m.fullName === formData.assignedMentor || m._id === formData.assignedMentor)) {
      const existingMentor = (mentors || []).find(m => m.fullName === formData.assignedMentor || m._id === formData.assignedMentor);
      if (existingMentor) {
        return [existingMentor, ...filteredMentors];
      }
    }
    return filteredMentors;
  }, [filteredMentors, formData.assignedMentor, mentors]);

  // Handle form submission
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title || !formData.title.trim()) {
      newErrors.title = "Title is required";
    }

    if (!formData.taskType) {
      newErrors.taskType = "Task type is required";
    }

    if (!formData.module) {
      newErrors.module = "Module is required";
    }

    if (!formData.assignedMentor) {
      newErrors.assignedMentor = "Assigned mentor is required";
    }

    if (!formData.startDate) {
      newErrors.startDate = "Start date is required";
    }

    if (!formData.dueDate) {
      newErrors.dueDate = "Due date is required";
    }

    if (formData.startDate && formData.dueDate) {
      const start = new Date(formData.startDate);
      const due = new Date(formData.dueDate);
      if (start >= due) {
        newErrors.dueDate = "Due date must be after start date";
      }
    }

    if (!formData.description || !formData.description.trim()) {
      newErrors.description = "Description is required";
    }

    if (selectedBranches.length === 0) {
      newErrors.branch = "At least one branch must be selected";
    }

    if (formData.audience) {
      if (formData.audience === "By batches" && selectedBatches.length === 0) {
        newErrors.audienceData = "At least one batch must be selected";
      } else if (formData.audience === "By Category" && selectedCategories.length === 0) {
        newErrors.audienceData = "At least one category must be selected";
      } else if (formData.audience === "By Courses" && selectedCourses.length === 0) {
        newErrors.audienceData = "At least one course must be selected";
      } else if (formData.audience === "Individual interns" && selectedInterns.length === 0) {
        newErrors.audienceData = "At least one intern must be selected";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateForm()) {
      showNotification('error', 'Validation Error', 'Please fill all required fields correctly.');
      return;
    }

    console.log('Form submission started');
    console.log('Is edit mode:', isEditMode);
    console.log('Editing task:', editingTask);

    // Build FormData for file uploads
    const payload = new FormData();

    // Add text fields from formData state
    if (formData.title) payload.append('title', formData.title.trim());
    if (formData.taskType) payload.append('taskType', formData.taskType);
    if (formData.module) payload.append('module', formData.module.trim());

    // Find the mentor ID from the selected mentor name
    const selectedMentor = mentors.find(mentor => mentor.fullName === formData.assignedMentor);
    const mentorId = selectedMentor ? selectedMentor._id : undefined;
    if (mentorId) payload.append('assignedMentor', mentorId);

    // Ensure dates are properly formatted
    const startDateValue = formData.startDate;
    const dueDateValue = formData.dueDate;

    // Convert dates to ISO string format to avoid timezone issues
    const startDate = startDateValue ? new Date(startDateValue + 'T00:00:00.000Z').toISOString() : undefined;
    const dueDate = dueDateValue ? new Date(dueDateValue + 'T23:59:59.999Z').toISOString() : undefined;

    // Client-side validation for dates
    if (startDateValue && dueDateValue) {
      const startDateObj = new Date(startDateValue);
      const dueDateObj = new Date(dueDateValue);

      if (startDateObj >= dueDateObj) {
        showNotification('error', 'Validation Error', 'Due date must be after start date');
        setLoading(false);
        return;
      }
    }

    if (startDate) payload.append('startDate', startDate);
    if (dueDate) payload.append('dueDate', dueDate);
    if (formData.description) payload.append('description', formData.description.trim());

    // Handle attachments file upload
    if (formData?.attachments instanceof File) {
      // New file selected - append the file
      console.log('Uploading new attachment:', formData.attachments.name, formData.attachments.type);
      payload.append('attachments', formData.attachments);
    } else if (formData?.attachments && typeof formData.attachments === 'string' && formData.attachments.trim() !== '') {
      // Existing URL - pass it as a field to preserve it
      payload.append('attachments', formData.attachments);
    }

    // Client-side validation for branches
    if (selectedBranches.length === 0) {
      showNotification('error', 'Validation Error', 'At least one branch must be selected');
      setLoading(false);
      return;
    }

    if (selectedBranches.length > 0) {
      selectedBranches.forEach(br => payload.append('branch', br._id));
    }

    if (formData.totalMarks) payload.append('totalMarks', formData.totalMarks);
    if (formData.status) payload.append('status', formData.status);
    if (formData.audience) payload.append('audience', formData.audience);

    // Add audience-specific arrays
    // Note: When appending multiple values with the same key in FormData,
    // Express parses them as arrays automatically
    if (selectedBatches.length > 0) {
      selectedBatches.forEach(batch => payload.append('batches', batch._id));
    }

    // For empty interns array, don't append anything - backend will use default []
    if (selectedInterns.length > 0) {
      selectedInterns.forEach(intern => payload.append('individualInterns', intern._id));
    }

    if (selectedCategories.length > 0) {
      selectedCategories.forEach(category => payload.append('categories', category._id));
    }

    if (selectedCourses.length > 0) {
      selectedCourses.forEach(course => payload.append('courses', course._id));
    }

    try {
      setLoading(true);
      let res;
      if (isEditMode && editingTask) {
        // Update existing task
        console.log('Updating task with payload:', payload);
        // res = await axiosPrivate.put(`http://localhost:3000/api/tasks/${editingTask._id}`, payload);
        const res = await putTasksData(editingTask._id, payload);
        console.log('Update response:', res);

        if (res.status === 200 || res.status === 201) {
          showNotification('success', 'Success', 'Task updated successfully!');
        } else {
          throw new Error('Update request failed with status: ' + res.status);
        }
      } else {
        // Create new task
        console.log('Creating task with payload:', payload);
        // res = await axiosPrivate.post('http://localhost:3000/api/tasks', payload);
        const res = await postTasksData(payload);
        console.log('Create response:', res);

        if (res.status === 200 || res.status === 201) {
          showNotification('success', 'Success', 'Task created successfully!');
        } else {
          throw new Error('Create request failed with status: ' + res.status);
        }
      }

      await fetchTasks(pagination.currentPage, searchTerm, filters.taskType, filters.status, filters.audience, filters.branch); // Refresh the list
      setActiveTab('tasks-list'); // Switch to tasks list tab
      setEditingTask(null);
      setIsEditMode(false);
      setFormData({});
      setAttachmentPreview(null);
      setSelectedInterns([]);
      setInternSearchTerm('');
      setSelectedBatches([]);
      setBatchSearchTerm('');
      setSelectedCategories([]);
      setCategorySearchTerm('');
      setSelectedCourses([]);
      setCourseSearchTerm('');
      setSelectedBranches([]);
      setIsBranchDropdownOpen(false);
    } catch (err) {
      console.error('Task operation error:', err);
      console.error('Error response:', err.response);
      console.error('Error message:', err.message);

      // More specific error handling
      if (err.response?.data?.message) {
        showNotification('error', 'Error', err.response.data.message);
      } else if (err.message) {
        showNotification('error', 'Error', err.message);
      } else {
        showNotification('error', 'Error', `Failed to ${isEditMode ? 'update' : 'create'} task`);
      }
    } finally {
      setLoading(false);
    }
  };

  // Notification Modal Component
  const NotificationModal = () => {
    if (!notification.show) return null;

    const getIcon = () => {
      switch (notification.type) {
        case 'success':
          return (
            <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          );
        case 'error':
          return (
            <svg className="h-8 w-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          );
        case 'info':
          return (
            <svg className="h-8 w-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          );
        default:
          return null;
      }
    };

    const getButtonColor = () => {
      switch (notification.type) {
        case 'success':
          return 'bg-green-600 hover:bg-green-700 focus:ring-green-500';
        case 'error':
          return 'bg-red-600 hover:bg-red-700 focus:ring-red-500';
        case 'info':
          return 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500';
        default:
          return 'bg-gray-600 hover:bg-gray-700 focus:ring-gray-500';
      }
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
          <div className="p-4 sm:p-6">
            <div className="flex items-center mb-4">
              <div className="flex-shrink-0">
                {getIcon()}
              </div>
              <div className="ml-3">
                <h3 className="text-lg font-medium text-gray-900">{notification.title}</h3>
              </div>
            </div>

            <div className="mb-6">
              <p className="text-sm text-gray-500">{notification.message}</p>
            </div>

            <div className="flex justify-end">
              <button
                onClick={hideNotification}
                className={`px-4 py-2 text-sm font-medium text-white rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 ${getButtonColor()}`}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Notification Modal */}
      <NotificationModal />

      <Navbar headData={headData} activeTab={activeTab}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="w-full sm:w-auto">
            <Tabs tabs={tabOptions} activeTab={activeTab} setActiveTab={handleTabChange} />
          </div>

          <div className="flex justify-end w-full sm:w-auto">
            <button onClick={handleExport} disabled={loading} className="flex items-center px-4 py-2 bg-white text-gray-600 rounded-md font-medium border border-gray-300 hover:bg-gray-50 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
              {loading ? 'Exporting...' : 'Export'}
            </button>
          </div>
        </div>
      </Navbar>

      <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">

        {/* Tab content */}
        {activeTab === 'tasks-list' ? (
          <div id="tasks-list-content">

            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 mb-6">
              <div className="flex-1 sm:mr-4">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search Tasks"
                    value={searchTerm}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd"></path>
                    </svg>
                  </div>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 sm:space-x-2 sm:space-y-0">
                <select
                  value={filters.taskType}
                  onChange={(e) => handleFilterChange('taskType', e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                >
                  <option value="">All Types</option>
                  <option value="Weekly Task">Weekly Task</option>
                  <option value="Daily Task">Daily Task</option>
                  <option value="Monthly Task">Monthly Task</option>
                  <option value="Other">Other</option>
                </select>
                <select
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                >
                  <option value="">All Status</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
                <select
                  value={filters.audience}
                  onChange={(e) => handleFilterChange('audience', e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                >
                  <option value="">All Audience</option>
                  <option value="All interns">All interns</option>
                  <option value="By batches">By batches</option>
                  <option value="By Category">By Category</option>
                  <option value="By Courses">By Courses</option>
                  <option value="Individual interns">Individual interns</option>
                </select>
                <select
                  value={filters.branch}
                  onChange={(e) => handleFilterChange('branch', e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
                  disabled={localStorage.getItem("role")?.toLowerCase() !== 'super admin'}
                >
                  <option value="">All Branches</option>
                  {branches.map(branch => (
                    <option key={branch._id} value={branch._id}>
                      {branch.branchName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Tasks Table */}
            {loading ? (
              <div className="flex items-center justify-center p-12">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
                  <p className="text-gray-500">Loading tasks...</p>
                </div>
              </div>
            ) : tasks.length === 0 ? (
              <div className="flex items-center justify-center p-12">
                <p className="text-gray-500 text-lg">
                  {searchTerm || filters.taskType || filters.status || filters.audience ? 'No tasks found matching your search.' : 'No tasks available. Please add tasks to view them here.'}
                </p>
              </div>
            ) : (
              <>
                {/* Desktop Table View */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">#</th>
                        <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Title</th>
                        <th className="px-4 lg:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Module</th>
                        <th className="px-4 lg:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Mentor</th>
                        <th className="px-4 lg:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Audience</th>
                        <th className="px-4 lg:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        <th className="px-4 lg:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Due Date</th>
                        <th className="px-4 lg:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Evaluation</th>
                        <th className="px-4 lg:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {tasks.map((task, idx) => (
                        <tr key={task._id || idx} className="hover:bg-gray-50">
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {((pagination.currentPage - 1) * (pagination.limit || pageSize || 5)) + idx + 1}
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center max-w-[220px] lg:max-w-[260px]">
                              <div className="flex-shrink-0 h-10 w-10">
                                <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center">
                                  <span className="text-orange-600 font-medium text-sm">
                                    {task.title?.charAt(0)?.toUpperCase() || 'T'}
                                  </span>
                                </div>
                              </div>
                              <div className="ml-4 min-w-0 flex-1">
                                <div
                                  className="text-sm font-medium text-gray-900 truncate cursor-pointer hover:text-orange-600 transition-colors"
                                  title={task.title}
                                  onClick={() => handleViewTask(task)}
                                >
                                  {task.title && task.title.length > 20
                                    ? `${task.title.substring(0, 20)}...`
                                    : task.title}
                                </div>
                                <div className="text-sm text-gray-500">ID: {task._id?.slice(-6) || 'N/A'}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-center">
                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                              {task.module}
                            </span>
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-center">
                            {typeof task.assignedMentor === 'object' ? task.assignedMentor.fullName :
                              mentors.find(mentor => mentor._id === task.assignedMentor)?.fullName || task.assignedMentor || 'N/A'}
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-center">
                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-800">
                              {task.audience || 'N/A'}
                            </span>
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-center">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${task.status === 'Completed'
                              ? 'bg-green-100 text-green-800'
                              : task.status === 'In Progress'
                                ? 'bg-blue-100 text-blue-800'
                                : task.status === 'Cancelled'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}>
                              {task.status}
                            </span>
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">
                            {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                            <button
                              onClick={() => navigate('/task-evaluation', { state: { taskId: task._id } })}
                              className="text-orange-600 hover:text-orange-700 font-semibold inline-flex items-center gap-1 hover:underline"
                            >
                              Evaluate
                            </button>
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <div className="flex justify-center space-x-2">
                              <button
                                onClick={() => handleViewTask(task)}
                                className="text-blue-600 hover:text-blue-900"
                              >
                                View
                              </button>
                              <button
                                onClick={() => handleEditTask(task)}
                                className="text-orange-600 hover:text-orange-900"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteClick(task)}
                                className="text-red-600 hover:text-red-900"
                                disabled={loading}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card View */}
                <div className="md:hidden space-y-4">
                  {tasks.map((task, idx) => (
                    <div key={task._id || idx} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start gap-3 mb-3">
                        <div className="flex-shrink-0 h-12 w-12">
                          <div className="h-12 w-12 rounded-full bg-orange-100 flex items-center justify-center">
                            <span className="text-orange-600 font-medium text-base">
                              {task.title?.charAt(0)?.toUpperCase() || 'T'}
                            </span>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3
                            className="text-base font-semibold text-gray-900 truncate cursor-pointer hover:text-orange-600"
                            title={task.title}
                            onClick={() => handleViewTask(task)}
                          >
                            {task.title && task.title.length > 20 ? `${task.title.substring(0, 20)}...` : task.title}
                          </h3>
                          <p className="text-xs text-gray-500">ID: {task._id?.slice(-6) || 'N/A'}</p>
                        </div>
                      </div>
                      <div className="space-y-2 text-sm text-gray-600 mb-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">Task Type:</span>
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                            {task.taskType}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">Module:</span>
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                            {task.module}
                          </span>
                        </div>
                        <div><span className="font-medium">Mentor:</span> {typeof task.assignedMentor === 'object' ? task.assignedMentor.fullName : mentors.find(mentor => mentor._id === task.assignedMentor)?.fullName || task.assignedMentor || 'N/A'}</div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">Audience:</span>
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-800">
                            {task.audience || 'N/A'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">Status:</span>
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${task.status === 'Completed'
                            ? 'bg-green-100 text-green-800'
                            : task.status === 'In Progress'
                              ? 'bg-blue-100 text-blue-800'
                              : task.status === 'Cancelled'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}>
                            {task.status}
                          </span>
                        </div>
                        <div><span className="font-medium">Due Date:</span> {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}</div>
                      </div>
                      <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-200">
                        <button
                          onClick={() => navigate('/task-evaluation', { state: { taskId: task._id } })}
                          className="flex-1 sm:flex-none px-4 py-2 text-sm font-medium text-white bg-orange-500 rounded-md hover:bg-orange-600 transition-colors"
                        >
                          Evaluate
                        </button>
                        <button
                          onClick={() => handleViewTask(task)}
                          className="flex-1 sm:flex-none px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100 transition-colors"
                        >
                          View
                        </button>
                        <button
                          onClick={() => handleEditTask(task)}
                          className="flex-1 sm:flex-none px-4 py-2 text-sm font-medium text-orange-600 bg-orange-50 rounded-md hover:bg-orange-100 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteClick(task)}
                          disabled={loading}
                          className="flex-1 sm:flex-none px-4 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 transition-colors disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Pagination Controls */}
            {(pagination.totalCount > 0 || pagination.totalPages > 1) && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 px-4 py-3 bg-white border-t border-gray-200">
                <div className="flex items-center text-xs sm:text-sm text-gray-700 text-center sm:text-left">
                  <span>
                    Showing {((pagination.currentPage - 1) * pagination.limit) + 1} to {Math.min(pagination.currentPage * pagination.limit, pagination.totalCount)} of {pagination.totalCount} results
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  {/* Limit Selector (5, 10, 15) */}
                  <div className="flex items-center space-x-1 mr-2">
                    {[5, 10, 15].map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => handleLimitChange(size)}
                        disabled={loading}
                        className={`px-3 py-1.5 sm:py-2 text-sm font-medium rounded-md border transition-colors duration-200 ${
                          pageSize === size
                            ? 'text-white bg-orange-500 border-orange-500 shadow-sm font-semibold'
                            : 'text-gray-700 bg-white border-gray-300 hover:bg-gray-50'
                        } ${loading ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                        title={`Show ${size} per page`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>

                  {/* Previous Button */}
                  <button
                    onClick={() => handlePageChange(pagination.currentPage - 1)}
                    disabled={!pagination.hasPrevPage || loading}
                    className={`w-28 py-2 text-sm font-medium rounded-md border transition-colors duration-200 flex items-center justify-center ${
                      pagination.hasPrevPage && !loading
                        ? 'text-gray-700 bg-white border-gray-300 hover:bg-gray-50'
                        : 'text-gray-400 bg-gray-100 border-gray-200 cursor-not-allowed'
                    }`}
                  >
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                    </svg>
                    {loading ? 'Loading...' : 'Previous'}
                  </button>

                  {/* Current Page Info */}
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600">
                      Page {pagination.currentPage} of {pagination.totalPages}
                    </span>
                  </div>

                  {/* Next Button */}
                  <button
                    onClick={() => handlePageChange(pagination.currentPage + 1)}
                    disabled={!pagination.hasNextPage || loading}
                    className={`w-28 py-2 text-sm font-medium rounded-md border transition-colors duration-200 flex items-center justify-center ${
                      pagination.hasNextPage && !loading
                        ? 'text-gray-700 bg-white border-gray-300 hover:bg-gray-50'
                        : 'text-gray-400 bg-gray-100 border-gray-200 cursor-not-allowed'
                    }`}
                  >
                    {loading ? 'Loading...' : 'Next'}
                    <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div id="new-task-content">

            <form onSubmit={handleCreateTask} className="space-y-4 sm:space-y-6">
              <h3 className="text-base sm:text-lg font-medium text-gray-900">
                {isEditMode ? `Edit Task - ${editingTask?.title}` : 'Task Details'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Title <span className="text-red-500">*</span></label>
                  <input
                    name="title"
                    type="text"
                    placeholder="Enter Task Title"
                    value={formData.title || ''}
                    onChange={handleInputChange}
                    className={`mt-1 block w-full p-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 ${errors.title ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
                  />
                  {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Task Type <span className="text-red-500">*</span></label>
                  <select
                    name="taskType"
                    value={formData.taskType || ''}
                    onChange={handleInputChange}
                    className={`mt-1 block w-full p-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 ${errors.taskType ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
                  >
                    <option value="">Choose Task Type</option>
                    <option value="Weekly Task">Weekly Task</option>
                    <option value="Daily Task">Daily Task</option>
                    <option value="Monthly Task">Monthly Task</option>
                    <option value="Other">Other</option>
                  </select>
                  {errors.taskType && <p className="text-red-500 text-xs mt-1">{errors.taskType}</p>}
                </div>
                <div className="relative module-dropdown-container">
                  <label className="block text-sm font-medium text-gray-700">Module <span className="text-red-500">*</span></label>
                  <button
                    type="button"
                    onClick={() => setIsModuleDropdownOpen(prev => !prev)}
                    className={`mt-1 flex justify-between items-center w-full p-2 border rounded-md shadow-sm bg-white text-sm text-left focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 ${errors.module ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
                    disabled={modulesLoading}
                  >
                    <span className={formData.module ? 'text-gray-900' : 'text-gray-500'}>
                      {formData.module || 'Choose Module'}
                    </span>
                    <svg className={`w-4 h-4 text-gray-500 transition-transform ${isModuleDropdownOpen ? 'transform rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                    </svg>
                  </button>

                  {isModuleDropdownOpen && (
                    <div className="absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                      {modulesLoading ? (
                        <div className="p-2 text-sm text-gray-500">Loading modules...</div>
                      ) : (modules || []).length === 0 ? (
                        <div className="p-2 text-sm text-gray-500">No modules available</div>
                      ) : (
                        (modules || []).map(module => (
                          <div
                            key={module._id}
                            onClick={() => {
                              setFormData(prev => ({ ...prev, module: module.moduleName }));
                              setIsModuleDropdownOpen(false);
                              if (errors.module) {
                                setErrors(prev => ({ ...prev, module: "" }));
                              }
                            }}
                            className={`p-2 hover:bg-orange-500 hover:text-white cursor-pointer text-sm transition-colors ${formData.module === module.moduleName ? 'bg-orange-50 text-orange-700 font-semibold' : 'text-gray-700'
                              }`}
                          >
                            {module.moduleName}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                  <input
                    type="hidden"
                    name="module"
                    value={formData.module || ''}
                  />
                  {errors.module && <p className="text-red-500 text-xs mt-1">{errors.module}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 sm:gap-6">
                <div className="relative mentor-dropdown-container">
                  <label className="block text-sm font-medium text-gray-700">Assigned Mentor <span className="text-red-500">*</span></label>
                  <button
                    type="button"
                    onClick={() => setIsMentorDropdownOpen(prev => !prev)}
                    className={`mt-1 flex justify-between items-center w-full p-2 border rounded-md shadow-sm bg-white text-sm text-left focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 ${errors.assignedMentor ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
                    disabled={mentorsLoading}
                  >
                    <span className={formData.assignedMentor ? 'text-gray-900' : 'text-gray-500'}>
                      {formData.assignedMentor || 'Choose Mentor'}
                    </span>
                    <svg className={`w-4 h-4 text-gray-500 transition-transform ${isMentorDropdownOpen ? 'transform rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                    </svg>
                  </button>

                  {isMentorDropdownOpen && (
                    <div className="absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                      {mentorsLoading ? (
                        <div className="p-2 text-sm text-gray-500">Loading mentors...</div>
                      ) : displayedMentors.length === 0 ? (
                        <div className="p-2 text-sm text-gray-500">No mentors available for selected branch</div>
                      ) : (
                        displayedMentors.map(mentor => {
                          const isSelected = formData.assignedMentor === mentor.fullName;
                          return (
                            <div
                              key={mentor._id}
                              onClick={() => {
                                setFormData(prev => ({ ...prev, assignedMentor: mentor.fullName }));
                                setIsMentorDropdownOpen(false);
                                if (errors.assignedMentor) {
                                  setErrors(prev => ({ ...prev, assignedMentor: "" }));
                                }
                              }}
                              className={`p-2 hover:bg-orange-500 hover:text-white cursor-pointer text-sm transition-colors ${
                                isSelected ? 'bg-orange-50 text-orange-700 font-semibold' : 'text-gray-700'
                              }`}
                            >
                              {mentor.fullName} {mentor.employmentStatus ? `(${mentor.employmentStatus})` : ''}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                  <input
                    type="hidden"
                    name="assignedMentor"
                    value={formData.assignedMentor || ''}
                  />
                  {errors.assignedMentor && <p className="text-red-500 text-xs mt-1">{errors.assignedMentor}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Start Date <span className="text-red-500">*</span></label>
                  <div className="relative mt-1">
                    <input
                      name="startDate"
                      type="date"
                      value={formData.startDate || ''}
                      onChange={handleInputChange}
                      className={`block w-full p-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 ${errors.startDate ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
                    />
                    <div className="absolute inset-y-0 right-0 pr-10 flex items-center pointer-events-none">
                      <CalendarIcon />
                    </div>
                  </div>
                  {errors.startDate && <p className="text-red-500 text-xs mt-1">{errors.startDate}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Due Date <span className="text-red-500">*</span></label>
                  <div className="relative mt-1">
                    <input
                      name="dueDate"
                      type="date"
                      value={formData.dueDate || ''}
                      onChange={handleInputChange}
                      className={`block w-full p-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 ${errors.dueDate ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
                    />
                    <div className="absolute inset-y-0 right-0 pr-10 flex items-center pointer-events-none">
                      <CalendarIcon />
                    </div>
                  </div>
                  {errors.dueDate && <p className="text-red-500 text-xs mt-1">{errors.dueDate}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Total Marks</label>
                  <input
                    name="totalMarks"
                    type="number"
                    placeholder="Enter Total Marks"
                    value={formData.totalMarks || ''}
                    onChange={handleInputChange}
                    className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-orange-500 focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Description <span className="text-red-500">*</span></label>
                <textarea
                  name="description"
                  placeholder="Enter Task Description"
                  rows="3"
                  value={formData.description || ''}
                  onChange={handleInputChange}
                  className={`mt-1 block w-full p-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 ${errors.description ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
                ></textarea>
                {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Attachments <span className="text-gray-400">(Optional - JPG/PNG/PDF only)</span></label>
                  <div className="relative flex items-center w-full px-4 py-2 border border-gray-300 rounded-md focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-transparent bg-white mt-1">
                    <span className="text-gray-500 flex-1 truncate pr-2">
                      {formData?.attachments instanceof File
                        ? formData.attachments.name
                        : formData?.attachments && typeof formData.attachments === 'string'
                          ? 'Existing file (click to change)'
                          : 'Upload Attachment'}
                    </span>
                    <input
                      key={isEditMode && editingTask ? editingTask._id : 'new-task'}
                      onChange={(e) => {
                        try {
                          const file = e.target.files?.[0];
                          if (file) {
                            // Validate file type - check MIME type and file extension
                            const isValidFile = file.type.match('image/(jpeg|jpg|png)') ||
                              file.type === 'application/pdf' ||
                              (file.name && (file.name.toLowerCase().endsWith('.jpg') ||
                                file.name.toLowerCase().endsWith('.jpeg') ||
                                file.name.toLowerCase().endsWith('.png') ||
                                file.name.toLowerCase().endsWith('.pdf')));
                            if (!isValidFile) {
                              showNotification('error', 'Validation Error', 'Please upload only JPG, PNG, or PDF files');
                              e.target.value = ''; // Reset input to allow retry
                              return;
                            }
                            // Validate file size (10MB = 10 * 1024 * 1024 bytes)
                            if (file.size > 10 * 1024 * 1024) {
                              showNotification('error', 'Validation Error', 'File size must be less than 10MB');
                              e.target.value = ''; // Reset input to allow retry
                              return;
                            }
                            setFormData((p) => ({ ...p, attachments: file }));
                            const objectUrl = URL.createObjectURL(file);
                            setAttachmentPreview(objectUrl);
                            setError(''); // Clear any previous errors
                          }
                        } catch (error) {
                          console.error('Error handling attachment upload:', error);
                          showNotification('error', 'Upload Error', 'An error occurred while processing the file');
                          if (e.target) {
                            e.target.value = '';
                          }
                        }
                      }}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,application/pdf,.pdf"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      id="attachments-upload"
                      name="attachments"
                    />
                    <div className="pointer-events-none flex-shrink-0">
                      <svg className="w-6 h-6 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2zm3-4a1 1 0 011-1h6a1 1 0 011 1v2a1 1 0 01-1 1H7a1 1 0 01-1-1v-2z" clipRule="evenodd"></path>
                      </svg>
                    </div>
                  </div>

                  {attachmentPreview && (
                    <div className="mt-3 p-4 bg-gray-50 border border-dashed border-gray-300 rounded-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all duration-200">
                      <div className="flex items-center gap-3 w-full sm:w-auto min-w-0">
                        {/* File Icon */}
                        <div className="p-2.5 bg-orange-100 rounded-lg text-orange-600 flex-shrink-0">
                          {formData.attachments instanceof File ? (
                            formData.attachments.type.startsWith('image/') ? (
                              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            ) : formData.attachments.type === 'application/pdf' ? (
                              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                              </svg>
                            ) : (
                              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                              </svg>
                            )
                          ) : (
                            attachmentPreview.toLowerCase().match(/\.(jpg|jpeg|png|webp|gif)/) ? (
                              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            ) : (
                              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                              </svg>
                            )
                          )}
                        </div>

                        {/* File Info */}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {formData.attachments instanceof File
                              ? formData.attachments.name
                              : attachmentPreview.split('/').pop()?.split('?')[0] || 'Attachment'}
                          </p>
                          <p className="text-xs text-gray-500 font-medium">
                            {formData.attachments instanceof File
                              ? formatFileSize(formData.attachments.size)
                              : 'Cloudinary Hosted File'}
                          </p>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2 w-full sm:w-auto justify-end sm:justify-start">
                        <button
                          type="button"
                          onClick={() => handleViewAttachment(attachmentPreview)}
                          className="px-3 py-1.5 text-xs font-semibold text-orange-600 bg-orange-50 hover:bg-orange-100 rounded-md border border-orange-200 transition-colors flex items-center gap-1"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                          Preview
                        </button>
                        {!isEditMode && (
                          <button
                            type="button"
                            onClick={() => {
                              setFormData(p => ({ ...p, attachments: null }));
                              setAttachmentPreview(null);
                            }}
                            className="px-3 py-1.5 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-md border border-red-200 transition-colors flex items-center gap-1"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <select
                    name="status"
                    value={formData.status || ''}
                    onChange={handleInputChange}
                    className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-orange-500 focus:border-orange-500"
                  >
                    <option value="">Choose Status</option>
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div className="branch-dropdown-container relative">
                  <label className="block text-sm font-medium text-gray-700">Branches <span className="text-red-500">*</span></label>
                  <button
                    type="button"
                    onClick={() => setIsBranchDropdownOpen(!isBranchDropdownOpen)}
                    className={`w-full flex justify-between items-center p-2 border rounded-md shadow-sm bg-white focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-transparent text-left min-h-[38px] mt-1 ${errors.branch ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
                  >
                    <span className="text-gray-700 text-sm block truncate">
                      {selectedBranches.length > 0
                        ? `${selectedBranches.length} Branch${selectedBranches.length > 1 ? 'es' : ''} Selected`
                        : "Select Branches"}
                    </span>
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                    </svg>
                  </button>
                  {errors.branch && <p className="text-red-500 text-xs mt-1">{errors.branch}</p>}

                  {isBranchDropdownOpen && (
                    <div className="absolute left-0 mt-1 w-full bg-white rounded-md shadow-lg z-50 border border-gray-200 max-h-60 overflow-y-auto p-2 space-y-1">
                      {branchesLoading ? (
                        <p className="text-sm text-gray-500 p-2">Loading branches...</p>
                      ) : branches.length === 0 ? (
                        <p className="text-sm text-gray-500 p-2">No active branches available</p>
                      ) : (
                        branches.map(branch => {
                          const isSelected = selectedBranches.some(b => b._id === branch._id);
                          return (
                            <label
                              key={branch._id}
                              className="flex items-center space-x-3 p-2 rounded-md hover:bg-gray-50 cursor-pointer select-none"
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {
                                  let newBranches;
                                  if (isSelected) {
                                    newBranches = selectedBranches.filter(b => b._id !== branch._id);
                                  } else {
                                    newBranches = [...selectedBranches, branch];
                                  }
                                  setSelectedBranches(newBranches);
                                  if (errors.branch && newBranches.length > 0) {
                                    setErrors(prev => ({ ...prev, branch: "" }));
                                  }
                                }}
                                className="h-4 w-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500"
                              />
                              <span className="text-sm text-gray-700">{branch.branchName}</span>
                            </label>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Task Details Section */}
              <div className="mt-6 sm:mt-8 border-t border-gray-200 pt-4 sm:pt-6">
                <h4 className="text-base sm:text-lg font-medium text-gray-900 mb-4">Task Details</h4>

                {/* Debug Information - Only show in edit mode */}
                {/* {isEditMode && editingTask && (
                  <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <h5 className="text-sm font-medium text-yellow-800 mb-2">Debug Information</h5>
                    <div className="text-xs text-yellow-700 space-y-1">
                      <div>Audience: {editingTask.audience}</div>
                      <div>Batches: {editingTask.batches ? editingTask.batches.length : 0} items</div>
                      <div>Courses: {editingTask.courses ? editingTask.courses.length : 0} items</div>
                      <div>Individual Interns: {editingTask.individualInterns ? editingTask.individualInterns.length : 0} items</div>
                      <div>Selected Batches: {selectedBatches.length}</div>
                      <div>Selected Courses: {selectedCourses.length}</div>
                      <div>Selected Interns: {selectedInterns.length}</div>
                    </div>
                  </div>
                )} */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Audience {selectedBranches.length === 0 && <span className="text-xs text-red-500 font-normal ml-2">(Select branches first)</span>}
                    </label>
                    <select
                      name="audience"
                      value={formData.audience || ''}
                      onChange={(e) => {
                        const newAudience = e.target.value;
                        setFormData(prev => ({ ...prev, audience: newAudience }));

                        if (errors.audience) {
                          setErrors(prev => ({ ...prev, audience: "" }));
                        }

                        // Clear non-applicable selection states on the frontend
                        if (newAudience === 'By batches') {
                          setSelectedBatches([]);
                          setSelectedCategories([]);
                          setSelectedInterns([]);
                          setSelectedCourses([]);
                          if (!batchesFetchedRef.current && !batchesLoading) fetchBatches();
                        } else if (newAudience === 'By Category') {
                          setSelectedBatches([]);
                          setSelectedCategories([]);
                          setSelectedInterns([]);
                          setSelectedCourses([]);
                          if (!categoriesFetchedRef.current && !categoriesLoading) fetchCategories();
                        } else if (newAudience === 'By Courses') {
                          setSelectedBatches([]);
                          setSelectedCategories([]);
                          setSelectedInterns([]);
                          setSelectedCourses([]);
                          if (!coursesFetchedRef.current && !coursesLoading) fetchCourses();
                        } else if (newAudience === 'Individual interns') {
                          setSelectedBatches([]);
                          setSelectedCategories([]);
                          setSelectedInterns([]);
                          setSelectedCourses([]);
                          if (!internsFetchedRef.current && !internsLoading) fetchInterns();
                        } else if (newAudience === 'All interns') {
                          setSelectedBatches([]);
                          setSelectedCategories([]);
                          setSelectedInterns([]);
                          setSelectedCourses([]);
                          if (!internsFetchedRef.current && !internsLoading) fetchInterns();
                        }
                      }}
                      className={`mt-1 block w-full p-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed ${errors.audience || errors.audienceData ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
                      disabled={selectedBranches.length === 0}
                    >
                      {selectedBranches.length === 0 ? (
                        <option value="">Choose branches first</option>
                      ) : (
                        <>
                          <option value="">Choose Audience</option>
                          <option value="All interns">All interns</option>
                          <option value="By batches">By batches</option>
                          <option value="By Category">By Category</option>
                          <option value="By Courses">By Courses</option>
                          <option value="Individual interns">Individual interns</option>
                        </>
                      )}
                    </select>
                    {errors.audience && <p className="text-red-500 text-xs mt-1">{errors.audience}</p>}
                    {errors.audienceData && <p className="text-red-500 text-xs mt-1">{errors.audienceData}</p>}
                  </div>
                </div>

                {/* Intern Search Section - Only show when Individual interns or All interns is selected */}
                {(formData.audience === 'Individual interns' || formData.audience === 'All interns') && (
                  <div className="mt-4 sm:mt-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                      {/* Search Section */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Search Interns</label>
                        <div className="relative">
                          <input
                            type="text"
                            placeholder="Search by name or email..."
                            value={internSearchTerm}
                            onChange={(e) => handleInternSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                          />
                          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                            <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd"></path>
                            </svg>
                          </div>
                        </div>

                        {/* Search Results */}
                        <div className="mt-4 max-h-60 overflow-y-auto border border-gray-200 rounded-md">
                          {internsLoading ? (
                            <div className="p-4 text-center text-gray-500">
                              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500 mx-auto mb-2"></div>
                              Loading interns...
                            </div>
                          ) : filteredInterns.length === 0 ? (
                            <div className="p-4 text-center text-gray-500">
                              {internSearchTerm ? 'No interns found matching your search.' : 'No interns available.'}
                            </div>
                          ) : (
                            <div className="space-y-1">
                              {filteredInterns.map((intern) => {
                                const isSelected = selectedInterns.find(selected => selected._id === intern._id);
                                return (
                                  <div
                                    key={intern._id}
                                    onClick={() => handleInternSelect(intern)}
                                    className={`p-3 cursor-pointer hover:bg-gray-50 border-b border-gray-100 ${isSelected ? 'bg-orange-50 border-orange-200' : ''
                                      }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div>
                                        <div className="text-sm font-medium text-gray-900">{intern.fullName}</div>
                                        <div className="text-xs text-gray-500">{intern.email}</div>
                                      </div>
                                      <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${isSelected ? 'bg-orange-500 border-orange-500' : 'border-gray-300'
                                        }`}>
                                        {isSelected && (
                                          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>
                                          </svg>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Selected Interns */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-sm font-medium text-gray-700">
                            Selected Interns ({selectedInterns.length})
                          </label>
                          {selectedInterns.length > 0 && (
                            <button
                              type="button"
                              onClick={handleClearAllInterns}
                              className="text-xs text-red-600 hover:text-red-800 font-medium"
                            >
                              Clear All
                            </button>
                          )}
                        </div>
                        <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-md bg-gray-50 p-3">
                          {selectedInterns.length === 0 ? (
                            <div className="text-center text-gray-500 py-4">
                              <svg className="w-8 h-8 mx-auto mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"></path>
                              </svg>
                              No interns selected
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {selectedInterns.map((intern) => (
                                <div key={intern._id} className="flex items-center justify-between p-2 bg-white border border-gray-200 rounded-lg hover:bg-blue-50 transition-colors">
                                  <div className="flex items-center">
                                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                                      <span className="text-blue-600 font-medium text-sm">
                                        {intern.fullName?.charAt(0)?.toUpperCase() || 'I'}
                                      </span>
                                    </div>
                                    <div>
                                      <div className="text-sm font-medium text-gray-900">{intern.fullName}</div>
                                      <div className="text-xs text-gray-500">{intern.email}</div>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleInternSelect(intern)}
                                    className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-100 transition-colors"
                                    title="Remove from selection"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                    </svg>
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Batch Search Section - Only show when By batches is selected */}
                {formData.audience === 'By batches' && (
                  <div className="mt-4 sm:mt-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                      {/* Search Section */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Search Batches</label>
                        <div className="relative">
                          <input
                            type="text"
                            placeholder="Search by batch name or description..."
                            value={batchSearchTerm}
                            onChange={(e) => handleBatchSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                          />
                          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                            <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd"></path>
                            </svg>
                          </div>
                        </div>

                        {/* Search Results */}
                        <div className="mt-4 max-h-60 overflow-y-auto border border-gray-200 rounded-md">
                          {batchesLoading ? (
                            <div className="p-4 text-center text-gray-500">
                              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500 mx-auto mb-2"></div>
                              Loading batches...
                            </div>
                          ) : filteredBatches.length === 0 ? (
                            <div className="p-4 text-center text-gray-500">
                              {batchSearchTerm ? 'No batches found matching your search.' : 'No batches available.'}
                            </div>
                          ) : (
                            <div className="space-y-1">
                              {filteredBatches.map((batch) => {
                                const isSelected = selectedBatches.find(selected => selected._id === batch._id);
                                return (
                                  <div
                                    key={batch._id}
                                    onClick={() => handleBatchSelect(batch)}
                                    className={`p-3 cursor-pointer hover:bg-gray-50 border-b border-gray-100 ${isSelected ? 'bg-orange-50 border-orange-200' : ''
                                      }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div>
                                        <div className="text-sm font-medium text-gray-900">{batch.batchName}</div>
                                        <div className="text-xs text-gray-500">{batch.description || 'No description'}</div>
                                      </div>
                                      <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${isSelected ? 'bg-orange-500 border-orange-500' : 'border-gray-300'
                                        }`}>
                                        {isSelected && (
                                          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>
                                          </svg>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Selected Batches */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-sm font-medium text-gray-700">
                            Selected Batches ({selectedBatches.length})
                          </label>
                          {selectedBatches.length > 0 && (
                            <button
                              type="button"
                              onClick={handleClearAllBatches}
                              className="text-xs text-red-600 hover:text-red-800 font-medium"
                            >
                              Clear All
                            </button>
                          )}
                        </div>
                        <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-md bg-gray-50 p-3">
                          {selectedBatches.length === 0 ? (
                            <div className="text-center text-gray-500 py-4">
                              <svg className="w-8 h-8 mx-auto mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
                              </svg>
                              No batches selected
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {selectedBatches.map((batch) => (
                                <div key={batch._id} className="flex items-center justify-between p-2 bg-white border border-gray-200 rounded-lg hover:bg-green-50 transition-colors">
                                  <div className="flex items-center">
                                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                                      <span className="text-green-600 font-medium text-sm">
                                        {batch.batchName?.charAt(0)?.toUpperCase() || 'B'}
                                      </span>
                                    </div>
                                    <div>
                                      <div className="text-sm font-medium text-gray-900">{batch.batchName}</div>
                                      <div className="text-xs text-gray-500">{batch.description || 'No description'}</div>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleBatchSelect(batch)}
                                    className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-100 transition-colors"
                                    title="Remove from selection"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                    </svg>
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Category Search Section - Only show when By Category is selected */}
                {formData.audience === 'By Category' && (
                  <div className="mt-4 sm:mt-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                      {/* Search Section */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Search Categories</label>
                        <div className="relative">
                          <input
                            type="text"
                            placeholder="Search by category name..."
                            value={categorySearchTerm}
                            onChange={(e) => handleCategorySearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                          />
                          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                            <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd"></path>
                            </svg>
                          </div>
                        </div>

                        {/* Search Results */}
                        <div className="mt-4 max-h-60 overflow-y-auto border border-gray-200 rounded-md">
                          {categoriesLoading ? (
                            <div className="p-4 text-center text-gray-500">
                              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500 mx-auto mb-2"></div>
                              Loading categories...
                            </div>
                          ) : filteredCategories.length === 0 ? (
                            <div className="p-4 text-center text-gray-500">
                              {categorySearchTerm ? 'No categories found matching your search.' : 'No categories available.'}
                            </div>
                          ) : (
                            <div className="space-y-1">
                              {filteredCategories.map((category) => {
                                const isSelected = selectedCategories.find(selected => selected._id === category._id);
                                return (
                                  <div
                                    key={category._id}
                                    onClick={() => handleCategorySelect(category)}
                                    className={`p-3 cursor-pointer hover:bg-gray-50 border-b border-gray-100 ${isSelected ? 'bg-orange-50 border-orange-200' : ''
                                      }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div>
                                        <div className="text-sm font-medium text-gray-900">{category.categoryName}</div>
                                      </div>
                                      <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${isSelected ? 'bg-orange-500 border-orange-500' : 'border-gray-300'
                                        }`}>
                                        {isSelected && (
                                          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>
                                          </svg>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Selected Categories */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-sm font-medium text-gray-700">
                            Selected Categories ({selectedCategories.length})
                          </label>
                          {selectedCategories.length > 0 && (
                            <button
                              type="button"
                              onClick={handleClearAllCategories}
                              className="text-xs text-red-600 hover:text-red-800 font-medium"
                            >
                              Clear All
                            </button>
                          )}
                        </div>
                        <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-md bg-gray-50 p-3">
                          {selectedCategories.length === 0 ? (
                            <div className="text-center text-gray-500 py-4">
                              <svg className="w-8 h-8 mx-auto mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.433 9.496 5 8 5c-4 0-8 3-8 8s4 8 8 8c.94 0 1.841-.213 2.684-.606m3.56-5.894C15.687 7.159 15.589 8 15 8s-1.5-.5-1.5-.5V5a2 2 00-2-2h-2c-1.5 0-2 1-2 2v2.5M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.402 2.572-1.065z"></path>
                              </svg>
                              No categories selected
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {selectedCategories.map((category) => (
                                <div key={category._id} className="flex items-center justify-between p-2 bg-white border border-gray-200 rounded-lg hover:bg-purple-50 transition-colors">
                                  <div className="flex items-center">
                                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mr-3">
                                      <span className="text-purple-600 font-medium text-sm">
                                        {category.categoryName?.charAt(0)?.toUpperCase() || 'C'}
                                      </span>
                                    </div>
                                    <div>
                                      <div className="text-sm font-medium text-gray-900">{category.categoryName}</div>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleCategorySelect(category)}
                                    className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-100 transition-colors"
                                    title="Remove from selection"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                    </svg>
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Course Search Section - Only show when By Courses is selected */}
                {formData.audience === 'By Courses' && (
                  <div className="mt-4 sm:mt-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                      {/* Search Section */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Search Courses</label>
                        <div className="relative">
                          <input
                            type="text"
                            placeholder="Search by course name or description..."
                            value={courseSearchTerm}
                            onChange={(e) => handleCourseSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                          />
                          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                            <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd"></path>
                            </svg>
                          </div>
                        </div>

                        {/* Search Results */}
                        <div className="mt-4 max-h-60 overflow-y-auto border border-gray-200 rounded-md">
                          {coursesLoading ? (
                            <div className="p-4 text-center text-gray-500">
                              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500 mx-auto mb-2"></div>
                              Loading courses...
                            </div>
                          ) : filteredCourses.length === 0 ? (
                            <div className="p-4 text-center text-gray-500">
                              {courseSearchTerm ? 'No courses found matching your search.' : 'No courses available.'}
                            </div>
                          ) : (
                            <div className="space-y-1">
                              {filteredCourses.map((course) => {
                                const isSelected = selectedCourses.find(selected => selected._id === course._id);
                                return (
                                  <div
                                    key={course._id}
                                    onClick={() => handleCourseSelect(course)}
                                    className={`p-3 cursor-pointer hover:bg-gray-50 border-b border-gray-100 ${isSelected ? 'bg-orange-50 border-orange-200' : ''
                                      }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div>
                                        <div className="text-sm font-medium text-gray-900">{course.courseName}</div>
                                        <div className="text-xs text-gray-500">{course.description || 'No description'}</div>
                                      </div>
                                      <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${isSelected ? 'bg-orange-500 border-orange-500' : 'border-gray-300'
                                        }`}>
                                        {isSelected && (
                                          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>
                                          </svg>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Selected Courses */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-sm font-medium text-gray-700">
                            Selected Courses ({selectedCourses.length})
                          </label>
                          {selectedCourses.length > 0 && (
                            <button
                              type="button"
                              onClick={handleClearAllCourses}
                              className="text-xs text-red-600 hover:text-red-800 font-medium"
                            >
                              Clear All
                            </button>
                          )}
                        </div>
                        <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-md bg-gray-50 p-3">
                          {selectedCourses.length === 0 ? (
                            <div className="text-center text-gray-500 py-4">
                              <svg className="w-8 h-8 mx-auto mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.433 9.496 5 8 5c-4 0-8 3-8 8s4 8 8 8c.94 0 1.841-.213 2.684-.606m3.56-5.894C15.687 7.159 15.589 8 15 8s-1.5-.5-1.5-.5V5a2 2 00-2-2h-2c-1.5 0-2 1-2 2v2.5"></path>
                              </svg>
                              No courses selected
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {selectedCourses.map((course) => (
                                <div key={course._id} className="flex items-center justify-between p-2 bg-white border border-gray-200 rounded-lg hover:bg-purple-50 transition-colors">
                                  <div className="flex items-center">
                                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mr-3">
                                      <span className="text-purple-600 font-medium text-sm">
                                        {course.courseName?.charAt(0)?.toUpperCase() || 'C'}
                                      </span>
                                    </div>
                                    <div>
                                      <div className="text-sm font-medium text-gray-900">{course.courseName}</div>
                                      <div className="text-xs text-gray-500">{course.description || 'No description'}</div>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleCourseSelect(course)}
                                    className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-100 transition-colors"
                                    title="Remove from selection"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                                    </svg>
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}


              </div>
              <div className="flex flex-col sm:flex-row justify-end gap-3 sm:gap-4 mt-6 sm:mt-8">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="w-full sm:w-auto py-2 px-4 sm:px-6 rounded-lg bg-white border border-gray-300 font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto py-2 px-4 sm:px-6 rounded-lg bg-orange-500 text-white font-medium hover:bg-orange-600 disabled:bg-orange-300 disabled:cursor-not-allowed"
                >
                  {loading
                    ? (isEditMode ? 'Updating...' : 'Creating...')
                    : (isEditMode ? 'Update Task' : 'Create Task')
                  }
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="p-4 sm:p-6">
              {/* Modal Header */}
              <div className="flex items-center mb-4">
                <div className="flex-shrink-0 w-10 h-10 mx-auto bg-red-100 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z"></path>
                  </svg>
                </div>
              </div>

              {/* Modal Content */}
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Delete Task
                </h3>
                <p className="text-sm text-gray-500 mb-4">
                  Are you sure you want to delete this task? This action cannot be undone.
                </p>

                {taskToDelete && (
                  <div className="bg-gray-50 rounded-lg p-3 mb-4">
                    <p className="text-sm font-medium text-gray-900">{taskToDelete.title}</p>
                    <p className="text-xs text-gray-500">
                      {taskToDelete.taskType} • {taskToDelete.status}
                    </p>
                  </div>
                )}
              </div>

              {/* Modal Actions */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleDeleteCancel}
                  className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:bg-red-300 disabled:cursor-not-allowed"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Deleting...
                    </div>
                  ) : (
                    'Delete Task'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Task Details Modal */}
      {showViewModal && viewingTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto no-scrollbar">
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-4 border-b border-gray-200">
              <div className="flex justify-between items-start gap-4">
                <h1 className="text-lg sm:text-xl font-semibold text-gray-900 break-words">{viewingTask.title}</h1>
                <button
                  onClick={closeViewModal}
                  className="flex items-center gap-1 text-sm border border-gray-300 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors flex-shrink-0"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path>
                  </svg>
                  <span className="hidden sm:inline">Close</span>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="px-4 sm:px-6 py-4 sm:py-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 text-xs sm:text-sm">
                <p className="leading-6"><span className="font-semibold text-gray-900">Task Type:</span> <span className="text-gray-600">{viewingTask.taskType || 'N/A'}</span></p>
                <p className="leading-6"><span className="font-semibold text-gray-900">Module:</span> <span className="text-gray-600">{viewingTask.module || 'N/A'}</span></p>
                <p className="leading-6"><span className="font-semibold text-gray-900">Mentor:</span> <span className="text-gray-600">{typeof viewingTask.assignedMentor === 'object' ? viewingTask.assignedMentor?.fullName : mentors.find(m => m._id === viewingTask.assignedMentor)?.fullName || viewingTask.assignedMentor || 'N/A'}</span></p>
                <p className="leading-6"><span className="font-semibold text-gray-900">Audience:</span> <span className="text-gray-600">{viewingTask.audience || 'N/A'}</span></p>
                <p className="leading-6"><span className="font-semibold text-gray-900">Status:</span> <span className="text-gray-600">{viewingTask.status || 'N/A'}</span></p>
                <p className="leading-6"><span className="font-semibold text-gray-900">Start Date:</span> <span className="text-gray-600">{viewingTask.startDate ? new Date(viewingTask.startDate).toLocaleDateString('en-GB') : 'N/A'}</span></p>
                <p className="leading-6"><span className="font-semibold text-gray-900">Due Date:</span> <span className="text-gray-600">{viewingTask.dueDate ? new Date(viewingTask.dueDate).toLocaleDateString('en-GB') : 'N/A'}</span></p>
                {viewingTask._id && (
                  <p className="leading-6"><span className="font-semibold text-gray-900">ID:</span> <span className="text-gray-600">{viewingTask._id.slice(-6)}</span></p>
                )}
                <p className="leading-6 sm:col-span-2"><span className="font-semibold text-gray-900">Branches:</span> <span className="text-gray-600">
                  {Array.isArray(viewingTask.branch) && viewingTask.branch.length > 0 ? (
                    viewingTask.branch.map((b, bIdx) => (
                      <span key={b._id || bIdx} className="inline-flex px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 mr-1.5 mb-1">
                        {typeof b === 'object' ? b.branchName : (branches.find(x => x._id === b)?.branchName || b)}
                      </span>
                    ))
                  ) : (
                    'N/A'
                  )}
                </span></p>
              </div>

              {viewingTask.description && (
                <div className="mt-4 sm:mt-5">
                  <h2 className="text-[#f7931e] font-semibold mb-2 text-sm sm:text-base italic">Description</h2>
                  <p className="text-xs sm:text-sm text-gray-700 whitespace-pre-line">{viewingTask.description}</p>
                </div>
              )}

              {viewingTask.attachments && (
                <div className="mt-6 border border-gray-200 rounded-xl p-4 bg-gray-50/50 shadow-sm">
                  <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <svg className="w-5 h-5 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"></path>
                    </svg>
                    Task Documents
                  </h3>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {viewingTask.attachments.split('/').pop()?.split('?')[0] || 'Attachment'}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 font-medium">Secure Cloudinary Document</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleViewAttachment(viewingTask)}
                        className="px-3.5 py-2 text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-all flex items-center gap-1.5"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        View Document
                      </button>
                      <button
                        onClick={() => handleDownloadAttachment(viewingTask)}
                        className="px-3.5 py-2 text-xs font-semibold text-orange-600 bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 transition-all flex items-center gap-1.5"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                        </svg>
                        Download
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Audience details */}
              {(viewingTask.audience === 'All interns') ||
                (viewingTask.audience === 'By batches' && viewingTask.batches?.length) ||
                (viewingTask.audience === 'By Category' && viewingTask.categories?.length) ||
                (viewingTask.audience === 'By Courses' && viewingTask.courses?.length) ||
                (viewingTask.audience === 'Individual interns' && viewingTask.individualInterns?.length) ? (
                <div className="mt-4 sm:mt-5">
                  <h2 className="text-[#f7931e] font-semibold mb-3 text-sm sm:text-base italic">Target Audience Details</h2>
                  <div className="flex flex-wrap gap-2">
                    {Array.isArray(viewingTask.batches) && viewingTask.batches.map((b, i) => (
                      <span key={`b-${i}`} className="inline-flex items-center px-2 py-1 text-xs font-medium text-green-700 bg-green-100 rounded-full border border-green-200">
                        {typeof b === 'object' ? b.batchName : b}
                      </span>
                    ))}
                    {Array.isArray(viewingTask.categories) && viewingTask.categories.map((c, i) => (
                      <span key={`c-${i}`} className="inline-flex items-center px-2 py-1 text-xs font-medium text-purple-700 bg-purple-100 rounded-full border border-purple-200">
                        {typeof c === 'object' ? c.categoryName : c}
                      </span>
                    ))}
                    {Array.isArray(viewingTask.courses) && viewingTask.courses.map((course, i) => (
                      <span key={`course-${i}`} className="inline-flex items-center px-2 py-1 text-xs font-medium text-indigo-700 bg-indigo-100 rounded-full border border-indigo-200">
                        {typeof course === 'object' ? course.courseName : course}
                      </span>
                    ))}
                    {Array.isArray(viewingTask.individualInterns) && viewingTask.individualInterns.map((s, i) => (
                      <span key={`i-${i}`} className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-700 bg-blue-100 rounded-full border border-blue-200">
                        {typeof s === 'object' ? (s.fullName || s.email || s._id?.slice(-4)) : s}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-6 py-4 border-t border-gray-200">
              <div className="flex flex-col sm:flex-row justify-end gap-3">
                <button
                  onClick={closeViewModal}
                  className="w-full sm:w-auto bg-gray-100 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    closeViewModal();
                    handleEditTask(viewingTask);
                  }}
                  className="w-full sm:w-auto bg-[#f7931e] text-white px-4 py-2 rounded-lg hover:bg-[#e67c00] transition-colors"
                >
                  Edit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </>
  )
}

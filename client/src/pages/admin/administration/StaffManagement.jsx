// import React from 'react'
// import api from "../../../axios";

import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { IoEyeOutline, IoEyeOffOutline } from "react-icons/io5";
import useAuth from '../../../hooks/useAuth';
import Tabs from "../../../components/button/Tabs";
import { Navbar } from "../../../components/admin/AdminNavBar";
import AdminService from "../../../services/admin-api-service/AdminService";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const StaffManagement = () => {
    const navigate = useNavigate();
    const { getStaffData, putStaffData, postStaffData, getBranchesData, deleteStaffData, getRolesData, getTimingsData, downloadStaffResume, getUserProfile } = AdminService();

    const [activeTab, setActiveTab] = useState('staffList');
    const { auth, setAuth } = useAuth();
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
    const isSuperAdminOrAdmin = ["super admin", "admin", "branch admin"].includes(userRole);

    const currentUserId = auth?.id || auth?.userId || localStorage.getItem("userId") || "";
    const currentUserEmail = (auth?.email || localStorage.getItem("email") || "").toLowerCase().trim();

    // Helper to filter out the currently logged-in staff member's record
    const filterOutCurrentStaff = (list) => {
        if (isSuperAdmin || !list || !Array.isArray(list)) return list || [];
        return list.filter((staffMember) => {
            const staffId = String(staffMember._id || staffMember.id);
            const staffEmail = (staffMember.email || "").toLowerCase().trim();
            const staffOfficialEmail = (staffMember.officialEmail || "").toLowerCase().trim();

            if (currentUserId && staffId === String(currentUserId)) return false;
            if (currentUserEmail && (staffEmail === currentUserEmail || staffOfficialEmail === currentUserEmail)) return false;
            return true;
        });
    };

    useEffect(() => {
        const token = localStorage.getItem("accessToken");
        if (token) {
            getUserProfile().then((res) => {
                const user = res?.data?.user;
                if (user) {
                    if (user._id && !localStorage.getItem("userId")) {
                        localStorage.setItem("userId", user._id);
                    }
                    const email = user.officialEmail || user.email;
                    if (email && !localStorage.getItem("email")) {
                        localStorage.setItem("email", email);
                    }
                }
                const userPerms = user?.permissions;
                if (userPerms && !permissions) {
                    setPermissions(userPerms);
                    localStorage.setItem("permissions", JSON.stringify(userPerms));
                    if (setAuth) setAuth((prev) => ({ ...prev, permissions: userPerms }));
                }
            }).catch((err) => {
                console.error("Error fetching permissions in StaffManagement:", err);
            });
        }
    }, [isSuperAdminOrAdmin, permissions]);

    const canAddStaff = isSuperAdminOrAdmin || Boolean(permissions?.mentorManagement?.addMentor);
    const canEditStaff = isSuperAdminOrAdmin || Boolean(permissions?.mentorManagement?.editMentor);
    const canDeleteStaff = isSuperAdminOrAdmin || Boolean(permissions?.mentorManagement?.deleteMentor);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [staff, setStaff] = useState([]);
    const [branches, setBranches] = useState([]);

    const isMultipleBranchUser = auth?.isMultipleBranch || localStorage.getItem("isMultipleBranch") === "true";
    const userAllowedBranches = branches.filter((b) => {
        if (userRole === 'super admin') return true;
        const primaryBranchId = localStorage.getItem("branch") || (typeof auth?.branch === 'object' ? auth?.branch?._id : auth?.branch);
        let mbIds = [];
        try {
            const rawMb = auth?.multipleBranches || JSON.parse(localStorage.getItem("multipleBranches") || "[]");
            mbIds = (Array.isArray(rawMb) ? rawMb : []).map(item => typeof item === 'object' ? item._id : item).filter(Boolean);
        } catch {
            mbIds = [];
        }
        const allowedIds = new Set([String(primaryBranchId), ...mbIds.map(String)]);
        return allowedIds.has(String(b._id));
    });
    const [roles, setRoles] = useState([]);
    const [rolesLoading, setRolesLoading] = useState(false);
    const [timings, setTimings] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [editingStaff, setEditingStaff] = useState(null);
    const [isEditMode, setIsEditMode] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deletingStaff, setDeletingStaff] = useState(null);
    const [showViewModal, setShowViewModal] = useState(false);
    const [photoPreview, setPhotoPreview] = useState(null);
    const [resumePreview, setResumePreview] = useState(null);
    const [viewingStaff, setViewingStaff] = useState(null);
    const [notification, setNotification] = useState({
        show: false,
        type: 'success', // 'success', 'error', 'info'
        title: '',
        message: ''
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [errors, setErrors] = useState({});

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
        department: '',
        employmentStatus: 'Active',
        branch: ''
    });
    const [formData, setFormData] = useState({
        // Basic Details
        fullName: "",
        dateOfBirth: "",
        gender: "",
        email: "",
        staffPhoneNumber: "",
        staffWhatsAppNumber: "",
        staffPermanentAddress: "",
        district: "",
        state: "",
        photo: null, // Will store File object

        // Professional Details
        department: "",
        branch: (localStorage.getItem("role") || "").toLowerCase().trim() !== 'super admin' ? (localStorage.getItem("branch") || "") : "",
        isMultipleBranch: false,
        multipleBranches: [],
        role: "",
        yearsOfExperience: "",
        dateOfJoining: "",
        employmentStatus: "",
        resignationDate: "",
        resume: null, // Will store File object
        remarks: "",

        // Login & Access
        officialEmail: "",
        password: "",
        confirmPassword: "",
        isMentor: false,
        time: [],
    });
    const [openSections, setOpenSections] = useState({
        administration: true,
        course: false,
        syllabus: false,
        task: false,
        schedule: false,
        settings: false,
    });

    const [draggedIndex, setDraggedIndex] = useState(null);

    const handleDragStart = (e, index) => {
        setDraggedIndex(index);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", index);
    };

    const handleDragOver = (e, index) => {
        e.preventDefault();
        if (draggedIndex === null || draggedIndex === index) return;

        const list = [...formData.time];
        const draggedItem = list[draggedIndex];
        list.splice(draggedIndex, 1);
        list.splice(index, 0, draggedItem);

        setDraggedIndex(index);
        setFormData(prev => ({
            ...prev,
            time: list
        }));
    };

    const handleDragEnd = () => {
        setDraggedIndex(null);
    };

    const toggleSection = (section) => {
        setOpenSections(prevState => ({
            ...prevState,
            [section]: !prevState[section],
        }));
    };

    const headData = "Staff Management"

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

    // Track last fetched parameters to prevent duplicate calls on page load
    const lastFetchedRef = useRef({
        page: null,
        search: null,
        department: null,
        employmentStatus: null,
        branch: null
    });

    // Fetch staff from backend
    const fetchStaff = async (page = 1, search = '', department = '', employmentStatus = '', branch = '', limit = pageSize) => {
        try {
            lastFetchedRef.current = {
                page,
                search: search || '',
                department: department || '',
                employmentStatus: employmentStatus ?? '',
                branch: branch || ''
            };
            setLoading(true);
            setError('');

            const currentLimit = limit || pageSize || 5;
            // Build query parameters
            const queryParams = new URLSearchParams({
                page: page.toString(),
                limit: currentLimit.toString()
            });

            if (search) queryParams.append('search', search);
            if (department) queryParams.append('department', department);
            if (employmentStatus !== undefined && employmentStatus !== null) queryParams.append('employmentStatus', employmentStatus);
            if (branch) queryParams.append('branch', branch);

            const res = await getStaffData(queryParams.toString());
            // Handle different response structures
            const staffData = res.data?.data || res.data || [];
            const rawList = Array.isArray(staffData) ? staffData : [];
            const filteredStaff = filterOutCurrentStaff(rawList);
            setStaff(filteredStaff);

            // Update pagination state
            if (res.pagination) {
                setPagination(res.pagination);
            }
        } catch (err) {
            console.error('Failed to load staff:', err);
            setError('Failed to load staff');
            setStaff([]);
        } finally {
            setLoading(false);
        }
    };

    // Fetch branches from backend
    const fetchBranches = async () => {
        try {
            // const res = await api.get('http://localhost:3000/api/branches');
            const res = await getBranchesData();
            // Handle different response structures
            const branchesData = (res.data?.data || res.data || []).filter(b => b.isActive !== false);
            const branchesList = Array.isArray(branchesData) ? branchesData : [];
            setBranches(branchesList);

            let initialBranchId = '';
            const userRoleLower = (auth?.role || localStorage.getItem("role") || "").toLowerCase().trim();

            if (userRoleLower === 'super admin') {
                const calicutBranch = branchesList.find(b => b.branchName?.toLowerCase().includes('calicut'));

                if (calicutBranch) {
                    initialBranchId = calicutBranch._id;
                } else if (branchesList.length > 0) {
                    initialBranchId = branchesList[0]._id;
                }
            } else {
                // When a staff gets in the page, default to their branch
                let staffBranchId = localStorage.getItem("branch") || (typeof auth?.branch === 'object' ? auth?.branch?._id : auth?.branch);
                if (!staffBranchId || staffBranchId === "undefined" || staffBranchId === "null") {
                    try {
                        const profileRes = await getUserProfile();
                        const profileBranch = profileRes?.data?.user?.branch;
                        if (profileBranch) {
                            staffBranchId = typeof profileBranch === 'object' ? profileBranch._id : profileBranch;
                            if (staffBranchId) {
                                localStorage.setItem("branch", staffBranchId.toString());
                            }
                        }
                    } catch (e) {
                        console.error("Failed to fetch staff profile for branch selection:", e);
                    }
                }
                if (staffBranchId) {
                    initialBranchId = staffBranchId;
                }
            }

            if (initialBranchId) {
                setFilters(prev => ({ ...prev, branch: initialBranchId }));
            }
            /* old branch check */
            if (false) {

                if (calicutBranch) {
                    initialBranchId = calicutBranch._id;
                    setFilters(prev => ({ ...prev, branch: initialBranchId }));
                }
            }

            fetchStaff(1, searchTerm, filters.department, filters.employmentStatus, initialBranchId);
        } catch (err) {
            console.error('Failed to load branches:', err);
            setBranches([]);
            fetchStaff(1, searchTerm, filters.department, filters.employmentStatus, '');
        }
    };

    // Fetch roles from backend
    const fetchRoles = async () => {
        try {
            setRolesLoading(true);
            const res = await getRolesData('all');
            // Handle different response structures
            const rolesData = res.data?.data || res.data || [];
            setRoles(Array.isArray(rolesData) ? rolesData : []);

        } catch (err) {
            console.error('Failed to load roles:', err);
            setRoles([]);
        } finally {
            setRolesLoading(false);
        }
    };

    // Fetch timings from backend
    const fetchTimings = async () => {
        try {
            const res = await getTimingsData();
            const timingsData = res.data?.data || res.data || [];
            setTimings(Array.isArray(timingsData) ? timingsData : []);
        } catch (err) {
            console.error('Failed to load timings:', err);
            setTimings([]);
        }
    };

    // Pagination handlers
    const handleLimitChange = (newLimit) => {
        if (newLimit === pageSize) return;
        setPageSize(newLimit);
        setPagination(prev => ({ ...prev, limit: newLimit, currentPage: 1 }));
        fetchStaff(1, searchTerm, filters.department, filters.employmentStatus, filters.branch, newLimit);
    };

    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= pagination.totalPages) {
            setPagination(prev => ({ ...prev, currentPage: newPage }));
            fetchStaff(newPage, searchTerm, filters.department, filters.employmentStatus, filters.branch, pageSize);
        }
    };

    const handleSearchChange = (value) => {
        setSearchTerm(value);
    };

    const handleFilterChange = (filterType, value) => {
        setFilters(prev => ({
            ...prev,
            [filterType]: value
        }));
    };

    // Load staff and branches when component mounts
    useEffect(() => {
        fetchBranches();
        fetchRoles();
        fetchTimings();
    }, []);

    // Cleanup object URLs for photo preview
    useEffect(() => {
        return () => {
            if (photoPreview && photoPreview.startsWith('blob:')) {
                URL.revokeObjectURL(photoPreview);
            }
        };
    }, [photoPreview]);

    // Cleanup object URLs for resume preview
    useEffect(() => {
        return () => {
            if (resumePreview && resumePreview.startsWith('blob:')) {
                URL.revokeObjectURL(resumePreview);
            }
        };
    }, [resumePreview]);

    const formatFileSize = (bytes) => {
        if (!bytes) return '';
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const handleDownloadResume = async (staffMember) => {
        if (!staffMember || !staffMember._id) return;
        try {
            setLoading(true);
            showNotification('info', 'Downloading', 'Downloading resume...');
            const response = await downloadStaffResume(staffMember._id);

            // Create blob link to download
            const blob = new Blob([response.data], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;

            const safeName = staffMember.fullName ? staffMember.fullName.replace(/[^a-z0-9]/gi, '_') : 'Staff';
            link.setAttribute('download', `${safeName}_Resume.pdf`);

            document.body.appendChild(link);
            link.click();

            // Cleanup
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(url);

            showNotification('success', 'Download Successful', 'Resume downloaded successfully.');
        } catch (err) {
            console.error('Failed to download resume:', err);
            showNotification('error', 'Download Failed', err?.response?.data?.message || 'Failed to download resume.');
        } finally {
            setLoading(false);
        }
    };

    const isFirstRender = useRef(true);

    // Handle search and filter changes with debounce
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        // Avoid re-fetching if parameters haven't changed (prevents double load when initial branch is set)
        const last = lastFetchedRef.current;
        if (
            last.page === 1 &&
            last.search === (searchTerm || '') &&
            last.department === (filters.department || '') &&
            last.employmentStatus === (filters.employmentStatus ?? '') &&
            last.branch === (filters.branch || '')
        ) {
            return;
        }

        const timeoutId = setTimeout(() => {
            fetchStaff(1, searchTerm, filters.department, filters.employmentStatus, filters.branch, pageSize);
        }, 500); // 500ms debounce

        return () => clearTimeout(timeoutId);
    }, [searchTerm, filters]);

    // Clear messages when switching tabs
    useEffect(() => {
        setError('');
        setSuccess('');
    }, [activeTab]);

    // No client-side filtering needed - server handles it

    const tabOptions = isEditMode
        ? [
            { value: "staffList", label: "Staff List" },
            { value: "newStaff", label: "Edit Staff" }
          ]
        : canAddStaff
            ? [
                { value: "staffList", label: "Staff List" },
                { value: "newStaff", label: "New Staff" }
              ]
            : [
                { value: "staffList", label: "Staff List" }
              ];

    const departments = ['Choose Department', 'HR', 'Accounting', 'Front Office', 'Sales', 'UI/UX', 'Mern', 'Flutter', 'Python', 'Digital Marketing', 'Data Science', 'Data Analytics', 'Business Development'];
    const employmentStatus = ['Choose Employment Status', 'Active', 'Pause', 'Inactive'];

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => {
            const updated = { ...prev, [name]: value };
            if (name === 'branch') {
                // If branch changes, remove this branch from multipleBranches if it was selected
                const updatedMultipleBranches = (prev.multipleBranches || []).filter(bId => bId !== value);
                updated.multipleBranches = updatedMultipleBranches;

                // Filter out any selected timings that do not belong to the allowed branches
                const allowedBranchIds = [value, ...(prev.isMultipleBranch ? updatedMultipleBranches : [])].map(String);
                const validTimeSlots = prev.time.filter(tId => {
                    const timingObj = timings.find(t => t._id === tId);
                    if (!timingObj) return false;
                    const timingBranchId = typeof timingObj.branch === 'object' && timingObj.branch ? timingObj.branch._id : timingObj.branch;
                    return allowedBranchIds.includes(String(timingBranchId));
                });
                updated.time = validTimeSlots;
            }
            return updated;
        });
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: "" }));
        }
    };

    const resetMessages = () => {
        setError("");
        setSuccess("");
    };

    // Helper function to format date for input field
    const formatDateForInput = (dateString) => {
        if (!dateString) return "";
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return "";
        return date.toISOString().split('T')[0];
    };

    const handleEditStaff = (staffMember) => {
        setErrors({});
        setEditingStaff(staffMember);
        setIsEditMode(true);
        setFormData({
            fullName: staffMember.fullName || "",
            dateOfBirth: formatDateForInput(staffMember.dateOfBirth),
            gender: staffMember.gender || "",
            email: staffMember.email || "",
            staffPhoneNumber: staffMember.staffPhoneNumber || "",
            staffWhatsAppNumber: staffMember.staffWhatsAppNumber || "",
            staffPermanentAddress: staffMember.staffPermanentAddress || "",
            district: staffMember.district || "",
            state: staffMember.state || "",
            photo: staffMember.photo || null, // Keep existing URL if available
            department: staffMember.department || "",
            branch: staffMember.branch?._id || staffMember.branch || "",
            isMultipleBranch: staffMember.isMultipleBranch || false,
            multipleBranches: (staffMember.multipleBranches || []).map(b => typeof b === 'object' ? b._id : b),
            role: staffMember.role?._id || staffMember.role || "",
            yearsOfExperience: staffMember.yearsOfExperience || "",
            dateOfJoining: formatDateForInput(staffMember.dateOfJoining),
            employmentStatus: staffMember.employmentStatus || "",
            resignationDate: formatDateForInput(staffMember.resignationDate),
            resume: staffMember.resume || null, // Keep existing URL if available
            remarks: staffMember.remarks || "",
            officialEmail: staffMember.officialEmail || "",
            password: "",
            confirmPassword: "",
            isMentor: staffMember.isMentor || false,
            time: staffMember.time?.map(t => typeof t === 'object' ? t._id : t) || [],
        });
        setPhotoPreview(staffMember.photo || null);
        setResumePreview(staffMember.resume || null);
        setActiveTab('newStaff');
    };

    const handleCancelEdit = () => {
        setErrors({});
        setEditingStaff(null);
        setIsEditMode(false);
        setFormData({
            fullName: "",
            dateOfBirth: "",
            gender: "",
            email: "",
            staffPhoneNumber: "",
            staffWhatsAppNumber: "",
            staffPermanentAddress: "",
            district: "",
            state: "",
            photo: null,
            department: "",
            branch: (localStorage.getItem("role") || "").toLowerCase().trim() !== 'super admin' ? (localStorage.getItem("branch") || "") : "",
            isMultipleBranch: false,
            multipleBranches: [],
            role: "",
            yearsOfExperience: "",
            dateOfJoining: "",
            employmentStatus: "",
            resignationDate: "",
            resume: null,
            remarks: "",
            officialEmail: "",
            password: "",
            confirmPassword: "",
            isMentor: false,
            time: [],
        });
        setPhotoPreview(null);
        setResumePreview(null);
        setShowPassword(false);
        setShowConfirmPassword(false);
        setActiveTab('staffList');
    };

    const handleTabChange = (tabName) => {
        setErrors({});
        if (tabName === 'staffList') {
            handleCancelEdit();
        } else {
            setActiveTab(tabName);
        }
    };

    const handleDeleteStaff = (staffMember) => {
        setDeletingStaff(staffMember);
        setShowDeleteModal(true);
    };

    const handleViewStaff = (staffMember) => {
        setViewingStaff(staffMember);
        setShowViewModal(true);
    };

    const closeViewModal = () => {
        setShowViewModal(false);
        setViewingStaff(null);
    };

    const handleExport = async () => {
        try {
            setLoading(true);
            showNotification('info', 'Exporting', 'Preparing PDF export...');

            // Fetch all staff for export (no pagination)
            const queryParams = new URLSearchParams({
                page: '1',
                limit: '10000',
                ...(filters.branch ? { branch: filters.branch } : {}),
                ...(filters.department ? { department: filters.department } : {}),
                ...(filters.employmentStatus ? { employmentStatus: filters.employmentStatus } : {}),
                ...(searchTerm ? { search: searchTerm } : {})
            });

            const res = await getStaffData(queryParams.toString());
            const rawStaff = res.data?.data || res.data || [];
            const allStaff = filterOutCurrentStaff(Array.isArray(rawStaff) ? rawStaff : []);

            if (allStaff.length === 0) {
                showNotification('error', 'Export Failed', 'No staff found to export');
                return;
            }

            // Create new PDF document
            const doc = new jsPDF('portrait', 'mm', 'a4');

            // Add title
            doc.setFontSize(18);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(247, 147, 30); // Orange color
            doc.text('Staff Management Report', 14, 20);

            // Reset text color
            doc.setTextColor(0, 0, 0);

            // Add export date and total count
            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.text(`Exported on: ${new Date().toLocaleDateString('en-GB')}`, 14, 30);
            doc.text(`Total Staff: ${allStaff.length}`, 14, 35);

            // Prepare table data with only specified columns
            const tableData = allStaff.map(staffMember => {
                const primaryBranch = staffMember.branch?.branchName || 'N/A';
                const additionalBranches = (staffMember.isMultipleBranch && staffMember.multipleBranches?.length > 0)
                    ? ` (+${staffMember.multipleBranches.map(mb => typeof mb === 'object' ? mb.branchName : mb).join(', ')})`
                    : '';
                return [
                    staffMember.fullName || 'N/A',
                    staffMember.email || 'N/A',
                    staffMember.department || 'N/A',
                    staffMember.role?.role || 'N/A',
                    primaryBranch + additionalBranches,
                    staffMember.employmentStatus || 'N/A'
                ];
            });

            // Add table to PDF
            autoTable(doc, {
                startY: 45,
                head: [['Name', 'Email', 'Department', 'Role', 'Branch', 'Status']],
                body: tableData,
                theme: 'striped',
                headStyles: {
                    fillColor: [247, 147, 30],
                    textColor: 255,
                    fontStyle: 'bold',
                    fontSize: 9
                },
                columnStyles: {
                    0: { cellWidth: 'auto', halign: 'left', fontSize: 8 }, // Name
                    1: { cellWidth: 'auto', halign: 'left', fontSize: 8 }, // Email
                    2: { cellWidth: 'auto', halign: 'left', fontSize: 8 }, // Department
                    3: { cellWidth: 'auto', halign: 'left', fontSize: 8 }, // Role
                    4: { cellWidth: 'auto', halign: 'left', fontSize: 8 }, // Branch
                    5: { cellWidth: 'auto', halign: 'center', fontSize: 8 } // Status
                },
                styles: {
                    fontSize: 8,
                    cellPadding: 3,
                    overflow: 'linebreak',
                    lineWidth: 0.1
                },
                margin: { left: 10, right: 10 },
                tableWidth: 'auto'
            });

            // Add page number
            const pageCount = doc.internal.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFontSize(8);
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(128, 128, 128);
                doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.getWidth() - 30, doc.internal.pageSize.getHeight() - 10);
            }

            // Save the PDF
            doc.save(`staff_export_${new Date().toISOString().split('T')[0]}.pdf`);

            showNotification('success', 'Export Successful', `Exported ${allStaff.length} staff to PDF successfully`);
        } catch (error) {
            console.error('Export error:', error);
            showNotification('error', 'Export Failed', 'Failed to export staff data. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const confirmDeleteStaff = async () => {
        if (!deletingStaff) return;

        try {
            setLoading(true);
            setError('');
            const res = await deleteStaffData(deletingStaff._id);
            showNotification('success', 'Success', 'Staff deleted successfully.');
            await fetchStaff(pagination.currentPage, searchTerm, filters.department, filters.employmentStatus, filters.branch);
            setShowDeleteModal(false);
            setDeletingStaff(null);
        } catch (err) {
            showNotification('error', 'Error', err?.response?.data?.message || 'Failed to delete staff');
        } finally {
            setLoading(false);
        }
    };

    const cancelDelete = () => {
        setShowDeleteModal(false);
        setDeletingStaff(null);
    };

    const validateEmail = (email) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(String(email).toLowerCase());
    };

    const validatePhone = (phone) => {
        const digits = String(phone).replace(/\D/g, '');
        return digits.length >= 7 && digits.length <= 15;
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.fullName || !formData.fullName.trim()) {
            newErrors.fullName = "Full name is required";
        }

        if (!formData.dateOfBirth) {
            newErrors.dateOfBirth = "Date of birth is required";
        }

        if (!formData.gender) {
            newErrors.gender = "Gender is required";
        }

        if (!formData.email || !formData.email.trim()) {
            newErrors.email = "Email address is required";
        } else if (!validateEmail(formData.email)) {
            newErrors.email = "Please enter a valid email address";
        }

        if (!formData.staffPhoneNumber || !formData.staffPhoneNumber.trim()) {
            newErrors.staffPhoneNumber = "Staff phone number is required";
        } else if (!validatePhone(formData.staffPhoneNumber)) {
            newErrors.staffPhoneNumber = "Please enter a valid phone number (7-15 digits)";
        }

        if (!formData.department) {
            newErrors.department = "Department is required";
        }

        if (!formData.role) {
            newErrors.role = "Role/Employee type is required";
        }

        if (!formData.branch) {
            newErrors.branch = "Branch is required";
        }

        if (!formData.dateOfJoining) {
            newErrors.dateOfJoining = "Date of joining is required";
        }

        if (!formData.employmentStatus) {
            newErrors.employmentStatus = "Employment status is required";
        }

        if (!formData.officialEmail || !formData.officialEmail.trim()) {
            newErrors.officialEmail = "Official email address is required";
        } else if (!validateEmail(formData.officialEmail)) {
            newErrors.officialEmail = "Please enter a valid official email address";
        }

        if (!isEditMode) {
            if (!formData.password) {
                newErrors.password = "Password is required";
            } else if (formData.password.length < 6) {
                newErrors.password = "Password must be at least 6 characters";
            }
        }

        if (formData.password) {
            if (!formData.confirmPassword) {
                newErrors.confirmPassword = "Confirm password is required";
            } else if (formData.password !== formData.confirmPassword) {
                newErrors.confirmPassword = "Passwords do not match";
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleCreateStaff = async (e) => {
        e.preventDefault();
        resetMessages();

        if (!validateForm()) {
            showNotification('error', 'Validation Error', 'Please fill all required fields correctly.');
            return;
        }

        // Build FormData for file uploads
        const payload = new FormData();

        // Add text fields
        payload.append('fullName', formData.fullName);
        if (formData.dateOfBirth) payload.append('dateOfBirth', formData.dateOfBirth);
        payload.append('gender', formData.gender);
        payload.append('email', formData.email);
        payload.append('staffPhoneNumber', formData.staffPhoneNumber);
        if (formData.staffWhatsAppNumber) payload.append('staffWhatsAppNumber', formData.staffWhatsAppNumber);
        if (formData.staffPermanentAddress) payload.append('staffPermanentAddress', formData.staffPermanentAddress);
        if (formData.district) payload.append('district', formData.district);
        if (formData.state) payload.append('state', formData.state);
        payload.append('department', formData.department);
        payload.append('branch', formData.branch);
        payload.append('isMultipleBranch', formData.isMultipleBranch);
        if (formData.isMultipleBranch && formData.multipleBranches && formData.multipleBranches.length > 0) {
            payload.append('multipleBranches', JSON.stringify(formData.multipleBranches));
        } else {
            payload.append('multipleBranches', JSON.stringify([]));
        }
        payload.append('role', formData.role);
        payload.append('yearsOfExperience', formData.yearsOfExperience ? Number(formData.yearsOfExperience) : 0);
        if (formData.dateOfJoining) payload.append('dateOfJoining', formData.dateOfJoining);
        payload.append('employmentStatus', formData.employmentStatus);
        if (formData.resignationDate) payload.append('resignationDate', formData.resignationDate);
        if (formData.remarks) payload.append('remarks', formData.remarks);
        payload.append('officialEmail', formData.officialEmail);

        // Add files only if they are File objects (new uploads)
        if (formData.photo instanceof File) {
            payload.append('photo', formData.photo);
        } else if (formData.photo && typeof formData.photo === 'string') {
            // If it's a string (existing URL), pass it as a field
            payload.append('photo', formData.photo);
        }

        if (formData.resume instanceof File) {
            payload.append('resume', formData.resume);
        } else if (formData.resume && typeof formData.resume === 'string') {
            // If it's a string (existing URL), pass it as a field
            payload.append('resume', formData.resume);
        }

        // Only include password if it's provided (for new staff or password updates)
        if (formData.password && formData.password.trim() !== '') {
            payload.append('password', formData.password);
        }

        payload.append('isMentor', formData.isMentor);
        if (formData.time && formData.time.length > 0) {
            payload.append('time', JSON.stringify(formData.time));
        }

        try {
            setLoading(true);
            let res;
            if (isEditMode && editingStaff) {
                // Update existing staff
                res = await putStaffData(editingStaff._id, payload);
                showNotification('success', 'Success', 'Staff updated successfully.');
            } else {
                // Create new staff
                res = await postStaffData(payload);
                showNotification('success', 'Success', 'Staff created successfully.');
            }

            // Refresh staff list
            await fetchStaff(pagination.currentPage, searchTerm, filters.department, filters.employmentStatus, filters.branch);
            // Switch tab and reset form
            setActiveTab('staffList');
            setEditingStaff(null);
            setIsEditMode(false);
            setFormData({
                fullName: "",
                dateOfBirth: "",
                gender: "",
                email: "",
                staffPhoneNumber: "",
                staffWhatsAppNumber: "",
                staffPermanentAddress: "",
                district: "",
                state: "",
                photo: null,
                department: "",
                branch: (localStorage.getItem("role") || "").toLowerCase().trim() !== 'super admin' ? (localStorage.getItem("branch") || "") : "",
                isMultipleBranch: false,
                multipleBranches: [],
                role: "",
                yearsOfExperience: "",
                dateOfJoining: "",
                employmentStatus: "",
                resignationDate: "",
                resume: null,
                remarks: "",
                officialEmail: "",
                password: "",
                confirmPassword: "",
                isMentor: false,
                time: [],
            });
            setPhotoPreview(null);
            setResumePreview(null);
            setShowPassword(false);
            setShowConfirmPassword(false);
        } catch (err) {
            console.error('Staff operation error:', err);
            console.error('Error response:', err?.response?.data);
            const msg = err?.response?.data?.message || err?.message || `Failed to ${isEditMode ? 'update' : 'create'} staff`;
            showNotification('error', 'Error', msg);
        } finally {
            setLoading(false);
        }
    };

    const renderStaffList = () => (
        <div className="bg-white p-4 sm:p-6 rounded-lg shadow-md flex-grow">

            {/* Search and Filter Controls */}
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 mb-6">
                <div className="flex-1 sm:mr-4">
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Search Staff"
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
                        value={filters.department}
                        onChange={(e) => handleFilterChange('department', e.target.value)}
                        className="px-4 py-2 border border-gray-300 rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    >
                        <option value="">All Departments</option>
                        {departments.slice(1).map(dept => (
                            <option key={dept} value={dept}>{dept}</option>
                        ))}
                    </select>
                    {auth?.role?.toLowerCase() === 'super admin' ? (
                        <select
                            value={filters.branch}
                            onChange={(e) => handleFilterChange('branch', e.target.value)}
                            className="px-4 py-2 border border-gray-300 rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        >
                            <option value="">All Branches</option>
                            {branches.map(branch => (
                                <option key={branch._id} value={branch._id}>{branch.branchName}</option>
                            ))}
                        </select>
                    ) : (isMultipleBranchUser && userAllowedBranches.length > 1 ? (
                        <select
                            value={filters.branch}
                            onChange={(e) => handleFilterChange('branch', e.target.value)}
                            className="px-4 py-2 border border-gray-300 rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        >
                            <option value="">All My Branches</option>
                            {userAllowedBranches.map(branch => (
                                <option key={branch._id} value={branch._id}>{branch.branchName}</option>
                            ))}
                        </select>
                    ) : null
                    )}
                    <select
                        value={filters.employmentStatus}
                        onChange={(e) => handleFilterChange('employmentStatus', e.target.value)}
                        className="px-4 py-2 border border-gray-300 rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    >
                        <option value="">All Status</option>
                        <option value="Active">Active</option>
                        <option value="Pause">Pause</option>
                        <option value="Inactive">Inactive</option>
                    </select>
                    <button
                        onClick={handleExport}
                        disabled={loading}
                        className="flex items-center px-4 py-2 bg-white text-gray-600 rounded-md font-medium border border-gray-300 hover:bg-gray-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                        {loading ? 'Exporting...' : 'Export'}
                    </button>
                </div>
            </div>

            {/* Staff Table */}
            {loading ? (
                <div className="flex items-center justify-center p-12">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
                        <p className="text-gray-500">Loading staff...</p>
                    </div>
                </div>
            ) : staff.length === 0 ? (
                <div className="flex items-center justify-center p-12">
                    <p className="text-gray-500 text-lg">
                        {searchTerm || filters.department || filters.employmentStatus ? 'No staff found matching your search.' : 'No staff available. Please add staff to view them here.'}
                    </p>
                </div>
            ) : (
                <>
                    {/* Desktop Table View */}
                    <div className="hidden md:block overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                                    <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                                    <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                                    <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Branch</th>
                                    <th className="px-4 lg:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Batches</th>
                                    <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider flex justify-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {staff.map((staffMember) => (
                                    <tr key={staffMember._id} className="hover:bg-gray-50">
                                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="flex-shrink-0 h-10 w-10">
                                                    {staffMember.photo ? (
                                                        <img
                                                            src={staffMember.photo}
                                                            alt={staffMember.fullName}
                                                            className="h-10 w-10 rounded-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center">
                                                            <span className="text-orange-600 font-medium text-sm">
                                                                {staffMember.fullName?.charAt(0)?.toUpperCase() || 'S'}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="ml-4">
                                                    <div className="text-sm font-medium text-gray-900">{staffMember.fullName}</div>
                                                    <div className="text-sm text-gray-500">{staffMember.staffPhoneNumber}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm text-gray-900">{staffMember.email}</div>
                                            <div className="text-sm text-gray-500">{staffMember.officialEmail}</div>
                                        </td>
                                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-900">{staffMember.role?.role || 'N/A'}</td>
                                        <td className="px-4 lg:px-6 py-4 text-sm text-gray-900">
                                            <div className="font-medium">{staffMember.branch?.branchName || 'N/A'}</div>
                                            {staffMember.isMultipleBranch && staffMember.multipleBranches && staffMember.multipleBranches.length > 0 && (
                                                <div className="flex flex-wrap gap-1 mt-1 max-w-xs">
                                                    {staffMember.multipleBranches.map((mb) => {
                                                        const name = typeof mb === 'object' ? mb.branchName : mb;
                                                        const id = typeof mb === 'object' ? mb._id : mb;
                                                        return (
                                                            <span
                                                                key={id}
                                                                className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-orange-50 text-orange-700 border border-orange-200"
                                                                title={`Additional Branch: ${name}`}
                                                            >
                                                                +{name}
                                                            </span>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-center">
                                            {staffMember.role?.role?.toLowerCase() === 'mentor' ? (
                                                staffMember.isMentor ? (
                                                    <button
                                                        onClick={() => navigate('/mentor-batches', { state: { searchMentor: staffMember.fullName } })}
                                                        className="inline-flex items-center px-3 py-1 bg-green-50 text-green-700 hover:bg-green-100 border border-green-200 rounded-md text-xs font-medium transition-colors"
                                                        title="View Mentor Batches"
                                                    >
                                                        View Batches
                                                    </button>
                                                ) : (
                                                    <span className="text-gray-400 text-xs italic">No Batches</span>
                                                )
                                            ) : null}
                                        </td>
                                        <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm font-medium flex justify-center">
                                            <div className="flex space-x-2">
                                                <button
                                                    onClick={() => handleViewStaff(staffMember)}
                                                    className="text-blue-600 hover:text-blue-900"
                                                    title="View Details"
                                                >
                                                    View
                                                </button>
                                                {canEditStaff && (
                                                    <button
                                                        onClick={() => handleEditStaff(staffMember)}
                                                        className="text-orange-600 hover:text-orange-900"
                                                        title="Edit Staff"
                                                    >
                                                        Edit
                                                    </button>
                                                )}
                                                {canDeleteStaff && (
                                                    <button
                                                        onClick={() => handleDeleteStaff(staffMember)}
                                                        className="text-red-600 hover:text-red-900"
                                                        title="Delete Staff"
                                                    >
                                                        Delete
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Card View */}
                    <div className="md:hidden space-y-4">
                        {staff.map((staffMember) => (
                            <div key={staffMember._id} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                                <div className="flex items-start gap-3 mb-3">
                                    <div className="flex-shrink-0 h-12 w-12">
                                        {staffMember.photo ? (
                                            <img
                                                src={staffMember.photo}
                                                alt={staffMember.fullName}
                                                className="h-12 w-12 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="h-12 w-12 rounded-full bg-orange-100 flex items-center justify-center">
                                                <span className="text-orange-600 font-medium text-base">
                                                    {staffMember.fullName?.charAt(0)?.toUpperCase() || 'S'}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-base font-semibold text-gray-900 truncate">{staffMember.fullName}</h3>
                                        <p className="text-sm text-gray-500">{staffMember.staffPhoneNumber}</p>
                                        <p className="text-xs text-gray-500 truncate">{staffMember.email}</p>
                                    </div>
                                </div>
                                <div className="space-y-2 text-sm text-gray-600 mb-3">
                                    <div><span className="font-medium">Department:</span> {staffMember.department || 'N/A'}</div>
                                    <div><span className="font-medium">Role:</span> {staffMember.role?.role || 'N/A'}</div>
                                    <div>
                                        <span className="font-medium">Branch:</span> {staffMember.branch?.branchName || 'N/A'}
                                        {staffMember.isMultipleBranch && staffMember.multipleBranches?.length > 0 && (
                                            <span className="text-orange-600 text-xs ml-1 font-medium">
                                                (+{staffMember.multipleBranches.map(mb => typeof mb === 'object' ? mb.branchName : mb).join(', ')})
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-2 pt-3 border-t border-gray-200">
                                    <button
                                        onClick={() => handleViewStaff(staffMember)}
                                        className="flex-1 sm:flex-none px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100 transition-colors"
                                    >
                                        View
                                    </button>
                                    {canEditStaff && (
                                        <button
                                            onClick={() => handleEditStaff(staffMember)}
                                            className="flex-1 sm:flex-none px-4 py-2 text-sm font-medium text-orange-600 bg-orange-50 rounded-md hover:bg-orange-100 transition-colors"
                                        >
                                            Edit
                                        </button>
                                    )}
                                    {canDeleteStaff && (
                                        <button
                                            onClick={() => handleDeleteStaff(staffMember)}
                                            className="flex-1 sm:flex-none px-4 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-md hover:bg-red-100 transition-colors"
                                        >
                                            Delete
                                        </button>
                                    )}
                                    {staffMember.role?.role?.toLowerCase() === 'mentor' && staffMember.isMentor && (
                                        <button
                                            onClick={() => navigate('/mentor-batches', { state: { searchMentor: staffMember.fullName } })}
                                            className="flex-1 sm:flex-none px-4 py-2 text-sm font-medium text-[#f7931e] bg-orange-50 rounded-md hover:bg-orange-100 transition-colors"
                                        >
                                            Batches
                                        </button>
                                    )}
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
                            className={`w-28 py-2 text-sm font-medium rounded-md border transition-colors duration-200 flex items-center justify-center ${pagination.hasPrevPage && !loading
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
                            className={`w-28 py-2 text-sm font-medium rounded-md border transition-colors duration-200 flex items-center justify-center ${pagination.hasNextPage && !loading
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
    );

    const renderNewStaffForm = () => (
        <form onSubmit={handleCreateStaff} autoComplete="off" className="bg-white p-4 sm:p-6 rounded-lg shadow-md flex-grow">
            {/* Hidden dummy inputs to prevent browser autofill heuristics from filling saved admin credentials */}
            <input
                type="text"
                name="prevent_autofill_email"
                tabIndex={-1}
                aria-hidden="true"
                autoComplete="off"
                style={{ position: 'absolute', opacity: 0, height: 0, width: 0, pointerEvents: 'none', zIndex: -1 }}
            />
            <input
                type="password"
                name="prevent_autofill_password"
                tabIndex={-1}
                aria-hidden="true"
                autoComplete="new-password"
                style={{ position: 'absolute', opacity: 0, height: 0, width: 0, pointerEvents: 'none', zIndex: -1 }}
            />
            <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-4 sm:mb-6">
                {isEditMode ? `Edit Staff - ${editingStaff?.fullName}` : 'Create New Staff'}
            </h2>
            <h3 className="text-base sm:text-lg font-semibold text-gray-800 mb-4">Basic Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Full Name <span className="text-red-500">*</span></label>
                    <input name="fullName" value={formData.fullName} onChange={handleInputChange} type="text" placeholder="Enter full name" className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent ${errors.fullName ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`} />
                    {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName}</p>}
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Date of Birth <span className="text-red-500">*</span></label>
                    <input name="dateOfBirth" value={formData.dateOfBirth} onChange={handleInputChange} type="date" className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent ${errors.dateOfBirth ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`} />
                    {errors.dateOfBirth && <p className="text-red-500 text-xs mt-1">{errors.dateOfBirth}</p>}
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Gender <span className="text-red-500">*</span></label>
                    <select name="gender" value={formData.gender} onChange={handleInputChange} className={`w-full px-4 py-2 border rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent ${errors.gender ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}>
                        <option value="">Choose Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                    </select>
                    {errors.gender && <p className="text-red-500 text-xs mt-1">{errors.gender}</p>}
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Email Address <span className="text-red-500">*</span></label>
                    <input name="email" value={formData.email} onChange={handleInputChange} type="email" placeholder="Enter Email Address" autoComplete="off" className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent ${errors.email ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`} />
                    {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Staff Phone Number <span className="text-red-500">*</span></label>
                    <input name="staffPhoneNumber" value={formData.staffPhoneNumber} onChange={handleInputChange} type="tel" placeholder="Enter Staff Phone Number" className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent ${errors.staffPhoneNumber ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`} />
                    {errors.staffPhoneNumber && <p className="text-red-500 text-xs mt-1">{errors.staffPhoneNumber}</p>}
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Staff WhatsApp Number</label>
                    <input name="staffWhatsAppNumber" value={formData.staffWhatsAppNumber} onChange={handleInputChange} type="tel" placeholder="Enter Staff WhatsApp Number" className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent" />
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Staff Permanent Address</label>
                    <input name="staffPermanentAddress" value={formData.staffPermanentAddress} onChange={handleInputChange} type="text" placeholder="Enter Staff Permanent Address" className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent" />
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">District</label>
                    <input name="district" value={formData.district} onChange={handleInputChange} type="text" placeholder="Enter Staff District" className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent" />
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">State</label>
                    <input name="state" value={formData.state} onChange={handleInputChange} type="text" placeholder="Enter Staff State" className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent" />
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Photo <span className="text-gray-400">(Photo format: JPG/PNG only)</span></label>
                    <div className="relative flex items-center w-full px-4 py-2 border border-gray-300 rounded-md focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-transparent bg-white">
                        <span className="text-gray-500 flex-1 truncate pr-2">
                            {formData.photo instanceof File
                                ? formData.photo.name
                                : formData.photo && typeof formData.photo === 'string'
                                    ? 'Existing photo (click to change)'
                                    : 'Upload Photo'}
                        </span>
                        <input
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                    // Validate file type
                                    if (!file.type.match('image/(jpeg|jpg|png)')) {
                                        showNotification('error', 'Validation Error', 'Please upload only JPG or PNG images');
                                        e.target.value = ''; // Reset input to allow retry
                                        return;
                                    }
                                    setFormData((p) => ({ ...p, photo: file }));
                                    setPhotoPreview(URL.createObjectURL(file));
                                    setError(''); // Clear any previous errors
                                }
                            }}
                            type="file"
                            accept="image/jpeg,image/jpg,image/png"
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                            id="photo-upload"
                            name="photo"
                        />
                        <div className="pointer-events-none flex-shrink-0">
                            <svg className="w-6 h-6 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2zm3-4a1 1 0 011-1h6a1 1 0 011 1v2a1 1 0 01-1 1H7a1 1 0 01-1-1v-2z" clipRule="evenodd"></path>
                            </svg>
                        </div>
                    </div>
                    {photoPreview && (
                        <div className="mt-3 relative w-32 h-32 group">
                            <img
                                src={photoPreview}
                                alt="Profile Preview"
                                className="w-full h-full object-cover rounded-md border border-gray-200"
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    setFormData(p => ({ ...p, photo: null }));
                                    setPhotoPreview(null);
                                }}
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                                title="Remove photo"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <h3 className="text-base sm:text-lg font-semibold text-gray-800 mb-4">Professional Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Department <span className="text-red-500">*</span></label>
                    <select name="department" value={formData.department} onChange={handleInputChange} className={`w-full px-4 py-2 border rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent ${errors.department ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}>
                        {departments.map((dept) => <option key={dept} value={dept === 'Choose Department' ? '' : dept}>{dept}</option>)}
                    </select>
                    {errors.department && <p className="text-red-500 text-xs mt-1">{errors.department}</p>}
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Type of Employee <span className="text-red-500">*</span></label>
                    <select name="role" value={formData.role} onChange={handleInputChange} className={`w-full px-4 py-2 border rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent ${errors.role ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`} disabled={rolesLoading}>
                        <option value="">Choose Role</option>
                        {rolesLoading ? (
                            <option>Loading roles...</option>
                        ) : (
                            roles.map((role) => (
                                <option key={role._id} value={role._id}>
                                    {role.role}
                                </option>
                            ))
                        )}
                    </select>
                    {errors.role && <p className="text-red-500 text-xs mt-1">{errors.role}</p>}
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Branch <span className="text-red-500">*</span></label>
                    <select name="branch" value={formData.branch} onChange={handleInputChange} className={`w-full px-4 py-2 border rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent ${errors.branch ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}>
                        <option value="">Choose Branch</option>
                        {userAllowedBranches.map((branch) => (
                            <option key={branch._id} value={branch._id}>
                                {branch.branchName}
                            </option>
                        ))}
                    </select>
                    {errors.branch && <p className="text-red-500 text-xs mt-1">{errors.branch}</p>}

                    {/* Multiple Branches Checkbox */}
                    <div className="flex items-center space-x-2 mt-3">
                        <input
                            type="checkbox"
                            id="isMultipleBranch"
                            name="isMultipleBranch"
                            checked={Boolean(formData.isMultipleBranch)}
                            onChange={(e) => {
                                const checked = e.target.checked;
                                setFormData(prev => ({
                                    ...prev,
                                    isMultipleBranch: checked,
                                    multipleBranches: checked ? prev.multipleBranches : []
                                }));
                            }}
                            className="h-4 w-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded cursor-pointer"
                        />
                        <label htmlFor="isMultipleBranch" className="text-sm font-medium text-gray-700 cursor-pointer select-none">
                            Allow Additional Branches
                        </label>
                    </div>
                </div>

                {formData.isMultipleBranch && (
                    <div className="col-span-1 md:col-span-2 lg:col-span-3 bg-gradient-to-r from-orange-50/70 to-amber-50/50 p-4 rounded-lg border border-orange-200">
                        <div className="flex items-center justify-between mb-2">
                            <label className="block text-gray-800 font-semibold text-sm">
                                Additional Branches
                                <span className="text-xs font-normal text-gray-500 ml-2">
                                    (Select all additional branches this staff member can access)
                                </span>
                            </label>
                            {formData.multipleBranches?.length > 0 && (
                                <span className="text-xs bg-orange-200 text-orange-800 font-medium px-2 py-0.5 rounded-full">
                                    {formData.multipleBranches.length} selected
                                </span>
                            )}
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                            {branches
                                .filter(b => b._id !== formData.branch)
                                .map((b) => {
                                    const isSelected = formData.multipleBranches?.includes(b._id);
                                    return (
                                        <label
                                            key={b._id}
                                            className={`flex items-center space-x-2 p-2.5 rounded-md border text-xs sm:text-sm cursor-pointer transition-all ${
                                                isSelected
                                                    ? 'bg-orange-100 border-orange-400 text-orange-950 font-medium shadow-sm'
                                                    : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={Boolean(isSelected)}
                                                onChange={(e) => {
                                                    const bId = b._id;
                                                    setFormData(prev => {
                                                        const current = prev.multipleBranches || [];
                                                        const nextList = e.target.checked
                                                            ? [...current, bId]
                                                            : current.filter(id => id !== bId);

                                                        // If removing a branch, also filter out timings from that branch
                                                        let nextTime = prev.time;
                                                        if (!e.target.checked) {
                                                            const allowed = [prev.branch, ...nextList].map(String);
                                                            nextTime = prev.time.filter(tId => {
                                                                const timingObj = timings.find(t => t._id === tId);
                                                                if (!timingObj) return false;
                                                                const tBranch = typeof timingObj.branch === 'object' && timingObj.branch ? timingObj.branch._id : timingObj.branch;
                                                                return allowed.includes(String(tBranch));
                                                            });
                                                        }

                                                        return {
                                                            ...prev,
                                                            multipleBranches: nextList,
                                                            time: nextTime
                                                        };
                                                    });
                                                }}
                                                className="h-4 w-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded"
                                            />
                                            <span className="truncate">{b.branchName}</span>
                                        </label>
                                    );
                                })}
                        </div>
                        {branches.filter(b => b._id !== formData.branch).length === 0 && (
                            <p className="text-xs text-gray-500 italic">No other branches available to add.</p>
                        )}
                    </div>
                )}
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Years of Experience</label>
                    <input name="yearsOfExperience" value={formData.yearsOfExperience} onChange={handleInputChange} type="number" min="0" placeholder="Enter years of experience" className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent" />
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Date of Joining <span className="text-red-500">*</span></label>
                    <input name="dateOfJoining" value={formData.dateOfJoining} onChange={handleInputChange} type="date" className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent ${errors.dateOfJoining ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`} />
                    {errors.dateOfJoining && <p className="text-red-500 text-xs mt-1">{errors.dateOfJoining}</p>}
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Employment Status <span className="text-red-500">*</span></label>
                    <select name="employmentStatus" value={formData.employmentStatus} onChange={handleInputChange} className={`w-full px-4 py-2 border rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent ${errors.employmentStatus ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}>
                        {employmentStatus.map((status) => <option key={status} value={status === 'Choose Employment Status' ? '' : status}>{status}</option>)}
                    </select>
                    {errors.employmentStatus && <p className="text-red-500 text-xs mt-1">{errors.employmentStatus}</p>}
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Resignation Date <span className="text-gray-400">(Only If Inactive)</span></label>
                    <input name="resignationDate" value={formData.resignationDate} onChange={handleInputChange} type="date" className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent" />
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Resume <span className="text-gray-400">(Upload PDF only Max 5MB)</span></label>
                    <div className="relative flex items-center w-full px-4 py-2 border border-gray-300 rounded-md focus-within:ring-2 focus-within:ring-orange-500 focus-within:border-transparent bg-white">
                        <span className="text-gray-500 flex-1 truncate pr-2">
                            {formData.resume instanceof File
                                ? formData.resume.name
                                : formData.resume && typeof formData.resume === 'string'
                                    ? 'Existing resume (click to change)'
                                    : 'Upload resume'}
                        </span>
                        <input
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                    // Validate file type
                                    if (file.type !== 'application/pdf') {
                                        showNotification('error', 'Validation Error', 'Please upload only PDF files');
                                        e.target.value = ''; // Reset input to allow retry
                                        return;
                                    }
                                    // Validate file size (5MB = 5 * 1024 * 1024 bytes)
                                    if (file.size > 5 * 1024 * 1024) {
                                        showNotification('error', 'Validation Error', 'File size must be less than 5MB');
                                        e.target.value = ''; // Reset input to allow retry
                                        return;
                                    }
                                    setFormData((p) => ({ ...p, resume: file }));
                                    if (resumePreview && resumePreview.startsWith('blob:')) {
                                        URL.revokeObjectURL(resumePreview);
                                    }
                                    setResumePreview(URL.createObjectURL(file));
                                    setError(''); // Clear any previous errors
                                }
                            }}
                            type="file"
                            accept="application/pdf"
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                            id="resume-upload"
                            name="resume"
                        />
                        <div className="pointer-events-none flex-shrink-0">
                            <svg className="w-6 h-6 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2zm3-4a1 1 0 011-1h6a1 1 0 011 1v2a1 1 0 01-1 1H7a1 1 0 01-1-1v-2z" clipRule="evenodd"></path>
                            </svg>
                        </div>
                    </div>
                    {formData?.resume && (
                        <div className="mt-3 p-3 bg-gray-50 border border-dashed border-orange-300 rounded-md flex items-center justify-between gap-4">
                            <div className="flex items-center min-w-0">
                                <svg className="w-8 h-8 text-red-500 flex-shrink-0 mr-2" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                                </svg>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-gray-800 truncate">
                                        {formData.resume instanceof File ? formData.resume.name : 'Current_Resume.pdf'}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        {formData.resume instanceof File ? formatFileSize(formData.resume.size) : 'Uploaded to server'}
                                    </p>
                                </div>
                            </div>
                            <div className="flex gap-2 flex-shrink-0">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const url = formData.resume instanceof File
                                            ? resumePreview
                                            : formData.resume;
                                        if (url) {
                                            window.open(url, '_blank');
                                        } else {
                                            showNotification('error', 'Error', 'No preview URL available');
                                        }
                                    }}
                                    className="px-3 py-1.5 text-xs font-medium text-orange-600 bg-orange-50 border border-orange-200 rounded hover:bg-orange-100 transition-colors"
                                >
                                    Preview
                                </button>
                                {!(formData.resume instanceof File) && editingStaff && (
                                    <button
                                        type="button"
                                        onClick={() => handleDownloadResume(editingStaff)}
                                        className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 border border-gray-200 rounded hover:bg-gray-200 transition-colors"
                                    >
                                        Download
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
                <div>
                    {/* <div className="md:col-span-2"> */}
                    <label className="block text-gray-700 font-medium mb-2">Remarks/Notes <span className="text-gray-400">(Optional)</span></label>
                    <input name="remarks" value={formData.remarks} onChange={handleInputChange} type="text" placeholder="Enter Any Remarks or notes" className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent" />
                </div>
            </div>

            {/* Mentor Timings Section */}
            <div className="mb-6 sm:mb-8">
                <div className="flex items-center mb-4">
                    <input
                        type="checkbox"
                        id="isMentor"
                        name="isMentor"
                        checked={formData.isMentor}
                        onChange={(e) => setFormData(prev => ({ ...prev, isMentor: e.target.checked }))}
                        className="h-4 w-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded"
                    />
                    <label htmlFor="isMentor" className="ml-2 block text-gray-700 font-medium">
                        Enable Mentor Role
                    </label>
                </div>

                {formData.isMentor && (
                    <div className="p-4 border border-gray-200 rounded-md bg-gray-50">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Left Side: Dropdown */}
                            <div>
                                <label className="block text-gray-700 font-medium mb-2">Select Timings</label>
                                {!formData.branch ? (
                                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-sm text-amber-800">
                                        Please select a <strong>Branch</strong> under Professional Details first to view and assign branch timings.
                                    </div>
                                ) : (
                                    <>
                                        <select
                                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent bg-white"
                                            onChange={(e) => {
                                                const selectedId = e.target.value;
                                                if (selectedId && !formData.time.includes(selectedId)) {
                                                    setFormData(prev => ({
                                                        ...prev,
                                                        time: [...prev.time, selectedId]
                                                    }));
                                                }
                                                e.target.value = ""; // reset dropdown after selection
                                            }}
                                            defaultValue=""
                                        >
                                            <option value="" disabled>-- Select a Timing --</option>
                                            {timings
                                                .filter(t => {
                                                    const timingBranchId = typeof t.branch === 'object' && t.branch ? t.branch._id : t.branch;
                                                    const allowedBranchIds = [formData.branch, ...(formData.isMultipleBranch ? formData.multipleBranches : [])].map(String);
                                                    return allowedBranchIds.includes(String(timingBranchId)) && !formData.time.includes(t._id);
                                                })
                                                .map(t => {
                                                    const timingBranchId = typeof t.branch === 'object' && t.branch ? t.branch._id : t.branch;
                                                    const branchObj = branches.find(b => String(b._id) === String(timingBranchId));
                                                    const branchTag = (formData.isMultipleBranch && formData.multipleBranches?.length > 0 && branchObj)
                                                        ? ` (${branchObj.branchName})`
                                                        : '';
                                                    return (
                                                        <option key={t._id} value={t._id}>{t.timeSlot}{branchTag}</option>
                                                    );
                                                })}
                                        </select>
                                        {/*

                    ) : (isMultipleBranchUser && userAllowedBranches.length > 1 ? (
                        <select
                            value={filters.branch}
                            onChange={(e) => handleFilterChange('branch', e.target.value)}
                            className="px-4 py-2 border border-gray-300 rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        >
                            <option value="">All My Branches</option>
                            {userAllowedBranches.map(branch => (
                                <option key={branch._id} value={branch._id}>{branch.branchName}</option>
                            ))}
                        </select>
                    ) : null
                                        */}
                                        {timings.filter(t => {
                                            const timingBranchId = typeof t.branch === 'object' && t.branch ? t.branch._id : t.branch;
                                            const allowedBranchIds = [formData.branch, ...(formData.isMultipleBranch ? formData.multipleBranches : [])].map(String);
                                            return allowedBranchIds.includes(String(timingBranchId));
                                        }).length === 0 && (
                                            <p className="text-sm text-gray-500 mt-2">No timings available for the selected branch(es). Please add timings in the system.</p>
                                        )}
                                    </>
                                )}
                            </div>

                            {/* Right Side: Selected Timings */}
                            <div>
                                <label className="block text-gray-700 font-medium mb-2">Selected Timings</label>
                                <div className="flex flex-wrap gap-2">
                                    {formData.time.length === 0 ? (
                                        <p className="text-sm text-gray-500 italic mt-2">No timings selected yet.</p>
                                    ) : (
                                        formData.time.map((id, index) => {
                                            const timingObj = timings.find(t => t._id === id);
                                            const isDragging = draggedIndex === index;
                                            return (
                                                <div
                                                    key={id}
                                                    draggable
                                                    onDragStart={(e) => handleDragStart(e, index)}
                                                    onDragOver={(e) => handleDragOver(e, index)}
                                                    onDragEnd={handleDragEnd}
                                                    className={`flex items-center bg-orange-100 text-orange-800 px-3 py-1.5 rounded-full text-sm font-medium border border-orange-200 transition-all select-none cursor-grab active:cursor-grabbing ${isDragging ? 'opacity-50 border-dashed border-orange-400 bg-orange-50 scale-95' : 'hover:scale-105 hover:bg-orange-200'}`}
                                                >
                                                    <svg className="w-4 h-4 mr-1.5 text-orange-400 cursor-grab active:cursor-grabbing flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                                                        <path d="M8.5 6a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 6a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 6a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm7-12a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 6a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zm0 6a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"/>
                                                    </svg>
                                                    <span>{timingObj ? timingObj.timeSlot : "Unknown Timing"}</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setFormData(prev => ({
                                                                ...prev,
                                                                time: prev.time.filter(tId => tId !== id)
                                                            }));
                                                        }}
                                                        className="ml-2 text-orange-500 hover:text-orange-950 focus:outline-none flex-shrink-0"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                                        </svg>
                                                    </button>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <h3 className="text-base sm:text-lg font-semibold text-gray-800 mb-4">Login & Access</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
                <div>
                    <label className="block text-gray-700 font-medium mb-2">Staff's Official Email Address <span className="text-red-500">*</span></label>
                    <input name="officialEmail" value={formData.officialEmail} onChange={handleInputChange} type="email" placeholder="Enter Staff's Official Email Address" autoComplete="off" className={`w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent ${errors.officialEmail ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`} />
                    {errors.officialEmail && <p className="text-red-500 text-xs mt-1">{errors.officialEmail}</p>}
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">
                        {isEditMode ? 'Update Password' : 'Create Password'} {(!isEditMode || formData.password || formData.confirmPassword) && <span className="text-red-500">*</span>}
                        {isEditMode && <span className="text-red-400 text-[12px] ml-1">(Leave blank to keep current password)</span>}
                    </label>
                    <div className="relative">
                        <input
                            name="password"
                            value={formData.password}
                            onChange={handleInputChange}
                            type={showPassword ? "text" : "password"}
                            placeholder={isEditMode ? "Enter new password (optional)" : "Create A Password"}
                            autoComplete="new-password"
                            className={`w-full pl-4 pr-10 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent ${errors.password ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-orange-500 focus:outline-none"
                        >
                            {showPassword ? (
                                <IoEyeOffOutline className="h-5 w-5" />
                            ) : (
                                <IoEyeOutline className="h-5 w-5" />
                            )}
                        </button>
                    </div>
                    {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
                </div>
                <div>
                    <label className="block text-gray-700 font-medium mb-2">
                        {isEditMode ? 'Confirm New Password' : 'Confirm Password'} {(!isEditMode || formData.password || formData.confirmPassword) && <span className="text-red-500">*</span>}
                        {isEditMode && <span className="text-red-400 text-[12px] ml-1">(Only if updating password)</span>}
                    </label>
                    <div className="relative">
                        <input
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleInputChange}
                            type={showConfirmPassword ? "text" : "password"}
                            placeholder={isEditMode ? "Re-enter new password (optional)" : "Re-Enter The Password"}
                            autoComplete="new-password"
                            className={`w-full pl-4 pr-10 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent ${errors.confirmPassword ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-orange-500 focus:outline-none"
                        >
                            {showConfirmPassword ? (
                                <IoEyeOffOutline className="h-5 w-5" />
                            ) : (
                                <IoEyeOutline className="h-5 w-5" />
                            )}
                        </button>
                    </div>
                    {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>}
                </div>
            </div>
            <div className="flex flex-col sm:flex-row justify-end gap-3 sm:gap-4 mt-6 sm:mt-8">
                <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="w-full sm:w-auto px-4 sm:px-6 py-2 border border-gray-300 rounded-md font-medium text-gray-700 hover:bg-gray-100 transition-colors duration-200"
                >
                    Cancel
                </button>
                <button type="submit" disabled={loading} className="w-full sm:w-auto px-4 sm:px-6 py-2 bg-orange-500 text-white rounded-md font-medium shadow-md hover:bg-orange-600 transition-colors duration-200 disabled:opacity-60">
                    {loading
                        ? (isEditMode ? 'Updating...' : 'Creating...')
                        : (isEditMode ? 'Update Staff' : 'Create Staff')
                    }
                </button>
            </div>
        </form>
    );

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
                <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto no-scrollbar">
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
        <div>
            <style>{`
                .no-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .no-scrollbar {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>
            <Navbar headData={headData} activeTab={activeTab}>
                <Tabs tabs={tabOptions} activeTab={activeTab} setActiveTab={handleTabChange} />
            </Navbar>

            {/* Conditional Rendering */}
            {activeTab === 'staffList' ? renderStaffList() : renderNewStaffForm()}

            {/* Notification Modal */}
            <NotificationModal />

            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg p-4 sm:p-6 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto no-scrollbar">
                        <div className="flex items-center mb-4">
                            <div className="flex-shrink-0">
                                <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                                </svg>
                            </div>
                            <div className="ml-3">
                                <h3 className="text-lg font-medium text-gray-900">Delete Staff</h3>
                            </div>
                        </div>
                        <div className="mb-4">
                            <p className="text-sm text-gray-500">
                                Are you sure you want to delete the staff <strong>"{deletingStaff?.fullName}"</strong>?
                                This action cannot be undone.
                            </p>
                        </div>
                        <div className="flex flex-col sm:flex-row justify-end gap-3">
                            <button
                                onClick={cancelDelete}
                                className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDeleteStaff}
                                disabled={loading}
                                className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {loading ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* View Staff Details Modal */}
            {showViewModal && viewingStaff && (
                <>
                    <style>{`
                        @media print {
                            @page {
                                margin: 0;
                            }
                            body * {
                                visibility: hidden;
                            }
                            .print-modal-content, .print-modal-content * {
                                visibility: visible;
                            }
                            .print-modal-content {
                                position: absolute;
                                left: 0;
                                top: 0;
                                width: 100%;
                                max-width: 100% !important;
                                margin: 0;
                                padding: 0;
                                box-shadow: none;
                                border: none;
                                background: white;
                            }
                            .print-modal-content .print-hide {
                                display: none !important;
                            }
                            .print-modal-content .print-full-width {
                                width: 100% !important;
                                max-width: 100% !important;
                            }
                        }
                    `}</style>
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 print:block print:bg-white print:opacity-100 print:p-0">
                        <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto no-scrollbar print-modal-content">
                            {/* Modal Header */}
                            <div className="px-4 sm:px-8 py-4 sm:py-6 border-b border-gray-200 print:px-4 print:py-4 print-full-width">
                                <div className="flex justify-between items-start gap-4">
                                    <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 break-words">{viewingStaff.fullName}</h1>
                                    <button
                                        onClick={closeViewModal}
                                        className="flex items-center text-black gap-1 text-sm border border-gray-300 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors print-hide flex-shrink-0"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path>
                                        </svg>
                                        <span className="hidden sm:inline">Back</span>
                                    </button>
                                </div>
                            </div>

                            {/* Modal Body */}
                            <div className="px-4 sm:px-8 py-4 sm:py-6 print:px-4 print:py-4 print-full-width">
                                <div className="flex flex-col md:flex-row gap-6 sm:gap-10 print:flex-col print:gap-4 print-full-width">
                                    {/* Left Column - Details */}
                                    <div className="flex-1 space-y-6 print:flex-none print-full-width">
                                        {/* Basic Details */}
                                        <div>
                                            <h2 className="text-[#f7931e] font-semibold mb-4 text-lg italic">
                                                Basic Details
                                            </h2>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 text-xs sm:text-sm print:grid-cols-2 print-full-width">
                                                <p className="leading-6"><span className="font-semibold text-gray-900">Full Name:</span> <span className="text-gray-600">{viewingStaff.fullName || 'N/A'}</span></p>
                                                <p className="leading-6"><span className="font-semibold text-gray-900">Date of Birth:</span> <span className="text-gray-600">{viewingStaff.dateOfBirth ? new Date(viewingStaff.dateOfBirth).toLocaleDateString('en-GB').replace(/\//g, ' / ') : 'N/A'}</span></p>
                                                <p className="leading-6"><span className="font-semibold text-gray-900">Gender:</span> <span className="text-gray-600">{viewingStaff.gender || 'N/A'}</span></p>
                                                <p className="leading-6"><span className="font-semibold text-gray-900">Email Address:</span> <span className="text-gray-600">{viewingStaff.email || 'N/A'}</span></p>
                                                <p className="leading-6"><span className="font-semibold text-gray-900">Staff Phone Number:</span> <span className="text-gray-600">{viewingStaff.staffPhoneNumber || 'N/A'}</span></p>
                                                <p className="leading-6"><span className="font-semibold text-gray-900">Staff WhatsApp Number:</span> <span className="text-gray-600">{viewingStaff.staffWhatsAppNumber || 'N/A'}</span></p>
                                                <p className="col-span-2 leading-6"><span className="font-semibold text-gray-900">Staff Permanent Address:</span> <span className="text-gray-600">{viewingStaff.staffPermanentAddress || 'N/A'}</span></p>
                                                <p className="leading-6"><span className="font-semibold text-gray-900">District:</span> <span className="text-gray-600">{viewingStaff.district || 'N/A'}</span></p>
                                                <p className="leading-6"><span className="font-semibold text-gray-900">State:</span> <span className="text-gray-600">{viewingStaff.state || 'N/A'}</span></p>
                                            </div>
                                        </div>

                                        {/* Professional Details */}
                                        <div>
                                            <h2 className="text-[#f7931e] font-semibold mb-4 text-lg italic">
                                                Professional Details
                                            </h2>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 text-xs sm:text-sm print:grid-cols-2 print-full-width">
                                                <p className="leading-6"><span className="font-semibold text-gray-900">ID:</span> <span className="text-gray-600">{viewingStaff._id?.slice(-4) || 'N/A'}</span></p>
                                                <p className="leading-6"><span className="font-semibold text-gray-900">Department:</span> <span className="text-gray-600">{viewingStaff.department || 'N/A'}</span></p>
                                                <p className="leading-6"><span className="font-semibold text-gray-900">Branch:</span> <span className="text-gray-600">{viewingStaff.branch?.branchName || 'N/A'}</span></p>
                                                {viewingStaff.isMultipleBranch && viewingStaff.multipleBranches && viewingStaff.multipleBranches.length > 0 && (
                                                    <div className="col-span-1 sm:col-span-2 leading-6">
                                                        <span className="font-semibold text-gray-900">Additional Branches:</span>
                                                        <div className="inline-flex flex-wrap gap-1.5 ml-2 mt-1 align-middle">
                                                            {viewingStaff.multipleBranches.map(mb => (
                                                                <span
                                                                    key={typeof mb === 'object' ? mb._id : mb}
                                                                    className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800 border border-orange-200"
                                                                >
                                                                    {typeof mb === 'object' ? mb.branchName : mb}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                                <p className="leading-6"><span className="font-semibold text-gray-900">Role:</span> <span className="text-gray-600">{viewingStaff.role?.role || 'N/A'}</span></p>
                                                <p className="leading-6"><span className="font-semibold text-gray-900">Years of Experience:</span> <span className="text-gray-600">{viewingStaff.yearsOfExperience || 'N/A'}</span></p>
                                                <p className="leading-6"><span className="font-semibold text-gray-900">Date of Joining:</span> <span className="text-gray-600">{viewingStaff.dateOfJoining ? new Date(viewingStaff.dateOfJoining).toLocaleDateString('en-GB').replace(/\//g, ' / ') : 'N/A'}</span></p>
                                                {viewingStaff.resignationDate && (
                                                    <p className="leading-6"><span className="font-semibold text-gray-900">Resignation Date (Only if Inactive):</span> <span className="text-gray-600">{new Date(viewingStaff.resignationDate).toLocaleDateString('en-GB').replace(/\//g, ' / ')}</span></p>
                                                )}
                                                <p className="leading-6">
                                                    <span className="font-semibold text-gray-900">Employment Status:</span>{" "}
                                                    <span className="text-blue-600 font-medium">{viewingStaff.employmentStatus || 'N/A'}</span>
                                                </p>
                                                {viewingStaff.remarks && (
                                                    <p className="col-span-2 leading-6">
                                                        <span className="font-semibold text-gray-900">Remarks/Notes (Optional):</span>{" "}
                                                        <span className="text-gray-600">{viewingStaff.remarks}</span>
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Resume & Documents */}
                                        {viewingStaff.resume && (
                                            <div className="print-hide">
                                                <h2 className="text-[#f7931e] font-semibold mb-4 text-lg italic">
                                                    Resume & Documents
                                                </h2>
                                                <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg flex items-center justify-between gap-4 max-w-md">
                                                    <div className="flex items-center min-w-0">
                                                        <svg className="w-10 h-10 text-red-500 flex-shrink-0 mr-3" fill="currentColor" viewBox="0 0 20 20">
                                                            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                                                        </svg>
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-semibold text-gray-800 truncate">
                                                                {viewingStaff.fullName ? `${viewingStaff.fullName}_Resume.pdf` : 'Staff_Resume.pdf'}
                                                            </p>
                                                            <p className="text-xs text-gray-500">PDF Document</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-2 flex-shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => window.open(viewingStaff.resume, '_blank')}
                                                            className="px-3 py-1.5 text-xs font-semibold text-orange-600 bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 transition-colors"
                                                        >
                                                            View
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDownloadResume(viewingStaff)}
                                                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#f7931e] rounded-lg hover:bg-[#e67c00] transition-colors"
                                                        >
                                                            Download
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Right Column - Profile Image */}
                                    <div className="flex flex-col items-center print-hide">
                                        <div className="w-32 h-32 sm:w-48 sm:h-48 rounded-full overflow-hidden mb-4">
                                            {viewingStaff.photo ? (
                                                <img
                                                    src={viewingStaff.photo}
                                                    alt={viewingStaff.fullName}
                                                    className="w-full h-full rounded-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full rounded-full bg-gray-200 flex items-center justify-center">
                                                    <span className="text-gray-500 text-3xl sm:text-4xl font-medium">
                                                        {viewingStaff.fullName?.charAt(0)?.toUpperCase() || 'S'}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Modal Footer */}
                            <div className="px-4 sm:px-8 py-4 sm:py-6 border-t border-gray-200 print-hide">
                                <div className="flex flex-col sm:flex-row justify-end gap-3">
                                    {canEditStaff && (
                                        <button
                                            onClick={() => {
                                                closeViewModal();
                                                handleEditStaff(viewingStaff);
                                            }}
                                            className="w-full sm:w-auto bg-gray-100 border border-gray-300 text-gray-700 px-5 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                                        >
                                            Edit
                                        </button>
                                    )}
                                    {viewingStaff.isMentor && (
                                        <button
                                            onClick={() => {
                                                closeViewModal();
                                                navigate('/mentor-batches', { state: { searchMentor: viewingStaff.fullName } });
                                            }}
                                            className="w-full sm:w-auto bg-green-600 text-white px-5 py-2 rounded-lg hover:bg-green-700 transition-colors"
                                        >
                                            View Batches
                                        </button>
                                    )}
                                    <button
                                        onClick={() => window.print()}
                                        className="w-full sm:w-auto bg-[#f7931e] text-white px-5 py-2 rounded-lg hover:bg-[#e67c00] transition-colors"
                                    >
                                        Print
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

        </div>
    )
}

// export default StaffManagement
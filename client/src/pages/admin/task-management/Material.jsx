import React, { useState, useEffect, useRef } from 'react'
import Tabs from '../../../components/button/Tabs';
import { Navbar } from '../../../components/admin/AdminNavBar';
import AdminService from '../../../services/admin-api-service/AdminService';


// Helper to compare arrays of objects or IDs for equality
const areItemListsEqual = (listA = [], listB = []) => {
  if (!listA && !listB) return true;
  if (!listA || !listB) return false;
  if (listA.length !== listB.length) return false;
  const idsA = listA.map(item => (typeof item === 'object' && item !== null ? item._id : item)).filter(Boolean).map(String).sort().join(',');
  const idsB = listB.map(item => (typeof item === 'object' && item !== null ? item._id : item)).filter(Boolean).map(String).sort().join(',');
  return idsA === idsB;
};

const Material = () => {
  const [activeTab, setActiveTab] = useState('materialList');
  const [loading, setLoading] = useState(false);
  const [materials, setMaterials] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [batches, setBatches] = useState([]);
  const [interns, setInterns] = useState([]);
  const [branches, setBranches] = useState([]);
  const [branchesLoading, setBranchesLoading] = useState(false);
  const [selectedBranches, setSelectedBranches] = useState([]);
  const [isBranchDropdownOpen, setIsBranchDropdownOpen] = useState(false);

  // Form data
  const [formData, setFormData] = useState({
    title: '',
    mentor: '',
    attachments: null, // Will store File object or URL string
    audience: '',
    allowDownload: true,
  });

  // Audience-specific selections
  const [selectedBatches, setSelectedBatches] = useState([]);
  const [selectedInterns, setSelectedInterns] = useState([]);
  const [selectedCourses, setSelectedCourses] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);

  // Search states
  const [batchSearchTerm, setBatchSearchTerm] = useState('');
  const [internSearchTerm, setInternSearchTerm] = useState('');
  const [courseSearchTerm, setCourseSearchTerm] = useState('');
  const [categorySearchTerm, setCategorySearchTerm] = useState('');

  // Loaded option states
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);

  // Loading states
  const [batchesLoading, setBatchesLoading] = useState(false);
  const [internsLoading, setInternsLoading] = useState(false);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const isInitialized = useRef(false);
  const lastFetchedParams = useRef({ search: '', audience: '', mentor: '', branch: '', page: 1 });
  const lastInternBranchIdsRef = useRef(null);

  // File upload - will store File object or URL string
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileName, setFileName] = useState('');

  // Edit mode
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [notification, setNotification] = useState({
    show: false,
    type: 'success', // 'success', 'error', 'info'
    title: '',
    message: ''
  });
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingMaterial, setDeletingMaterial] = useState(null);
  const [errors, setErrors] = useState({});

  // View modal state
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewingMaterial, setViewingMaterial] = useState(null);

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
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    audience: '',
    mentor: '',
    branch: ''
  });

  const audiences = ['All interns', 'By batches', 'By Category', 'By Courses', 'Individual interns'];
  const tabOptions = [
    { value: "materialList", label: "Material List" },
    { value: "new-material", label: "New Material" }
  ];

  // Initialize AdminService
  const adminService = AdminService();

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

  // Pagination handlers
  const handleLimitChange = (newLimit) => {
    if (newLimit === pageSize) return;
    setPageSize(newLimit);
    setPagination(prev => ({ ...prev, limit: newLimit, currentPage: 1 }));
    loadMaterials(1, searchTerm, filters.audience, filters.mentor, filters.branch, newLimit);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination(prev => ({ ...prev, currentPage: newPage }));
      lastFetchedParams.current.page = newPage;
      loadMaterials(newPage, searchTerm, filters.audience, filters.mentor, filters.branch, pageSize);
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

  // Initialize data once on mount
  const initializeData = async () => {
    try {
      setLoading(true);

      // 1. Load branches first to determine the default branch
      const branchesData = await loadBranches();

      // 2. Resolve default branch based on role
      let defaultBranch = '';
      const role = localStorage.getItem("role")?.toLowerCase() || "";
      if (branchesData.length > 0) {
        if (role === "super admin") {
          const calicutBranch = branchesData.find(b => b.branchName?.toLowerCase().includes("calicut"));
          defaultBranch = calicutBranch ? calicutBranch._id : branchesData[0]._id;
        } else {
          let ownBranchId = localStorage.getItem("branch");
          if (!ownBranchId || ownBranchId === "undefined" || ownBranchId === "null") {
            try {
              const profileRes = await adminService.getUserProfile();
              const profileBranch = profileRes?.data?.user?.branch;
              if (profileBranch) {
                ownBranchId = typeof profileBranch === 'object' ? profileBranch._id : profileBranch;
                localStorage.setItem("branch", ownBranchId);
              }
            } catch (e) {
              console.error("Failed to fetch staff profile for branch:", e);
            }
          }
          if (ownBranchId && branchesData.some(b => String(b._id) === String(ownBranchId))) {
            defaultBranch = ownBranchId;
          } else {
            const calicutBranch = branchesData.find(b => b.branchName?.toLowerCase().includes("calicut"));
            defaultBranch = calicutBranch ? calicutBranch._id : branchesData[0]._id;
          }
        }
      }

      // 3. Set the filter state with the resolved default branch
      setFilters(prev => ({
        ...prev,
        branch: defaultBranch
      }));

      // 4. Record params to prevent duplicate calls from debounce effect
      lastFetchedParams.current = {
        page: 1,
        search: '',
        audience: '',
        mentor: '',
        branch: defaultBranch
      };

      // 5. Load materials with defaultBranch AND load other lookups in parallel
      await Promise.all([
        loadMaterials(1, '', '', '', defaultBranch),
        loadMentors(),
        loadBatches(),
        loadInterns()
      ]);

      isInitialized.current = true;
    } catch (err) {
      console.error('Failed to initialize materials data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    initializeData();
  }, []);

  // Close branch dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isBranchDropdownOpen && !event.target.closest('.branch-dropdown-container')) {
        setIsBranchDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isBranchDropdownOpen]);

  // Automatically clear selected audience items (batches, interns, courses, categories) that do not belong to the selected branches
  useEffect(() => {
    // Only run audience/branch alignment when on the new-material tab
    if (activeTab !== 'new-material') return;

    if (selectedBranches.length > 0) {
      // Clear batches that do not match selected branches
      setSelectedBatches(prev => {
        const next = prev.filter(batch => {
          const branchId = batch.branch?._id || batch.branch;
          return selectedBranches.some(b => b._id === branchId);
        });
        return next.length === prev.length ? prev : next;
      });

      // Clear interns that do not match selected branches
      setSelectedInterns(prev => {
        const next = prev.filter(intern => {
          const branchId = intern.branch?._id || intern.branch;
          return selectedBranches.some(b => b._id === branchId);
        });
        return next.length === prev.length ? prev : next;
      });

      // Clear categories that do not match selected branches
      setSelectedCategories(prev => {
        const next = prev.filter(category => {
          const catBranches = category.branch || [];
          if (catBranches.length === 0) return true; // Global category/No branch restriction
          return catBranches.some(cb => {
            const cbId = cb?._id || cb;
            return selectedBranches.some(b => b._id === cbId);
          });
        });
        return next.length === prev.length ? prev : next;
      });

      // Clear courses that do not match selected branches
      setSelectedCourses(prev => {
        const next = prev.filter(course => {
          const branchId = course.branch?._id || course.branch;
          if (!branchId) return true;
          return selectedBranches.some(b => b._id === branchId);
        });
        return next.length === prev.length ? prev : next;
      });

      // Fetch filtered data based on active audience type when branches are toggled
      if (formData.audience === 'Individual interns' || formData.audience === 'All interns') {
        const branchIds = selectedBranches.map(b => b._id).sort().join(',');
        if (lastInternBranchIdsRef.current !== branchIds) {
          lastInternBranchIdsRef.current = branchIds;
          loadInterns();
        }
      } else if (formData.audience === 'By batches') {
        if (batches.length === 0) {
          loadBatches();
        }
      } else if (formData.audience === 'By Category') {
        if (categories.length === 0) {
          loadCategories();
        }
      } else if (formData.audience === 'By Courses') {
        if (courses.length === 0) {
          loadCourses();
        }
      }
    } else {
      // If no branches are selected and we are creating a new material (not editing), clear audience selections
      if (!editingMaterial) {
        setSelectedBatches(prev => (prev.length === 0 ? prev : []));
        setSelectedInterns(prev => (prev.length === 0 ? prev : []));
        setSelectedCourses(prev => (prev.length === 0 ? prev : []));
        setSelectedCategories(prev => (prev.length === 0 ? prev : []));
        setFormData(prev => (prev.audience ? { ...prev, audience: '' } : prev));
      }
    }
  }, [selectedBranches, formData.audience, activeTab]);

  // Handle search and filter changes with debounce
  useEffect(() => {
    if (!isInitialized.current) {
      return;
    }

    if (
      lastFetchedParams.current.page === 1 &&
      lastFetchedParams.current.search === searchTerm &&
      lastFetchedParams.current.audience === filters.audience &&
      lastFetchedParams.current.mentor === filters.mentor &&
      lastFetchedParams.current.branch === filters.branch
    ) {
      return;
    }

    const timeoutId = setTimeout(() => {
      lastFetchedParams.current = {
        page: 1,
        search: searchTerm,
        audience: filters.audience,
        mentor: filters.mentor,
        branch: filters.branch
      };
      loadMaterials(1, searchTerm, filters.audience, filters.mentor, filters.branch, pageSize);
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [searchTerm, filters]);

  // Load materials
  const loadMaterials = async (page = 1, search = '', audience = '', mentor = '', branch = '', limit = pageSize) => {
    try {
      setLoading(true);

      const currentLimit = limit || pageSize || 5;
      // Build query parameters
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: currentLimit.toString()
      });

      if (search) queryParams.append('search', search);
      if (audience) queryParams.append('audience', audience);
      if (mentor) queryParams.append('mentor', mentor);
      if (branch) queryParams.append('branch', branch);

      const response = await adminService.getMaterialsData(queryParams.toString());
      setMaterials(response.data || []);

      // Update pagination state
      if (response.pagination) {
        setPagination(response.pagination);
      }
    } catch (error) {
      console.error('Error loading materials:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load mentors (staff)
  const loadMentors = async () => {
    try {
      // Fetch all staff (not paginated) to get all mentors
      const response = await adminService.getStaffData('page=1&limit=10000');
      const staffData = response?.data || [];
      if (Array.isArray(staffData)) {
        // Filter all mentors from staff data (both Active and Inactive)
        // Check role.role since staff model uses role reference (not typeOfEmployee)
        const mentorsData = staffData.filter(staff => {
          const roleName = staff.role?.role?.toLowerCase();
          return roleName === 'mentor' || staff.typeOfEmployee === 'Mentor';
        });
        console.log("All mentors (Active and Inactive):", mentorsData.length, mentorsData);
        setMentors(mentorsData);
      } else {
        setMentors([]);
      }
    } catch (error) {
      console.error('Error loading mentors:', error);
      setMentors([]);
    }
  };

  // Load batches
  const loadBatches = async () => {
    try {
      const response = await adminService.getBatchesData('page=1&limit=10000');
      setBatches(response.data || []);
    } catch (error) {
      console.error('Error loading batches:', error);
    }
  };

  // Load branches
  const loadBranches = async () => {
    try {
      setBranchesLoading(true);
      const response = await adminService.getBranchesData();
      const branchesData = (response?.data || []).filter(b => b.isActive !== false);
      setBranches(branchesData);
      return branchesData;
    } catch (error) {
      console.error('Error loading branches:', error);
      return [];
    } finally {
      setBranchesLoading(false);
    }
  };

  // Load interns
  const loadInterns = async () => {
    try {
      setInternsLoading(true);
      const branchIds = selectedBranches.map(b => b._id).join(',');
      const response = await adminService.getInternsData(`page=1&limit=10000&courseStatus=Ongoing${branchIds ? `&branch=${branchIds}` : ''}`);
      setInterns(response.data || []);
    } catch (error) {
      console.error('Error loading interns:', error);
    } finally {
      setInternsLoading(false);
    }
  };

  // Load courses
  const loadCourses = async () => {
    try {
      setCoursesLoading(true);
      const response = await adminService.getCoursesData('page=1&limit=10000');
      setCourses(response?.data || []);
    } catch (error) {
      console.error('Error loading courses:', error);
    } finally {
      setCoursesLoading(false);
    }
  };

  // Load categories
  const loadCategories = async () => {
    try {
      setCategoriesLoading(true);
      const response = await adminService.getCategoriesData('page=1&limit=10000');
      setCategories(response?.data || []);
    } catch (error) {
      console.error('Error loading categories:', error);
    } finally {
      setCategoriesLoading(false);
    }
  };

  // Automatically select all ongoing interns of selected branches when 'All interns' is selected
  useEffect(() => {
    if (formData.audience === 'All interns' && interns.length > 0) {
      const ongoingInterns = interns.filter(intern => {
        const branchId = intern.branch?._id || intern.branch;
        const matchesBranch = selectedBranches.some(b => b._id === branchId);
        return intern.courseStatus === 'Ongoing' && matchesBranch;
      });
      setSelectedInterns(prev => (areItemListsEqual(prev, ongoingInterns) ? prev : ongoingInterns));
    }
  }, [formData.audience, interns, selectedBranches]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });

    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: "" }));
    }

    // Clear selections when audience changes
    if (name === 'audience') {
      setSelectedBatches([]);
      setSelectedInterns([]);
      setSelectedCourses([]);
      setSelectedCategories([]);
      if (value === 'By Category') {
        loadCategories();
      } else if (value === 'By Courses') {
        loadCourses();
      } else if (value === 'Individual interns' || value === 'All interns') {
        loadInterns();
      }
      if (errors.audienceData) {
        setErrors(prev => ({ ...prev, audienceData: "" }));
      }
    }
  };

  // Handle file upload
  const handleFileUpload = (e) => {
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
         setSelectedFile(file);
        setFileName(file.name);
        setFormData({
          ...formData,
          attachments: file // Store File object
        });
        if (errors.attachments) {
          setErrors(prev => ({ ...prev, attachments: "" }));
        }
      }
    } catch (error) {
      console.error('Error handling file upload:', error);
      showNotification('error', 'Upload Error', 'An error occurred while processing the file');
      if (e.target) {
        e.target.value = '';
      }
    }
  };

  // Batch search and selection
  const handleBatchSearch = (term) => {
    setBatchSearchTerm(term);
  };

  const handleBatchSelect = (batch) => {
    const isSelected = selectedBatches.find(b => b._id === batch._id);
    let newBatches;
    if (isSelected) {
      newBatches = selectedBatches.filter(b => b._id !== batch._id);
    } else {
      newBatches = [...selectedBatches, batch];
    }
    setSelectedBatches(newBatches);
    if (errors.audienceData && newBatches.length > 0) {
      setErrors(prev => ({ ...prev, audienceData: "" }));
    }
  };

  const handleClearAllBatches = () => {
    setSelectedBatches([]);
  };

  // Intern search and selection
  const handleInternSearch = (term) => {
    setInternSearchTerm(term);
  };

  const handleInternSelect = (intern) => {
    const isSelected = selectedInterns.find(i => i._id === intern._id);
    let newInterns;
    if (isSelected) {
      newInterns = selectedInterns.filter(i => i._id !== intern._id);
    } else {
      newInterns = [...selectedInterns, intern];
    }
    setSelectedInterns(newInterns);
    if (errors.audienceData && newInterns.length > 0) {
      setErrors(prev => ({ ...prev, audienceData: "" }));
    }
  };

  const handleClearAllInterns = () => {
    setSelectedInterns([]);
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

  // Course search and selection
  const handleCourseSearch = (term) => {
    setCourseSearchTerm(term);
  };

  const handleCourseSelect = (course) => {
    const isSelected = selectedCourses.find(c => c._id === course._id);
    let newCourses;
    if (isSelected) {
      newCourses = selectedCourses.filter(c => c._id !== course._id);
    } else {
      newCourses = [...selectedCourses, course];
    }
    setSelectedCourses(newCourses);
    if (errors.audienceData && newCourses.length > 0) {
      setErrors(prev => ({ ...prev, audienceData: "" }));
    }
  };

  const handleClearAllCourses = () => {
    setSelectedCourses([]);
  };

  // Category search and selection
  const handleCategorySearch = (term) => {
    setCategorySearchTerm(term);
  };

  const handleCategorySelect = (category) => {
    const isSelected = selectedCategories.find(c => c._id === category._id);
    let newCategories;
    if (isSelected) {
      newCategories = selectedCategories.filter(c => c._id !== category._id);
    } else {
      newCategories = [...selectedCategories, category];
    }
    setSelectedCategories(newCategories);
    if (errors.audienceData && newCategories.length > 0) {
      setErrors(prev => ({ ...prev, audienceData: "" }));
    }
  };

  const handleClearAllCategories = () => {
    setSelectedCategories([]);
  };

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.courseName?.toLowerCase().includes(courseSearchTerm.toLowerCase()) ||
      course.description?.toLowerCase().includes(courseSearchTerm.toLowerCase());

    const matchesBranch = selectedBranches.length > 0 && selectedBranches.some(b => {
      const branchId = course.branch?._id || course.branch;
      if (!branchId) return true;
      return b._id === branchId;
    });

    return matchesSearch && matchesBranch;
  });

  const filteredCategories = categories.filter(category => {
    const matchesSearch = category.categoryName?.toLowerCase().includes(categorySearchTerm.toLowerCase());

    const matchesBranch = selectedBranches.length > 0 && selectedBranches.some(b => {
      const catBranches = category.branch || [];
      if (catBranches.length === 0) return true;
      return catBranches.some(cb => {
        const cbId = cb?._id || cb;
        return b._id === cbId;
      });
    });

    return matchesSearch && matchesBranch;
  });

  // Form submission
  const validateForm = () => {
    const newErrors = {};

    if (!formData.title || !formData.title.trim()) {
      newErrors.title = "Title is required";
    }

    if (!formData.mentor) {
      newErrors.mentor = "Mentor is required";
    }

    if (!formData.attachments) {
      newErrors.attachments = "Attachment file is required";
    }

    if (selectedBranches.length === 0) {
      newErrors.branch = "At least one branch must be selected";
    }

    if (!formData.audience) {
      newErrors.audienceData = "Audience is required";
    } else {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (!validateForm()) {
      showNotification('error', 'Validation Error', 'Please fill all required fields correctly.');
      setLoading(false);
      return;
    }

    try {
      // Build FormData for file uploads
      const payload = new FormData();

      // Add text fields
      if (formData.title) payload.append('title', formData.title.trim());
      if (formData.mentor) payload.append('mentor', formData.mentor);
      if (formData.audience) payload.append('audience', formData.audience);
      payload.append('allowDownload', formData.allowDownload);

      // Handle attachments file upload
      if (formData?.attachments instanceof File) {
        // New file selected - append the file
        console.log('Uploading new attachment:', formData.attachments.name, formData.attachments.type);
        payload.append('attachments', formData.attachments);
      } else if (formData?.attachments && typeof formData.attachments === 'string' && formData.attachments.trim() !== '') {
        // Existing URL - pass it as a field to preserve it
        payload.append('attachments', formData.attachments);
      }

      // Add branches
      selectedBranches.forEach(br => payload.append('branch', br._id));

      // Add audience-specific arrays
      if (formData.audience === 'By batches' && selectedBatches.length > 0) {
        selectedBatches.forEach(batch => payload.append('batches', batch._id));
      }
      if (formData.audience === 'By Category' && selectedCategories.length > 0) {
        selectedCategories.forEach(category => payload.append('categories', category._id));
      }
      if (formData.audience === 'By Courses' && selectedCourses.length > 0) {
        selectedCourses.forEach(course => payload.append('courses', course._id));
      }
      if (formData.audience === 'Individual interns' && selectedInterns.length > 0) {
        selectedInterns.forEach(intern => payload.append('individualInterns', intern._id));
      }

      if (editingMaterial) {
        await adminService.putMaterialsData(editingMaterial._id, payload);
        showNotification('success', 'Success', 'Material updated successfully!');
      } else {
        await adminService.postMaterialsData(payload);
        showNotification('success', 'Success', 'Material created successfully!');
      }

      // Reset form
      resetForm();
      await loadMaterials(pagination.currentPage, searchTerm, filters.audience, filters.mentor, filters.branch);
      setActiveTab('materialList');
    } catch (error) {
      showNotification('error', 'Error', error?.response?.data?.message || 'Failed to save material');
    } finally {
      setLoading(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setErrors({});
    setFormData({
      title: '',
      mentor: '',
      attachments: null,
      audience: '',
      allowDownload: true,
    });
    setSelectedBatches([]);
    setSelectedInterns([]);
    setSelectedCourses([]);
    setSelectedCategories([]);
    setCourseSearchTerm('');
    setCategorySearchTerm('');
    setSelectedBranches([]);
    setIsBranchDropdownOpen(false);
    setSelectedFile(null);
    setFileName('');
    setEditingMaterial(null);
    lastInternBranchIdsRef.current = null;
  };

  const handleTabChange = (tabName) => {
    setErrors({});
    if (tabName === 'materialList') {
      resetForm();
      setActiveTab('materialList');
    } else {
      setActiveTab(tabName);
    }
  };

  // Handle data population when editing material and data becomes available
  useEffect(() => {
    if (editingMaterial) {
      if (editingMaterial.audience === "By batches" && editingMaterial.batches && editingMaterial.batches.length > 0 && batches.length > 0) {
        const selectedBatchObjects = editingMaterial.batches.map(batch => {
          const batchId = typeof batch === 'object' ? batch._id : batch;
          return batches.find(b => b._id === batchId) || (typeof batch === 'object' ? batch : null);
        }).filter(Boolean);
        if (selectedBatchObjects.length > 0) {
          setSelectedBatches(prev => (areItemListsEqual(prev, selectedBatchObjects) ? prev : selectedBatchObjects));
        }
      }

      if (editingMaterial.audience === "By Category" && editingMaterial.categories && editingMaterial.categories.length > 0 && categories.length > 0) {
        const selectedCategoryObjects = editingMaterial.categories.map(cat => {
          const catId = typeof cat === 'object' ? cat._id : cat;
          return categories.find(c => c._id === catId) || (typeof cat === 'object' ? cat : null);
        }).filter(Boolean);
        if (selectedCategoryObjects.length > 0) {
          setSelectedCategories(prev => (areItemListsEqual(prev, selectedCategoryObjects) ? prev : selectedCategoryObjects));
        }
      }

      if (editingMaterial.audience === "By Courses" && editingMaterial.courses && editingMaterial.courses.length > 0 && courses.length > 0) {
        const selectedCourseObjects = editingMaterial.courses.map(course => {
          const courseId = typeof course === 'object' ? course._id : course;
          return courses.find(c => c._id === courseId) || (typeof course === 'object' ? course : null);
        }).filter(Boolean);
        if (selectedCourseObjects.length > 0) {
          setSelectedCourses(prev => (areItemListsEqual(prev, selectedCourseObjects) ? prev : selectedCourseObjects));
        }
      }

      if ((editingMaterial.audience === "Individual interns" || editingMaterial.audience === "All interns") && (editingMaterial.individualInterns || editingMaterial.interns) && interns.length > 0) {
        const sourceInterns = editingMaterial.individualInterns || editingMaterial.interns || [];
        const selectedInternObjects = sourceInterns.map(intern => {
          const internId = typeof intern === 'object' ? intern._id : intern;
          return interns.find(i => i._id === internId) || (typeof intern === 'object' ? intern : null);
        }).filter(Boolean);
        if (selectedInternObjects.length > 0) {
          setSelectedInterns(prev => (areItemListsEqual(prev, selectedInternObjects) ? prev : selectedInternObjects));
        }
      }

      if (editingMaterial.branch && editingMaterial.branch.length > 0 && branches.length > 0) {
        const selectedBranchObjects = editingMaterial.branch.map(br => {
          const branchId = typeof br === 'object' ? br._id : br;
          return branches.find(b => b._id === branchId) || (typeof br === 'object' ? br : null);
        }).filter(Boolean);
        if (selectedBranchObjects.length > 0) {
          setSelectedBranches(prev => (areItemListsEqual(prev, selectedBranchObjects) ? prev : selectedBranchObjects));
        }
      }
    }
  }, [editingMaterial, batches, interns, branches, courses, categories]);

  const handleView = (material) => {
    setViewingMaterial(material);
    setShowViewModal(true);
  };

  // Edit material
  const handleEdit = (material) => {
    setErrors({});
    setEditingMaterial(material);
    setFormData({
      title: material.title || '',
      mentor: material.mentor?._id || material.mentor || '',
      attachments: material.attachments || null, // Store as URL string or null
      audience: material.audience || '',
      allowDownload: material.allowDownload !== undefined ? material.allowDownload : true,
    });

    // Set file name for display if attachment exists
    if (material.attachments) {
      // Extract filename from URL or use the URL itself
      const fileName = material.attachments.includes('/')
        ? material.attachments.split('/').pop()
        : material.attachments;
      setFileName(fileName);
    } else {
      setFileName('');
    }

    // Resolve branch objects directly without intermediate empty array
    let selectedBranchObjects = [];
    if (material.branch && material.branch.length > 0) {
      selectedBranchObjects = material.branch.map(br => {
        const branchId = typeof br === 'object' ? br._id : br;
        return branches.find(b => b._id === branchId) || (typeof br === 'object' ? br : null);
      }).filter(Boolean);
    }
    setSelectedBranches(selectedBranchObjects);

    // Keep track of branch ids for interns
    if (selectedBranchObjects.length > 0) {
      lastInternBranchIdsRef.current = selectedBranchObjects.map(b => b._id).sort().join(',');
    }

    // Resolve audience-specific selections
    if (material.audience === 'By batches' && material.batches?.length > 0) {
      const selectedBatchObjects = material.batches.map(batch => {
        const batchId = typeof batch === 'object' ? batch._id : batch;
        return batches.find(b => b._id === batchId) || (typeof batch === 'object' ? batch : null);
      }).filter(Boolean);
      setSelectedBatches(selectedBatchObjects.length > 0 ? selectedBatchObjects : material.batches);
    } else {
      setSelectedBatches(material.batches || []);
    }

    const sourceInterns = material.individualInterns || material.interns || [];
    if ((material.audience === 'Individual interns' || material.audience === 'All interns') && sourceInterns.length > 0) {
      const selectedInternObjects = sourceInterns.map(intern => {
        const internId = typeof intern === 'object' ? intern._id : intern;
        return interns.find(i => i._id === internId) || (typeof intern === 'object' ? intern : null);
      }).filter(Boolean);
      setSelectedInterns(selectedInternObjects.length > 0 ? selectedInternObjects : sourceInterns);
    } else {
      setSelectedInterns(sourceInterns);
    }

    if (material.audience === 'By Courses' && material.courses?.length > 0) {
      const selectedCourseObjects = material.courses.map(course => {
        const courseId = typeof course === 'object' ? course._id : course;
        return courses.find(c => c._id === courseId) || (typeof course === 'object' ? course : null);
      }).filter(Boolean);
      setSelectedCourses(selectedCourseObjects.length > 0 ? selectedCourseObjects : material.courses);
    } else {
      setSelectedCourses(material.courses || []);
    }

    if (material.audience === 'By Category' && material.categories?.length > 0) {
      const selectedCategoryObjects = material.categories.map(cat => {
        const catId = typeof cat === 'object' ? cat._id : cat;
        return categories.find(c => c._id === catId) || (typeof cat === 'object' ? cat : null);
      }).filter(Boolean);
      setSelectedCategories(selectedCategoryObjects.length > 0 ? selectedCategoryObjects : material.categories);
    } else {
      setSelectedCategories(material.categories || []);
    }

    if (material.audience === 'By Category' && categories.length === 0) {
      loadCategories();
    }
    if (material.audience === 'By Courses' && courses.length === 0) {
      loadCourses();
    }
    if (material.audience === 'By batches' && batches.length === 0) {
      loadBatches();
    }

    setActiveTab('new-material');
  };

  // Delete material
  const handleDelete = (material) => {
    setDeletingMaterial(material);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deletingMaterial) return;

    try {
      await adminService.deleteMaterialsData(deletingMaterial._id);
      await loadMaterials(pagination.currentPage, searchTerm, filters.audience, filters.mentor, filters.branch);
      showNotification('success', 'Success', 'Material deleted successfully!');
      setShowDeleteModal(false);
      setDeletingMaterial(null);
    } catch (error) {
      showNotification('error', 'Error', error?.response?.data?.message || 'Failed to delete material');
    }
  };

  const cancelDelete = () => {
    setShowDeleteModal(false);
    setDeletingMaterial(null);
  };

  // Handle attachment download
  const handleDownloadAttachment = async (material) => {
    try {
      if (!material.attachments) {
        showNotification('error', 'Download Error', 'No attachment available for this material.');
        return;
      }

      // Use backend proxy endpoint to download the file with authentication
      const materialId = material._id;

      // Fetch file as blob using AdminService method (ensures proper authentication)
      const response = await adminService.downloadMaterialAttachment(materialId);

      // Extract filename from response headers or use material title
      const contentDisposition = response.headers['content-disposition'];
      let filename = 'attachment';

      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?(.+)"?/i);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      } else {
        // Fallback: use material title
        const urlParts = material.attachments.split('/');
        const urlFilename = urlParts[urlParts.length - 1] || '';
        const fileExtension = urlFilename.includes('.')
          ? urlFilename.substring(urlFilename.lastIndexOf('.'))
          : '';
        filename = `${material.title.replace(/[^a-z0-9]/gi, '_')}${fileExtension}`;
      }

      // Create blob URL and trigger download
      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();

      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

    } catch (error) {
      console.error('Error downloading attachment:', error);
      showNotification('error', 'Download Error', error?.response?.data?.message || 'Failed to download attachment. Please try again.');
    }
  };

  // Handle attachment view
  const handleViewAttachment = async (material) => {
    try {
      if (!material.attachments) {
        showNotification('error', 'View Error', 'No attachment available for this material.');
        return;
      }

      setLoading(true);
      // Fetch file as blob using AdminService method (ensures proper authentication and avoids direct Cloudinary navigation)
      const response = await adminService.downloadMaterialAttachment(material._id);

      const blob = new Blob([response.data], {
        type: response.headers['content-type'] || 'application/pdf'
      });

      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      setLoading(false);

    } catch (error) {
      setLoading(false);
      console.error('Error viewing attachment:', error);
      showNotification('error', 'View Error', 'Failed to open attachment. Please try again.');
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

  const ViewMaterialModal = () => {
    if (!showViewModal || !viewingMaterial) return null;

    const material = viewingMaterial;

    // Check attachment type (image or pdf)
    const isImage = material.attachments && (
      material.attachments.match(/\.(jpeg|jpg|gif|png|webp)/i) ||
      material.attachments.includes('image/upload')
    );
    const isPdf = material.attachments && (
      material.attachments.match(/\.pdf/i) ||
      material.attachments.includes('raw/upload')
    );

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="p-4 sm:p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50">
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-gray-900 truncate max-w-[400px]">
                {material.title}
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Created on {new Date(material.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
            <button
              onClick={() => {
                setShowViewModal(false);
                setViewingMaterial(null);
              }}
              className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto no-scrollbar space-y-6 flex-1 text-sm text-gray-600">
            {/* Mentor Info */}
            <div className="flex items-center space-x-3 bg-blue-50 p-4 rounded-xl border border-blue-100">
              <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                {material.mentor?.fullName?.charAt(0).toUpperCase() || 'M'}
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">{material.mentor?.fullName || 'N/A'}</h4>
                <p className="text-xs text-gray-500">Assigned Mentor • {material.mentor?.email || 'N/A'}</p>
              </div>
            </div>

            {/* Branches Info */}
            {material.branch && material.branch.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-bold text-gray-800 text-xs uppercase tracking-wider">Branches ({material.branch.length})</h4>
                <div className="flex flex-wrap gap-2">
                  {material.branch.map((branch, index) => (
                    <span key={index} className="px-3 py-1 bg-orange-50 text-orange-700 text-xs font-medium rounded-lg border border-orange-100">
                      {branch.branchName}
                    </span>
                  ))}
                </div>
              </div>
            )}
             {/* Audience Info */}
            <div className="space-y-2">
              <h4 className="font-bold text-gray-800 text-xs uppercase tracking-wider">Audience Type</h4>
              <div className="flex items-center">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${material.audience === 'All interns' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                    material.audience === 'By batches' ? 'bg-purple-100 text-purple-800 border border-purple-200' :
                    material.audience === 'By Category' ? 'bg-orange-100 text-orange-800 border border-orange-200' :
                    material.audience === 'By Courses' ? 'bg-pink-100 text-pink-800 border border-pink-200' :
                        'bg-green-100 text-green-800 border border-green-200'
                  }`}>
                  {material.audience}
                </span>
              </div>
            </div>

            {/* Assigned Scope Details */}
            {material.audience === 'By batches' && material.batches?.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-bold text-gray-800 text-xs uppercase tracking-wider">Assigned Batches ({material.batches.length})</h4>
                <div className="flex flex-wrap gap-2">
                  {material.batches.map((batch, index) => (
                    <span key={index} className="px-3 py-1 bg-purple-50 text-purple-700 text-xs font-medium rounded-lg border border-purple-100">
                      {batch.batchName}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {material.audience === 'By Category' && material.categories?.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-bold text-gray-800 text-xs uppercase tracking-wider">Assigned Categories ({material.categories.length})</h4>
                <div className="flex flex-wrap gap-2">
                  {material.categories.map((cat, index) => (
                    <span key={index} className="px-3 py-1 bg-orange-50 text-orange-700 text-xs font-medium rounded-lg border border-orange-100">
                      {cat.categoryName}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {material.audience === 'By Courses' && material.courses?.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-bold text-gray-800 text-xs uppercase tracking-wider">Assigned Courses ({material.courses.length})</h4>
                <div className="flex flex-wrap gap-2">
                  {material.courses.map((course, index) => (
                    <span key={index} className="px-3 py-1 bg-pink-50 text-pink-700 text-xs font-medium rounded-lg border border-pink-100">
                      {course.courseName}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(material.audience === 'Individual interns' || material.audience === 'Individual Interns') && material.individualInterns?.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-bold text-gray-800 text-xs uppercase tracking-wider">Assigned Interns ({material.individualInterns.length})</h4>
                <div className="max-h-40 overflow-y-auto border border-gray-100 rounded-xl divide-y divide-gray-50">
                  {material.individualInterns.map((intern, index) => (
                    <div key={index} className="p-2.5 flex items-center justify-between hover:bg-gray-50 animate-fade-in">
                      <div className="font-medium text-gray-900">{intern.fullName}</div>
                      <div className="text-xs text-gray-500">{intern.email}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Attachments & Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-gray-800 text-xs uppercase tracking-wider">Attachment</h4>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${material.allowDownload !== false ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  {material.allowDownload !== false ? 'Intern Download Allowed' : 'Intern Download Disabled'}
                </span>
              </div>
              {material.attachments ? (
                <div className="border border-gray-200 rounded-xl overflow-hidden bg-gray-50 shadow-inner">
                  {/* File preview */}
                  <div className="p-4 flex items-center justify-between border-b border-gray-200 bg-white">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
                        {isPdf ? (
                          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                          </svg>
                        ) : (
                          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                          </svg>
                        )}
                      </div>
                      <div>
                        <span className="font-medium text-gray-900 truncate max-w-[250px] block">
                          {material.attachments.split('/').pop() || 'Attachment File'}
                        </span>
                        <span className="text-xs text-gray-500">
                          {isPdf ? 'PDF Document' : isImage ? 'Image File' : 'Attachment Resource'}
                        </span>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={() => handleViewAttachment(material)}
                        className="px-3 py-1.5 text-xs font-semibold text-green-700 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 transition-colors shadow-sm"
                      >
                        View Full
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadAttachment(material)}
                        className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors shadow-sm"
                      >
                        Download
                      </button>
                    </div>
                  </div>

                  {/* Live preview display */}
                  {isImage && (
                    <div className="p-4 flex justify-center bg-gray-100/50">
                      <img
                        src={material.attachments}
                        alt="Preview"
                        className="max-h-60 rounded-lg object-contain shadow-md border border-gray-200 hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  )}

                  {isPdf && (
                    <div className="p-4 flex flex-col items-center justify-center bg-gray-100/30 text-gray-500 py-6">
                      <svg className="w-12 h-12 text-red-400 mb-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                      </svg>
                      <span className="text-xs font-medium text-gray-700">PDF Preview Not Rendered Directly</span>
                      <span className="text-[10px] text-gray-400 mt-1">Click 'View Full' above to read this PDF in a new tab</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 text-center bg-gray-50 rounded-xl border border-dashed border-gray-300 text-gray-400">
                  No attachment uploaded for this material
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 sm:p-6 border-t border-gray-100 flex justify-end bg-gray-50">
            <button
              onClick={() => {
                setShowViewModal(false);
                setViewingMaterial(null);
              }}
              className="px-6 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-800 text-sm font-semibold rounded-lg transition-colors shadow-sm"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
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
                <h3 className="text-lg font-medium text-gray-900">Delete Material</h3>
              </div>
            </div>
            <div className="mb-4">
              <p className="text-sm text-gray-500">
                Are you sure you want to delete the material <strong>"{deletingMaterial?.title}"</strong>?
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
                onClick={confirmDelete}
                className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Material Details View Modal */}
      {showViewModal && <ViewMaterialModal />}

      <Navbar headData="Material" activeTab={activeTab}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="w-full sm:w-auto">
            <Tabs tabs={tabOptions} activeTab={activeTab} setActiveTab={handleTabChange} />
          </div>
          <div className="flex justify-end w-full sm:w-auto">
            <button className="flex items-center px-4 py-2 bg-white text-gray-600 rounded-md font-medium border border-gray-300 hover:bg-gray-50 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 text-sm sm:text-base">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
              Export
            </button>
          </div>
        </div>
      </Navbar>

      <div className="w-full bg-white rounded-xl shadow-2xl p-4 sm:p-6 lg:p-8">

        {/* Content Area - Materials List */}
        {activeTab === 'materialList' && (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              {/* <h3 className="text-lg sm:text-xl font-bold text-gray-800">Materials List</h3>
              <button
                onClick={() => {
                  resetForm();
                  setActiveTab('new-material');
                }}
                className="w-full sm:w-auto px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors text-sm sm:text-base"
              >
                Add New Material
              </button> */}
            </div>

            {/* Search and Filter Controls */}
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 mb-6">
              <div className="flex-1 sm:mr-4">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search Materials"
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
                  value={filters.mentor}
                  onChange={(e) => handleFilterChange('mentor', e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                >
                  <option value="">All Mentors</option>
                  {mentors.map(mentor => (
                    <option key={mentor._id} value={mentor._id}>
                      {mentor.fullName}
                    </option>
                  ))}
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

            {loading ? (
              <div className="flex justify-center items-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div>
                <span className="ml-2 text-gray-600">Loading materials...</span>
              </div>
            ) : materials.length === 0 ? (
              <div className="text-center py-8">
                <svg className="w-16 h-16 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {searchTerm || filters.audience || filters.mentor ? 'No materials found matching your search.' : 'No materials found'}
                </h3>
                <p className="text-gray-500 mb-4">
                  {searchTerm || filters.audience || filters.mentor ? 'Try adjusting your search or filter criteria.' : 'Get started by creating your first material.'}
                </p>
                {!searchTerm && !filters.audience && !filters.mentor && (
                  <button
                    onClick={() => {
                      resetForm();
                      setActiveTab('new-material');
                    }}
                    className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                  >
                    Create Material
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Desktop Table View */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="min-w-full bg-white border border-gray-200 rounded-lg shadow-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Title
                        </th>
                        <th className="px-4 lg:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Mentor
                        </th>
                        <th className="px-4 lg:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Branch
                        </th>
                        <th className="px-4 lg:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Audience
                        </th>
                        <th className="px-4 lg:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Attachments
                        </th>
                        <th className="px-4 lg:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Created Date
                        </th>
                        <th className="px-4 lg:px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {materials.map((material) => (
                        <tr key={material._id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900 flex items-center gap-2">
                              {material.title}
                              {material.allowDownload === false && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-800" title="Intern downloads disabled">
                                  No DL
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-center">
                            <div className="text-sm text-gray-900">
                              {material.mentor?.fullName || 'N/A'}
                            </div>
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-center">
                            <div className="flex flex-wrap justify-center gap-1 max-w-[150px] mx-auto">
                              {material.branch && material.branch.length > 0 ? (
                                material.branch.slice(0, 2).map((b, index) => (
                                  <span key={index} className="px-2 py-0.5 bg-orange-50 text-orange-700 text-xs rounded-full border border-orange-100">
                                    {b.branchName}
                                  </span>
                                ))
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                              {material.branch && material.branch.length > 2 && (
                                <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                                  +{material.branch.length - 2} more
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-center">
                            <div className="flex flex-col items-center justify-center space-y-1">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                {material.audience}
                              </span>

                              {/* Audience-specific details */}
                              {/* {material.audience === 'By batches' && material.batches?.length > 0 && (
                                <div className="flex flex-wrap justify-center gap-1">
                                  {material.batches.slice(0, 2).map((batch, index) => (
                                    <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                                      {batch.batchName}
                                    </span>
                                  ))}
                                  {material.batches.length > 2 && (
                                    <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                                      +{material.batches.length - 2} more
                                    </span>
                                  )}
                                </div>
                              )}

                              {material.audience === 'Individual interns' && material.individualInterns?.length > 0 && (
                                <div className="flex flex-wrap justify-center gap-1">
                                  {material.individualInterns.slice(0, 2).map((intern, index) => (
                                    <span key={index} className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                                      {intern.fullName}
                                    </span>
                                  ))}
                                  {material.individualInterns.length > 2 && (
                                    <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                                      +{material.individualInterns.length - 2} more
                                    </span>
                                  )}
                                </div>
                              )} */}
                            </div>
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-center">
                            <div className="flex items-center justify-center">
                              {material.attachments ? (
                                <>
                                  <button
                                    onClick={() => handleViewAttachment(material)}
                                    className="text-green-600 hover:text-green-800 transition-colors cursor-pointer p-1 rounded hover:bg-green-50 mr-2"
                                    title="View attachment"
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                                    </svg>
                                  </button>
                                  <button
                                    onClick={() => handleDownloadAttachment(material)}
                                    className="text-blue-600 hover:text-blue-800 transition-colors cursor-pointer p-1 rounded hover:bg-blue-50"
                                    title="Download attachment"
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                                    </svg>
                                  </button>
                                </>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-center">
                            <div className="text-sm text-gray-900">
                              {new Date(material.createdAt).toLocaleDateString()}
                            </div>
                          </td>
                          <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                            <div className="flex justify-center space-x-2">
                              <button
                                onClick={() => handleView(material)}
                                className="text-green-600 hover:text-green-900 p-1 rounded hover:bg-green-100 transition-colors"
                                title="View details"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                                </svg>
                              </button>
                              <button
                                onClick={() => handleEdit(material)}
                                className="text-blue-600 hover:text-blue-900 p-1 rounded hover:bg-blue-100 transition-colors"
                                title="Edit material"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                                </svg>
                              </button>
                              <button
                                onClick={() => handleDelete(material)}
                                className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-100 transition-colors"
                                title="Delete material"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                                </svg>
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
                  {materials.map((material) => (
                    <div key={material._id} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1 min-w-0">
                          <h3 className="text-base font-semibold text-gray-900 truncate">{material.title}</h3>
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(material.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex space-x-2 ml-2">
                          <button
                            onClick={() => handleView(material)}
                            className="text-green-600 hover:text-green-900 p-1 rounded hover:bg-green-100 transition-colors"
                            title="View details"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                            </svg>
                          </button>
                          <button
                            onClick={() => handleEdit(material)}
                            className="text-blue-600 hover:text-blue-900 p-1 rounded hover:bg-blue-100 transition-colors"
                            title="Edit material"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDelete(material)}
                            className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-100 transition-colors"
                            title="Delete material"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                            </svg>
                          </button>
                        </div>
                      </div>
                      <div className="space-y-2 text-sm text-gray-600">
                        <div><span className="font-medium">Mentor:</span> {material.mentor?.fullName || 'N/A'}</div>
                        {material.branch && material.branch.length > 0 && (
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium">Branches:</span>
                            <div className="flex flex-wrap gap-1">
                              {material.branch.map((b, index) => (
                                <span key={index} className="px-2 py-0.5 bg-orange-50 text-orange-700 text-xs rounded-full border border-orange-100">
                                  {b.branchName}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">Audience:</span>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {material.audience}
                          </span>
                        </div>
                        {/* Audience-specific details */}
                        {material.audience === 'By batches' && material.batches?.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {material.batches.slice(0, 3).map((batch, index) => (
                              <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                                {batch.batchName}
                              </span>
                            ))}
                            {material.batches.length > 3 && (
                              <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                                +{material.batches.length - 3} more
                              </span>
                            )}
                          </div>
                        )}
                        {material.audience === 'Individual interns' && material.individualInterns?.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {material.individualInterns.slice(0, 3).map((intern, index) => (
                              <span key={index} className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                                {intern.fullName}
                              </span>
                            ))}
                            {material.individualInterns.length > 3 && (
                              <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                                +{material.individualInterns.length - 3} more
                              </span>
                            )}
                          </div>
                        )}
                        <div className="flex items-center gap-2 pt-2 border-t border-gray-200">
                          <span className="font-medium">Attachments:</span>
                          {material.attachments ? (
                            <>
                              <button
                                onClick={() => handleViewAttachment(material)}
                                className="text-green-600 hover:text-green-800 transition-colors cursor-pointer p-1 rounded hover:bg-green-50 mr-1"
                                title="View attachment"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                                </svg>
                              </button>
                              <button
                                onClick={() => handleDownloadAttachment(material)}
                                className="text-blue-600 hover:text-blue-800 transition-colors cursor-pointer p-1 rounded hover:bg-blue-50"
                                title="Download attachment"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                                </svg>
                              </button>
                            </>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </div>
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
        )}

        {/* Content Area - New Material Form */}
        {activeTab === 'new-material' && (
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6 lg:space-y-8 mt-4 sm:mt-6">

            {/* 1. Material Details Section */}
            <div className="space-y-4">
              <h3 className="text-base sm:text-lg lg:text-xl font-bold text-gray-800 border-b pb-2">
                {editingMaterial ? 'Edit Material' : 'Material Details'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
 
                 {/* Title Input */}
                 <div>
                   <label className="block text-sm font-medium text-gray-700">Title <span className="text-red-500">*</span></label>
                   <input
                     name="title"
                     type="text"
                     placeholder="Enter Material Title"
                     value={formData.title}
                     onChange={handleInputChange}
                     className={`mt-1 block w-full p-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-colors text-sm h-[38px] ${errors.title ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
                   />
                   {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title}</p>}
                 </div>
 
                 {/* Assigned Mentor Dropdown */}
                 <div>
                   <label className="block text-sm font-medium text-gray-700">Assigned Mentor <span className="text-red-500">*</span></label>
                   <select
                     name="mentor"
                     value={formData.mentor}
                     onChange={handleInputChange}
                     className={`mt-1 block w-full p-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-colors bg-white text-sm h-[38px] ${errors.mentor ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
                   >
                     <option value="">Choose Mentor</option>
                     {mentors.map(mentor => (
                       <option key={mentor._id} value={mentor._id}>
                         {mentor.fullName}
                       </option>
                     ))}
                   </select>
                   {errors.mentor && <p className="text-red-500 text-xs mt-1">{errors.mentor}</p>}
                 </div>
 
                 {/* Attachments Upload */}
                 <div>
                   <label className="block text-sm font-medium text-gray-700">Attachments <span className="text-red-500">*</span> <span className="text-gray-400">(JPG/PNG/PDF only)</span></label>
                   <div className={`relative flex items-center w-full px-3 py-1.5 border rounded-md focus-within:ring-1 focus-within:ring-orange-500 bg-white mt-1 h-[38px] ${errors.attachments ? 'border-red-500 focus-within:ring-red-500' : 'border-gray-300'}`}>
                     <span className="text-gray-500 flex-1 truncate pr-2 text-sm">
                       {formData?.attachments instanceof File
                         ? formData.attachments.name
                         : formData?.attachments && typeof formData.attachments === 'string'
                           ? 'Existing file (click to change)'
                           : 'Upload Attachment (Image/PDF)'}
                     </span>
                     <input
                       key={editingMaterial ? editingMaterial._id : 'new-material'}
                       onChange={handleFileUpload}
                       type="file"
                       accept="image/jpeg,image/jpg,image/png,application/pdf,.pdf"
                       className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                       id="file-upload"
                       name="attachments"
                     />
                     <div className="pointer-events-none flex-shrink-0">
                       <svg className="w-5 h-5 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                         <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1v-2zm3-4a1 1 0 011-1h6a1 1 0 011 1v2a1 1 0 01-1 1H7a1 1 0 01-1-1v-2z" clipRule="evenodd"></path>
                       </svg>
                     </div>
                   </div>
                   {errors.attachments && <p className="text-red-500 text-xs mt-1">{errors.attachments}</p>}
                 </div>
               </div>

               {/* Allow Download Checkbox */}
               <div className="flex items-center pt-2">
                 <label className="flex items-center space-x-3 cursor-pointer select-none">
                   <input
                     type="checkbox"
                     name="allowDownload"
                     checked={formData.allowDownload}
                     onChange={(e) => setFormData({ ...formData, allowDownload: e.target.checked })}
                     className="h-5 w-5 text-orange-600 border-gray-300 rounded focus:ring-orange-500 cursor-pointer"
                   />
                   <span className="text-sm font-medium text-gray-700">Allow Interns to Download</span>
                 </label>
               </div>
            </div>

            {/* 2. Audience Selection Section */}
            <div className="space-y-4">
              <h3 className="text-base sm:text-lg lg:text-xl font-bold text-gray-800 border-b pb-2">Audience Selection</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">

                      {/* Branches Dropdown */}
                <div className="branch-dropdown-container relative">
                  <label className="block text-sm font-medium text-gray-700">Branches <span className="text-red-500">*</span></label>
                  <button
                    type="button"
                    onClick={() => setIsBranchDropdownOpen(!isBranchDropdownOpen)}
                    className={`w-full flex justify-between items-center p-2 border rounded-md shadow-sm bg-white focus:outline-none focus:ring-1 focus:ring-orange-500 text-left h-[38px] mt-1 ${errors.branch ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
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
                
                {/* Audience Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Audience Type {selectedBranches.length === 0 && <span className="text-xs text-red-500 font-normal ml-2">(Select branches first)</span>}
                  </label>
                  <select
                    name="audience"
                    value={formData.audience || ''}
                    onChange={handleInputChange}
                    className={`mt-1 block w-full p-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500 transition-colors bg-white text-sm h-[38px] disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed ${errors.audienceData ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}`}
                    disabled={selectedBranches.length === 0}
                  >
                    {selectedBranches.length === 0 ? (
                      <option value="">Choose branches first</option>
                    ) : (
                      <>
                        <option value="">Choose Audience</option>
                        {audiences.map(audience => (
                          <option key={audience} value={audience}>{audience}</option>
                        ))}
                      </>
                    )}
                  </select>
                  {errors.audienceData && <p className="text-red-500 text-xs mt-1">{errors.audienceData}</p>}
                </div>

          
              </div>
            </div>

            {/* 2. Material Details Section */}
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
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.433 9.496 5 8 5c-4 0-8 3-8 8s4 8 8 8c.94 0 1.841-.213 2.684-.606m3.56-5.894C15.687 7.159 15.589 8 15 8s-1.5-.5-1.5-.5V5a2 2 0 00-2-2h-2c-1.5 0-2 1-2 2v2.5M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.402 2.572-1.065z"></path>
                          </svg>
                          No courses selected
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {selectedCourses.map((course) => (
                            <div key={course._id} className="flex items-center justify-between p-2 bg-white border border-gray-200 rounded-lg hover:bg-orange-50 transition-colors">
                              <div className="flex items-center">
                                <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center mr-3">
                                  <span className="text-orange-600 font-medium text-sm">
                                    {course.courseName?.charAt(0)?.toUpperCase() || 'C'}
                                  </span>
                                </div>
                                <div>
                                  <div className="text-sm font-medium text-gray-900">{course.courseName}</div>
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
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
                          </svg>
                          No categories selected
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {selectedCategories.map((category) => (
                            <div key={category._id} className="flex items-center justify-between p-2 bg-white border border-gray-200 rounded-lg hover:bg-orange-50 transition-colors">
                              <div className="flex items-center">
                                <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center mr-3">
                                  <span className="text-orange-600 font-medium text-sm">
                                    {category.categoryName?.charAt(0)?.toUpperCase() || 'K'}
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

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row justify-end gap-3 sm:gap-4 pt-4 border-t border-gray-200">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setActiveTab('materialList');
                }}
                className="w-full sm:w-auto py-2 px-4 sm:px-6 rounded-lg bg-white border border-red-400 font-medium text-red-600 hover:bg-red-50 transition-colors shadow-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !formData.title.trim() || !formData.mentor}
                className="w-full sm:w-auto py-2 px-4 sm:px-6 rounded-lg bg-orange-500 text-white font-medium shadow-md hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (editingMaterial ? 'Updating...' : 'Adding...') : (editingMaterial ? 'Update Material' : 'Add Material')}
              </button>
            </div>
          </form>
        )}
      </div>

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

export default Material
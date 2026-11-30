import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Navbar } from '../../../components/admin/AdminNavBar';
import useAuth from '../../../hooks/useAuth';
import AdminService from '../../../services/admin-api-service/AdminService';

const MenorCard = () => {
    const { getInternByIdData, getMentorCardData, postMentorCardData, putMentorCardData, deleteMentorCardData } = AdminService();
    const { auth } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);
    const internId = queryParams.get('internId');

    const [internDetails, setInternDetails] = useState(null);
    const [mentorCards, setMentorCards] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCardId, setEditingCardId] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // Modern Feedback & Modal States
    const [formError, setFormError] = useState(null);
    const [toast, setToast] = useState({
        show: false,
        type: 'info',
        title: '',
        message: ''
    });
    const toastTimeoutRef = useRef(null);

    const [deleteModal, setDeleteModal] = useState({
        isOpen: false,
        cardId: null,
        isDeleting: false
    });

    const showToastNotification = (type, message, title = '') => {
        if (toastTimeoutRef.current) {
            clearTimeout(toastTimeoutRef.current);
        }
        setToast({
            show: true,
            type,
            title: title || (type === 'error' ? 'Error' : type === 'success' ? 'Success' : type === 'warning' ? 'Attention' : 'Notice'),
            message
        });
        toastTimeoutRef.current = setTimeout(() => {
            setToast(prev => ({ ...prev, show: false }));
        }, 4500);
    };

    const closeToast = () => {
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        setToast(prev => ({ ...prev, show: false }));
    };

    useEffect(() => {
        return () => {
            if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        };
    }, []);

    // Mode: 'single' (default) or 'multiple'
    const [entryMode, setEntryMode] = useState('single');

    // Stats
    const [stats, setStats] = useState({
        totalCards: 0,
        testsConducted: 0,
        avgTestScore: 0
    });

    // Single Day form data
    const [formData, setFormData] = useState({
        startDate: '',
        subject: '',
        topic: '',
        isTest: false,
        test_name: '',
        test_marks: '',
        test_total: '',
        note: ''
    });

    // Multiple Days state
    const [dateRange, setDateRange] = useState({
        startDate: '',
        endDate: '',
        skipSundays: false
    });
    const [multiEntries, setMultiEntries] = useState([]);

    const calculateStats = (cards) => {
        if (!cards || !cards.length) {
            setStats({
                totalCards: 0,
                testsConducted: 0,
                avgTestScore: 0
            });
            return;
        }

        const totalCards = cards.length;
        const testCards = cards.filter(c => c.isTest);
        const testsConducted = testCards.length;
        const avgTestScore = testCards.length
            ? Math.round(testCards.reduce((acc, c) => {
                const total = Number(c.test_total) > 0 ? Number(c.test_total) : 100;
                const marks = Number(c.test_marks) || 0;
                return acc + (marks / total) * 100;
            }, 0) / testCards.length)
            : 0;

        setStats({
            totalCards,
            testsConducted,
            avgTestScore
        });
    };

    const fetchInternAndCards = async () => {
        if (!internId) return;
        setLoading(true);
        try {
            const response = await getMentorCardData(internId);
            const cards = response?.data?.cards || [];
            const intern = response?.data?.intern;

            // Sort ascending by date (orderly by date: earliest date first)
            const sortedCards = [...cards].sort((a, b) => {
                const dateA = new Date(a.startDate || a.createdAt || 0).getTime();
                const dateB = new Date(b.startDate || b.createdAt || 0).getTime();
                if (dateA !== dateB) return dateA - dateB;
                return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
            });

            setMentorCards(sortedCards);
            calculateStats(sortedCards);

            if (intern) {
                setInternDetails(intern);
            } else {
                const fallbackIntern = await getInternByIdData(internId);
                setInternDetails(fallbackIntern?.data || fallbackIntern);
            }
        } catch (error) {
            console.error("Error fetching mentor card data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchInternAndCards();
    }, [internId]);

    // Single day input handler
    const handleInputChange = (e) => {
        if (formError) setFormError(null);
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    // Date range generator for multiple days
    const handleRangeChange = (field, value) => {
        if (formError) setFormError(null);
        const nextRange = { ...dateRange, [field]: value };
        setDateRange(nextRange);
        if (nextRange.startDate && nextRange.endDate) {
            generateMultiDays(nextRange.startDate, nextRange.endDate, nextRange.skipSundays);
        }
    };

    const generateMultiDays = (startStr, endStr, skipSundays) => {
        if (!startStr || !endStr) return;
        const start = new Date(startStr);
        const end = new Date(endStr);
        if (end < start) {
            setMultiEntries([]);
            return;
        }

        const dates = [];
        let curr = new Date(start);
        // Max 31 days safeguard
        while (curr <= end && dates.length < 31) {
            if (!skipSundays || curr.getDay() !== 0) {
                dates.push(curr.toISOString().split('T')[0]);
            }
            curr.setDate(curr.getDate() + 1);
        }

        setMultiEntries(prev => {
            const defaultSubject = prev[0]?.subject || formData.subject || '';
            return dates.map(d => {
                const existing = prev.find(p => p.startDate === d);
                return existing || {
                    startDate: d,
                    subject: defaultSubject,
                    topic: '',
                    isTest: false,
                    test_name: '',
                    test_marks: '',
                    test_total: '',
                    note: ''
                };
            });
        });
    };

    const handleMultiEntryChange = (index, field, value) => {
        if (formError) setFormError(null);
        setMultiEntries(prev => {
            const updated = [...prev];
            updated[index] = {
                ...updated[index],
                [field]: value
            };
            return updated;
        });
    };

    const applySubjectToAll = () => {
        const firstSubject = multiEntries[0]?.subject || '';
        if (!firstSubject.trim()) {
            setFormError("Please enter a subject on Day 1 first before applying to all.");
            showToastNotification('warning', "Please enter a subject on Day 1 first.", "Subject Required");
            return;
        }
        setFormError(null);
        setMultiEntries(prev => prev.map(entry => ({ ...entry, subject: firstSubject })));
        showToastNotification('info', `Applied "${firstSubject}" to all ${multiEntries.length} day(s).`, "Subject Applied");
    };

    const removeMultiEntry = (index) => {
        setMultiEntries(prev => prev.filter((_, i) => i !== index));
    };

    const handleEdit = (card) => {
        setEditingCardId(card._id);
        setEntryMode('single'); // Editing is always single entry
        setFormError(null);
        setFormData({
            startDate: card.startDate ? new Date(card.startDate).toISOString().split('T')[0] : '',
            subject: card.subject || '',
            topic: card.topic || '',
            isTest: card.isTest || false,
            test_name: card.test_name || '',
            test_marks: card.test_marks !== undefined && card.test_marks !== null ? card.test_marks : '',
            test_total: card.test_total !== undefined && card.test_total !== null ? card.test_total : '',
            note: card.note || ''
        });
        setIsModalOpen(true);
    };

    const handleAddNew = () => {
        setEditingCardId(null);
        setEntryMode('single'); // Defaults to single day initially
        setFormError(null);
        setFormData({
            startDate: new Date().toISOString().split('T')[0],
            subject: '',
            topic: '',
            isTest: false,
            test_name: '',
            test_marks: '',
            test_total: '',
            note: ''
        });
        setDateRange({
            startDate: '',
            endDate: '',
            skipSundays: false
        });
        setMultiEntries([]);
        setIsModalOpen(true);
    };

    const handleDelete = (cardId) => {
        setDeleteModal({
            isOpen: true,
            cardId,
            isDeleting: false
        });
    };

    const confirmDelete = async () => {
        if (!deleteModal.cardId) return;
        try {
            setDeleteModal(prev => ({ ...prev, isDeleting: true }));
            await deleteMentorCardData(deleteModal.cardId);
            setDeleteModal({ isOpen: false, cardId: null, isDeleting: false });
            showToastNotification('success', "Mentor card entry deleted successfully.", "Entry Deleted");
            fetchInternAndCards();
        } catch (error) {
            console.error("Error deleting mentor card:", error);
            const errMsg = error?.response?.data?.message || error?.message || "Error deleting entry";
            setDeleteModal({ isOpen: false, cardId: null, isDeleting: false });
            showToastNotification('error', errMsg, "Deletion Failed");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!internId) {
            showToastNotification('error', "Intern ID is missing. Please navigate to this page from the student list.", "Missing Intern ID");
            return;
        }

        try {
            setSubmitting(true);
            setFormError(null);

            if (editingCardId) {
                // Edit existing single card
                if (!formData.subject?.trim()) {
                    setFormError("Please enter a subject.");
                    showToastNotification('warning', "Please enter a subject before saving.", "Subject Required");
                    setSubmitting(false);
                    return;
                }

                const submissionData = {
                    internId: internId,
                    startDate: formData.startDate || undefined,
                    subject: formData.subject?.trim() || '',
                    topic: formData.topic?.trim() || '',
                    isTest: Boolean(formData.isTest),
                    test_name: formData.isTest ? formData.test_name?.trim() : '',
                    test_marks: formData.isTest ? (formData.test_marks !== '' && formData.test_marks !== undefined ? Number(formData.test_marks) : 0) : 0,
                    test_total: formData.isTest ? (formData.test_total !== '' && formData.test_total !== undefined ? Number(formData.test_total) : 100) : 100,
                    note: formData.note?.trim() || ''
                };
                await putMentorCardData(editingCardId, submissionData);
            } else if (entryMode === 'single') {
                // Single day submission
                if (!formData.subject?.trim()) {
                    setFormError("Please enter a subject.");
                    showToastNotification('warning', "Please enter a subject before saving.", "Subject Required");
                    setSubmitting(false);
                    return;
                }

                const submissionData = {
                    internId: internId,
                    startDate: formData.startDate || undefined,
                    subject: formData.subject?.trim() || '',
                    topic: formData.topic?.trim() || '',
                    isTest: Boolean(formData.isTest),
                    test_name: formData.isTest ? formData.test_name?.trim() : '',
                    test_marks: formData.isTest ? (formData.test_marks !== '' && formData.test_marks !== undefined ? Number(formData.test_marks) : 0) : 0,
                    test_total: formData.isTest ? (formData.test_total !== '' && formData.test_total !== undefined ? Number(formData.test_total) : 100) : 100,
                    note: formData.note?.trim() || ''
                };
                await postMentorCardData(submissionData);
            } else {
                // Multiple days submission
                if (!multiEntries || multiEntries.length === 0) {
                    setFormError("Please select start and end dates to generate days.");
                    showToastNotification('warning', "Please select start and end dates to generate days.", "Dates Required");
                    setSubmitting(false);
                    return;
                }

                const filledEntries = multiEntries.filter(m =>
                    (m.subject && m.subject.trim()) ||
                    (m.topic && m.topic.trim()) ||
                    m.isTest ||
                    (m.note && m.note.trim())
                );

                if (filledEntries.length === 0) {
                    setFormError("Please fill at least one day's subject or topic before submitting.");
                    showToastNotification('warning', "Please fill at least one day's subject or topic before submitting.", "Entries Empty");
                    setSubmitting(false);
                    return;
                }

                const processedEntries = filledEntries.map(entry => ({
                    ...entry,
                    test_marks: entry.isTest ? (entry.test_marks !== '' && entry.test_marks !== undefined ? Number(entry.test_marks) : 0) : 0,
                    test_total: entry.isTest ? (entry.test_total !== '' && entry.test_total !== undefined ? Number(entry.test_total) : 100) : 100,
                }));

                await postMentorCardData({
                    internId: internId,
                    entries: processedEntries
                });
            }

            setIsModalOpen(false);
            setEditingCardId(null);
            setFormError(null);
            showToastNotification('success', editingCardId ? "Mentor card updated successfully!" : "Mentor card saved successfully!", "Saved Successfully");
            fetchInternAndCards();
        } catch (error) {
            console.error("Error saving mentor card:", error);
            const errorMsg = error?.response?.data?.message || error?.message || "Error saving data";
            setFormError(errorMsg);
            showToastNotification('error', errorMsg, "Submission Failed");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <Navbar headData={internDetails?.fullName ? `${internDetails.fullName}'s Card` : "Menor Card"} activeTab="Menor Card" />

            <div className="min-h-screen bg-gray-50/50 text-gray-700 p-1 sm:p-6 font-sans rounded-2xl">
                {/* Header Section */}
                <div className="bg-white rounded-2xl p-4 sm:p-6 mb-6 border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 sm:gap-6 min-w-0">
                        <div className="w-14 h-14 sm:w-20 sm:h-20 shrink-0 aspect-square bg-orange-100 text-orange-500 rounded-2xl flex items-center justify-center text-xl sm:text-3xl font-bold shadow-sm">
                            {internDetails?.fullName
                                ? internDetails.fullName.split(' ').map(n => n[0]).join('').toUpperCase()
                                : '...'}
                        </div>
                        <div className="min-w-0 flex-1">
                            <h1 className="text-xl sm:text-3xl font-bold text-gray-900 mb-1.5 sm:mb-2 truncate">{internDetails?.fullName || 'Loading...'}</h1>
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 bg-orange-50 text-orange-600 text-[11px] sm:text-xs font-bold rounded-full border border-orange-100">FULL TIME</span>
                                <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 bg-orange-50 text-orange-600 text-[11px] sm:text-xs font-bold rounded-full border border-orange-100">{internDetails?.batch?.batchName || internDetails?.batch || 'BATCH'}</span>
                                <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 bg-gray-50 text-gray-600 text-[11px] sm:text-xs font-bold rounded-full border border-gray-150">{internDetails?.admissionNumber || 'STU-001'}</span>
                                {internDetails?.course?.courseName && (
                                    <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 bg-amber-50 text-amber-700 text-[11px] sm:text-xs font-bold rounded-full border border-amber-200">{internDetails.course.courseName}</span>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-gray-100">
                        <button
                            onClick={() => navigate(`/monthly-menor-card?internId=${internId}`)}
                            className="whitespace-nowrap flex-1 sm:flex-none justify-center bg-white hover:bg-orange-50 text-orange-600 border border-orange-200 font-bold py-2 sm:py-2.5 px-3 sm:px-4 rounded-lg flex items-center transition-all shadow-xs text-xs sm:text-sm"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 mr-1.5 sm:mr-2 shrink-0 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span>Monthly Card</span>
                        </button>
                        <button
                            onClick={handleAddNew}
                            className="whitespace-nowrap flex-1 sm:flex-none justify-center bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 sm:py-2.5 px-3 sm:px-4 rounded-lg flex items-center transition-colors shadow-xs text-xs sm:text-sm"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 mr-1.5 sm:mr-2 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                            </svg>
                            <span>Add Mentor Card</span>
                        </button>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-6">
                    <StatCard title="TOTAL CARDS" value={stats.totalCards} color="border-orange-500" />
                    <StatCard title="TESTS CONDUCTED" value={stats.testsConducted} color="border-amber-500" />
                    <StatCard title="AVG TEST SCORE" value={stats.avgTestScore} total="100" color="border-orange-500" />
                </div>

                {/* Desktop Table View (md and above) */}
                <div className="hidden md:block bg-white rounded-2xl border border-gray-150 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto w-full">
                        <table className="w-full text-left border-collapse min-w-max">
                            <thead>
                                <tr className="text-[10px] text-gray-400 uppercase tracking-widest border-b border-gray-150 bg-gray-50/50">
                                    <th className="p-4">#</th>
                                    <th className="p-4">Date</th>
                                    <th className="p-4">Subject</th>
                                    <th className="p-4">Topic</th>
                                    <th className="p-4">Test Score</th>
                                    <th className="p-4">Mentor Note</th>
                                    <th className="p-4">Mentor</th>
                                    <th className="p-4">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="text-sm">
                                {mentorCards.length > 0 ? (
                                    mentorCards.map((row, idx) => (
                                        <tr key={row._id || idx} className="border-b border-gray-150 hover:bg-gray-50/50 transition-colors group">
                                            <td className="p-4 font-bold text-orange-600 border-r border-gray-150">
                                                #{idx + 1}
                                            </td>
                                            <td className="p-4 text-xs text-gray-600 whitespace-nowrap font-medium">
                                                {row.startDate ? new Date(row.startDate).toLocaleDateString('en-GB') : '-'}
                                            </td>
                                            <td className="p-4 text-gray-800 font-semibold">{row.subject || '-'}</td>
                                            <td className="p-4 text-gray-700">{row.topic || '-'}</td>

                                            <td className="p-4">
                                                {row.isTest && row.test_name ? (
                                                    <div>
                                                        <div className="text-xs text-gray-600 font-medium mb-1">{row.test_name}</div>
                                                        <ScoreBadge score={`${row.test_marks} / ${row.test_total}`} color="bg-yellow-50 text-yellow-700 border border-yellow-200/50" />
                                                    </div>
                                                ) : <span className="text-gray-400">—</span>}
                                            </td>

                                            <td className="p-4 max-w-xs text-xs text-gray-600 italic">
                                                {row.note || '—'}
                                            </td>

                                            <td className="p-4 font-semibold text-orange-600">
                                                {row.mentorId?.fullName || '-'}
                                            </td>

                                            <td className="p-4 align-middle">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={() => handleEdit(row)}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-50/70 text-orange-600 hover:bg-orange-100 hover:text-orange-700 border border-orange-200 hover:border-orange-300 rounded-lg shadow-xs hover:shadow-sm transition-all text-xs font-semibold tracking-wide active:scale-95"
                                                        title="Edit Entry"
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                        </svg>
                                                        <span>Edit</span>
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(row._id)}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50/70 text-red-600 hover:bg-red-100 hover:text-red-700 border border-red-200 hover:border-red-300 rounded-lg shadow-xs hover:shadow-sm transition-all text-xs font-semibold tracking-wide active:scale-95"
                                                        title="Delete Entry"
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                        </svg>
                                                        <span>Delete</span>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="8" className="p-10 text-center text-gray-500">No mentor cards recorded yet for this intern.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Mobile Card View (Below md) */}
                <div className="block md:hidden space-y-3.5">
                    {mentorCards.length > 0 ? (
                        mentorCards.map((row, idx) => (
                            <div
                                key={row._id || idx}
                                className="bg-white rounded-2xl p-4 border border-gray-150 shadow-xs space-y-3"
                            >
                                {/* Top Row: Index Badge & Date */}
                                <div className="flex items-center justify-between pb-2.5 border-b border-gray-100">
                                    <span className="px-2.5 py-1 bg-orange-50 text-orange-600 font-extrabold text-sm rounded-lg border border-orange-100">
                                        #{idx + 1}
                                    </span>
                                    <div className="text-xs text-gray-600 font-medium">
                                        {row.startDate ? new Date(row.startDate).toLocaleDateString('en-GB') : '-'}
                                    </div>
                                </div>

                                {/* Subject & Topic */}
                                <div>
                                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Subject & Topic</div>
                                    <div className="text-sm font-bold text-gray-900 mt-0.5">{row.subject || '-'}</div>
                                    {row.topic && <div className="text-xs text-gray-600 mt-0.5">{row.topic}</div>}
                                </div>

                                {/* Test Score */}
                                {row.isTest && row.test_name && (
                                    <div className="bg-gray-50/70 p-2.5 rounded-xl border border-gray-150/70">
                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Test Score</span>
                                        <div className="text-xs text-gray-700 font-medium truncate mb-1">{row.test_name}</div>
                                        <ScoreBadge score={`${row.test_marks} / ${row.test_total}`} color="bg-yellow-50 text-yellow-700 border border-yellow-200/50" />
                                    </div>
                                )}

                                {/* Mentor & Note */}
                                {(row.mentorId?.fullName || row.note) && (
                                    <div className="pt-2 border-t border-gray-100 text-xs space-y-1">
                                        {row.mentorId?.fullName && (
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-gray-400 font-medium">Mentor:</span>
                                                <span className="font-semibold text-orange-600">{row.mentorId.fullName}</span>
                                            </div>
                                        )}
                                        {row.note && (
                                            <div className="bg-amber-50/60 p-2.5 rounded-lg border border-amber-100/60 text-gray-700 italic text-[11px] mt-1">
                                                <span className="font-semibold not-italic text-amber-800">Note: </span>
                                                {row.note}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Actions */}
                                <div className="pt-2.5 border-t border-gray-100 flex items-center justify-end gap-2">
                                    <button
                                        onClick={() => handleEdit(row)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-50/70 text-orange-600 hover:bg-orange-100 hover:text-orange-700 border border-orange-200 hover:border-orange-300 rounded-lg shadow-xs transition-all text-xs font-semibold active:scale-95"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        onClick={() => handleDelete(row._id)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50/70 text-red-600 hover:bg-red-100 hover:text-red-700 border border-red-200 hover:border-red-300 rounded-lg shadow-xs transition-all text-xs font-semibold active:scale-95"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="bg-white rounded-2xl p-6 text-center text-gray-500 border border-gray-150 shadow-xs">
                            No mentor cards recorded yet for this intern.
                        </div>
                    )}
                </div>
            </div>

            {/* Mentor Card Modal (Supports Single Day & Multiple Days) */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-3 sm:p-4">
                    <div className="bg-white border border-gray-200 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
                        
                        {/* Modal Header */}
                        <div className="p-5 sm:p-6 border-b border-gray-150 flex justify-between items-center bg-white shrink-0">
                            <div>
                                <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                                    {editingCardId ? 'Edit Mentor Card' : 'Add Mentor Card'}
                                </h2>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    {editingCardId ? 'Update details for this card' : 'Choose single day or a date range to add cards'}
                                </p>
                            </div>
                            <button
                                onClick={() => setIsModalOpen(false)}
                                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-800 flex items-center justify-center transition-colors text-sm font-semibold"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">

                            {/* In-Modal Inline Error / Validation Banner */}
                            {formError && (
                                <div className="bg-red-50/95 border border-red-200 text-red-800 rounded-xl p-3.5 flex items-start gap-3 shadow-xs animate-in fade-in duration-150">
                                    <div className="w-5 h-5 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0 mt-0.5">
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                        </svg>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-xs sm:text-sm text-red-900">Submission Error</p>
                                        <p className="text-xs text-red-700 mt-0.5 leading-relaxed break-words">{formError}</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setFormError(null)}
                                        className="text-red-400 hover:text-red-600 transition-colors p-0.5"
                                        title="Dismiss"
                                    >
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                            )}

                            {/* Mode Switcher: Only shown when adding new */}
                            {!editingCardId && (
                                <div className="flex items-center justify-between pb-3 border-b border-gray-150">
                                    <div className="inline-flex p-1 bg-gray-100 rounded-xl">
                                        <button
                                            type="button"
                                            onClick={() => setEntryMode('single')}
                                            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                                entryMode === 'single'
                                                    ? 'bg-white text-orange-600 shadow-xs'
                                                    : 'text-gray-600 hover:text-gray-900'
                                            }`}
                                        >
                                            Single Day
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setEntryMode('multiple')}
                                            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                                entryMode === 'multiple'
                                                    ? 'bg-white text-orange-600 shadow-xs'
                                                    : 'text-gray-600 hover:text-gray-900'
                                            }`}
                                        >
                                            Multiple Days
                                        </button>
                                    </div>
                                    <span className="text-xs text-gray-400 hidden sm:inline">
                                        {entryMode === 'single' ? 'Enter data for one specific day' : 'Choose date range to generate daily forms'}
                                    </span>
                                </div>
                            )}

                            {/* Single Day Form */}
                            {(editingCardId || entryMode === 'single') && (
                                <form id="mentorCardForm" onSubmit={handleSubmit} className="space-y-5">
                                    {/* Date, Subject, Topic */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Date <span className="text-red-500">*</span></label>
                                            <input
                                                type="date"
                                                name="startDate"
                                                value={formData.startDate}
                                                onChange={handleInputChange}
                                                required
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3.5 py-2 text-gray-800 text-sm focus:outline-none focus:border-orange-500 h-[42px]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Subject <span className="text-red-500">*</span></label>
                                            <input
                                                type="text"
                                                name="subject"
                                                placeholder="e.g. React.js"
                                                value={formData.subject}
                                                onChange={handleInputChange}
                                                required
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3.5 py-2 text-gray-800 text-sm focus:outline-none focus:border-orange-500 h-[42px]"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Topic</label>
                                            <input
                                                type="text"
                                                name="topic"
                                                placeholder="e.g. Hooks & Context API"
                                                value={formData.topic}
                                                onChange={handleInputChange}
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3.5 py-2 text-gray-800 text-sm focus:outline-none focus:border-orange-500 h-[42px]"
                                            />
                                        </div>
                                    </div>

                                    {/* Test Section */}
                                    <div className="p-4 bg-gray-50/70 rounded-xl border border-gray-150">
                                        <label className="flex items-center text-sm font-bold text-gray-800 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                name="isTest"
                                                checked={formData.isTest}
                                                onChange={handleInputChange}
                                                className="mr-2.5 w-4 h-4 rounded border-gray-300 text-orange-500 focus:ring-0"
                                            />
                                            Include Test
                                        </label>

                                        {formData.isTest && (
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-3 pt-3 border-t border-gray-200">
                                                <div>
                                                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Test Name <span className="text-red-500">*</span></label>
                                                    <input
                                                        type="text"
                                                        name="test_name"
                                                        placeholder="e.g. Weekly Quiz 1"
                                                        value={formData.test_name}
                                                        onChange={handleInputChange}
                                                        required={formData.isTest}
                                                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Marks Obtained</label>
                                                    <input
                                                        type="number"
                                                        name="test_marks"
                                                        placeholder="0"
                                                        value={formData.test_marks}
                                                        onChange={handleInputChange}
                                                        min="0"
                                                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">Total Marks</label>
                                                    <input
                                                        type="number"
                                                        name="test_total"
                                                        placeholder="100"
                                                        value={formData.test_total}
                                                        onChange={handleInputChange}
                                                        min="1"
                                                        className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]"
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Note Section */}
                                    <div>
                                        <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Mentor Note / Observations</label>
                                        <textarea
                                            name="note"
                                            placeholder="Enter performance observations or feedback..."
                                            value={formData.note}
                                            onChange={handleInputChange}
                                            rows="3"
                                            className="w-full bg-white border border-gray-200 rounded-lg px-3.5 py-2 text-gray-800 text-sm focus:outline-none focus:border-orange-500 transition-colors"
                                        ></textarea>
                                    </div>
                                </form>
                            )}

                            {/* Multiple Days Form */}
                            {!editingCardId && entryMode === 'multiple' && (
                                <form id="mentorCardForm" onSubmit={handleSubmit} className="space-y-5">
                                    {/* Range Selection Card */}
                                    <div className="bg-gradient-to-r from-orange-50/70 to-amber-50/70 p-4 rounded-xl border border-orange-200/80 space-y-3">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block text-xs font-bold text-orange-950 uppercase mb-1">Start Date <span className="text-red-500">*</span></label>
                                                    <input
                                                        type="date"
                                                        value={dateRange.startDate}
                                                        onChange={(e) => handleRangeChange('startDate', e.target.value)}
                                                        required
                                                        className="w-full bg-white border border-orange-200 rounded-lg px-3 py-2 text-gray-800 text-sm focus:outline-none focus:border-orange-500 h-[40px]"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-orange-950 uppercase mb-1">End Date <span className="text-red-500">*</span></label>
                                                    <input
                                                        type="date"
                                                        value={dateRange.endDate}
                                                        min={dateRange.startDate}
                                                        onChange={(e) => handleRangeChange('endDate', e.target.value)}
                                                        required
                                                        className="w-full bg-white border border-orange-200 rounded-lg px-3 py-2 text-gray-800 text-sm focus:outline-none focus:border-orange-500 h-[40px]"
                                                    />
                                                </div>
                                            </div>
                                            <div className="sm:pt-5">
                                                <label className="inline-flex items-center text-xs font-bold text-orange-950 cursor-pointer select-none">
                                                    <input
                                                        type="checkbox"
                                                        checked={dateRange.skipSundays}
                                                        onChange={(e) => handleRangeChange('skipSundays', e.target.checked)}
                                                        className="mr-2 w-4 h-4 rounded border-orange-300 text-orange-500 focus:ring-0"
                                                    />
                                                    Exclude Sundays
                                                </label>
                                            </div>
                                        </div>

                                        {dateRange.startDate && dateRange.endDate && (
                                            <div className="flex items-center justify-between pt-2 border-t border-orange-200/70 text-xs">
                                                <span className="font-semibold text-orange-800">
                                                    {multiEntries.length} {multiEntries.length === 1 ? 'day' : 'days'} generated
                                                </span>
                                                {multiEntries.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={applySubjectToAll}
                                                        className="inline-flex items-center text-orange-600 hover:text-orange-800 font-bold underline cursor-pointer"
                                                    >
                                                        Apply Day 1 Subject to all days
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Generated Daily Forms List */}
                                    {multiEntries.length > 0 ? (
                                        <div className="space-y-4 max-h-[52vh] overflow-y-auto pr-1">
                                            {multiEntries.map((entry, idx) => {
                                                const d = new Date(entry.startDate);
                                                const dateDisplay = isNaN(d) ? entry.startDate : d.toLocaleDateString('en-GB', {
                                                    weekday: 'short',
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric'
                                                });

                                                return (
                                                    <div
                                                        key={entry.startDate || idx}
                                                        className="p-4 bg-white rounded-xl border border-gray-200 shadow-xs space-y-3.5 hover:border-orange-200 transition-colors"
                                                    >
                                                        {/* Day Header */}
                                                        <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                                                            <div className="flex items-center gap-2">
                                                                <span className="px-2 py-0.5 bg-orange-50 text-orange-600 font-extrabold text-xs rounded-md border border-orange-100">
                                                                    Day {idx + 1}
                                                                </span>
                                                                <span className="text-xs font-bold text-gray-800">
                                                                    {dateDisplay}
                                                                </span>
                                                            </div>
                                                            {multiEntries.length > 1 && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => removeMultiEntry(idx)}
                                                                    className="text-xs text-red-500 hover:text-red-700 font-medium px-2 py-0.5 rounded hover:bg-red-50 transition-colors"
                                                                    title="Skip this day"
                                                                >
                                                                    Remove
                                                                </button>
                                                            )}
                                                        </div>

                                                        {/* Subject & Topic */}
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                            <div>
                                                                <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                                                                    Subject <span className="text-red-500">*</span>
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    placeholder="e.g. React.js"
                                                                    value={entry.subject}
                                                                    onChange={(e) => handleMultiEntryChange(idx, 'subject', e.target.value)}
                                                                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-gray-800 text-sm focus:outline-none focus:border-orange-500 h-[38px]"
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                                                                    Topic Covered
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    placeholder="e.g. State & Props"
                                                                    value={entry.topic}
                                                                    onChange={(e) => handleMultiEntryChange(idx, 'topic', e.target.value)}
                                                                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-gray-800 text-sm focus:outline-none focus:border-orange-500 h-[38px]"
                                                                />
                                                            </div>
                                                        </div>

                                                        {/* Test Toggle */}
                                                        <div className="p-3 bg-gray-50/70 rounded-lg border border-gray-150">
                                                            <label className="flex items-center text-xs font-bold text-gray-700 cursor-pointer">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={entry.isTest}
                                                                    onChange={(e) => handleMultiEntryChange(idx, 'isTest', e.target.checked)}
                                                                    className="mr-2 w-3.5 h-3.5 rounded border-gray-300 text-orange-500 focus:ring-0"
                                                                />
                                                                Test Conducted on this day
                                                            </label>

                                                            {entry.isTest && (
                                                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-2.5 pt-2 border-t border-gray-200">
                                                                    <div>
                                                                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-0.5">Test Name</label>
                                                                        <input
                                                                            type="text"
                                                                            placeholder="e.g. Daily Test"
                                                                            value={entry.test_name}
                                                                            onChange={(e) => handleMultiEntryChange(idx, 'test_name', e.target.value)}
                                                                            className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-gray-800 text-xs h-[34px]"
                                                                        />
                                                                    </div>
                                                                    <div>
                                                                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-0.5">Marks</label>
                                                                        <input
                                                                            type="number"
                                                                            min="0"
                                                                            placeholder="0"
                                                                            value={entry.test_marks}
                                                                            onChange={(e) => handleMultiEntryChange(idx, 'test_marks', e.target.value)}
                                                                            className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-gray-800 text-xs h-[34px]"
                                                                        />
                                                                    </div>
                                                                    <div>
                                                                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-0.5">Total</label>
                                                                        <input
                                                                            type="number"
                                                                            min="1"
                                                                            placeholder="100"
                                                                            value={entry.test_total}
                                                                            onChange={(e) => handleMultiEntryChange(idx, 'test_total', e.target.value)}
                                                                            className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-gray-800 text-xs h-[34px]"
                                                                        />
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Note */}
                                                        <div>
                                                            <textarea
                                                                placeholder="Note / Feedback for this day..."
                                                                value={entry.note}
                                                                onChange={(e) => handleMultiEntryChange(idx, 'note', e.target.value)}
                                                                rows="2"
                                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-gray-800 text-xs focus:outline-none focus:border-orange-500"
                                                            ></textarea>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="p-8 text-center text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mx-auto mb-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                            <p className="text-sm font-medium text-gray-600">No dates selected yet</p>
                                            <p className="text-xs text-gray-400 mt-1">Select a Start Date and End Date above to automatically generate forms for each day.</p>
                                        </div>
                                    )}
                                </form>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="p-4 sm:p-5 border-t border-gray-150 flex items-center justify-end gap-3 bg-gray-50/50 shrink-0">
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                disabled={submitting}
                                className="px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-200 transition-colors font-medium text-xs sm:text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                form="mentorCardForm"
                                disabled={submitting || (!editingCardId && entryMode === 'multiple' && multiEntries.length === 0)}
                                className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white transition-colors font-medium text-xs sm:text-sm flex items-center gap-2"
                            >
                                {submitting && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
                                <span>
                                    {editingCardId
                                        ? 'Save Card'
                                        : entryMode === 'single'
                                        ? 'Save Card'
                                        : `Save ${multiEntries.length} ${multiEntries.length === 1 ? 'Card' : 'Cards'}`}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* Delete Confirmation Modal */}
            {deleteModal.isOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-[100] p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 text-center animate-in fade-in zoom-in-95 duration-150">
                        <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 mx-auto flex items-center justify-center mb-4">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 mb-1.5">Delete Mentor Card</h3>
                        <p className="text-xs sm:text-sm text-gray-500 mb-6 leading-relaxed">
                            Are you sure you want to delete this mentor card record? This action will remove it from the intern's evaluation history.
                        </p>
                        <div className="flex items-center justify-center gap-3">
                            <button
                                type="button"
                                disabled={deleteModal.isDeleting}
                                onClick={() => setDeleteModal({ isOpen: false, cardId: null, isDeleting: false })}
                                className="px-4 py-2 text-xs sm:text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={deleteModal.isDeleting}
                                onClick={confirmDelete}
                                className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-red-500 hover:bg-red-600 rounded-xl transition-all flex items-center gap-2 shadow-sm active:scale-95"
                            >
                                {deleteModal.isDeleting && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
                                <span>{deleteModal.isDeleting ? 'Deleting...' : 'Delete Entry'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast Notification Container */}
            {toast.show && (
                <div className="fixed top-5 right-4 sm:right-6 z-[9999] max-w-sm w-full animate-in fade-in slide-in-from-top-4 duration-200">
                    <div className={`p-4 rounded-2xl shadow-xl border flex items-start gap-3 backdrop-blur-md transition-all ${
                        toast.type === 'error'
                            ? 'bg-red-50/95 border-red-200 text-red-900'
                            : toast.type === 'success'
                            ? 'bg-emerald-50/95 border-emerald-200 text-emerald-900'
                            : toast.type === 'warning'
                            ? 'bg-amber-50/95 border-amber-200 text-amber-900'
                            : 'bg-blue-50/95 border-blue-200 text-blue-900'
                    }`}>
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            toast.type === 'error'
                                ? 'bg-red-100 text-red-600'
                                : toast.type === 'success'
                                ? 'bg-emerald-100 text-emerald-600'
                                : toast.type === 'warning'
                                ? 'bg-amber-100 text-amber-600'
                                : 'bg-blue-100 text-blue-600'
                        }`}>
                            {toast.type === 'error' && (
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                </svg>
                            )}
                            {toast.type === 'success' && (
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                </svg>
                            )}
                            {toast.type === 'warning' && (
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
                                </svg>
                            )}
                            {toast.type === 'info' && (
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0z" />
                                </svg>
                            )}
                        </div>
                        <div className="flex-1 min-w-0 pt-0.5">
                            <h4 className="text-xs sm:text-sm font-bold">{toast.title}</h4>
                            <p className="text-xs mt-0.5 leading-relaxed break-words opacity-90">{toast.message}</p>
                        </div>
                        <button
                            type="button"
                            onClick={closeToast}
                            className="text-gray-400 hover:text-gray-700 p-1 rounded-lg transition-colors"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>
            )}
        </>
    );
};

const StatCard = ({ title, value, total, color, className = "" }) => (
    <div className={`bg-white px-4 py-3.5 rounded-xl border-b-[3px] ${color} border-x border-t border-gray-150 shadow-xs hover:shadow-sm transition-all ${className}`}>
        <p className="text-[10px] font-bold text-gray-400 tracking-wider mb-1.5 flex items-center justify-between gap-1">
            <span className="truncate">{title}</span>
            {title.includes('SCORE') && <span className="bg-orange-500 text-white px-1.5 py-0.5 rounded text-[8px] font-semibold shrink-0">SCORE</span>}
        </p>
        <div className="flex items-baseline gap-1.5">
            <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">{value}</span>
            {total && <span className="text-gray-400 text-sm font-semibold">/ {total}</span>}
        </div>
    </div>
);

const ScoreBadge = ({ score, color }) => (
    <div className={`px-2.5 py-0.5 rounded-md inline-flex items-center justify-center font-bold text-xs border transition-all ${color}`}>
        {score}
    </div>
);

export default MenorCard;

import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Navbar } from '../../../components/admin/AdminNavBar';
import useAuth from '../../../hooks/useAuth';
import AdminService from '../../../services/admin-api-service/AdminService';

const MonthlyMenorCard = () => {
    const { 
        getInternByIdData, 
        getMonthlyCardData, 
        postMonthlyCardData, 
        putMonthlyCardData, 
        deleteMonthlyCardData 
    } = AdminService();
    const { auth } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);
    const internId = queryParams.get('internId');

    const [internDetails, setInternDetails] = useState(null);
    const [monthlyCards, setMonthlyCards] = useState([]);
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

    const [stats, setStats] = useState({
        avgTechnical: 0,
        avgAptitude: 0,
        avgLogical: 0,
        avgCommunication: 0,
        attendancePercent: 0
    });

    const [formData, setFormData] = useState({
        month: 1,
        isAptitude: false,
        aptitude: '',
        aptitude_marks: 0,
        aptitude_total: 100,
        isLogical: false,
        logical: '',
        logical_marks: 0,
        logical_total: 100,
        isTechnical: false,
        technical: '',
        technical_marks: 0,
        technical_total: 100,
        isCommunication: false,
        communication: '',
        communication_marks: 0,
        communication_total: 100,
        totalDays: 0,
        attend: '',
        note: ''
    });

    const calculateStats = (cards) => {
        if (!cards || !cards.length) {
            setStats({
                avgTechnical: 0,
                avgAptitude: 0,
                avgLogical: 0,
                avgCommunication: 0,
                attendancePercent: 0
            });
            return;
        }

        const techCards = cards.filter(c => c.isTechnical && c.technical_total > 0);
        const avgTechnical = techCards.length
            ? Math.round(techCards.reduce((acc, c) => acc + (Number(c.technical_marks) || 0), 0) / techCards.length)
            : 0;

        const aptCards = cards.filter(c => c.isAptitude && c.aptitude_total > 0);
        const avgAptitude = aptCards.length
            ? Math.round(aptCards.reduce((acc, c) => acc + (Number(c.aptitude_marks) || 0), 0) / aptCards.length)
            : 0;

        const logCards = cards.filter(c => c.isLogical && c.logical_total > 0);
        const avgLogical = logCards.length
            ? Math.round(logCards.reduce((acc, c) => acc + (Number(c.logical_marks) || 0), 0) / logCards.length)
            : 0;

        const commCards = cards.filter(c => c.isCommunication && c.communication_total > 0);
        const avgCommunication = commCards.length
            ? Math.round(commCards.reduce((acc, c) => acc + (Number(c.communication_marks) || 0), 0) / commCards.length)
            : 0;

        let totalAttended = 0;
        let totalPossible = 0;
        cards.forEach(c => {
            const attendVal = Number(c.attend) || 0;
            const possibleVal = Number(c.totalDays) || 0;
            if (possibleVal > 0) {
                totalAttended += attendVal;
                totalPossible += possibleVal;
            }
        });
        const attendancePercent = totalPossible > 0 ? Math.round((totalAttended / totalPossible) * 100) : 0;

        setStats({
            avgTechnical,
            avgAptitude,
            avgLogical,
            avgCommunication,
            attendancePercent
        });
    };

    const fetchInternAndCards = async () => {
        if (!internId) return;
        setLoading(true);
        try {
            const response = await getMonthlyCardData(internId);
            const cards = response?.data?.cards || [];
            const intern = response?.data?.intern;

            setMonthlyCards(cards);
            calculateStats(cards);

            if (intern) {
                setInternDetails(intern);
            } else {
                const fallbackIntern = await getInternByIdData(internId);
                setInternDetails(fallbackIntern?.data || fallbackIntern);
            }
        } catch (error) {
            console.error("Error fetching monthly mentor card data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchInternAndCards();
    }, [internId]);

    const handleInputChange = (e) => {
        if (formError) setFormError(null);
        const { name, value, type, checked } = e.target;
        setFormData({
            ...formData,
            [name]: type === 'checkbox' ? checked : value
        });
    };

    const handleAddNew = () => {
        setEditingCardId(null);
        setFormError(null);
        setFormData({
            month: (monthlyCards.length > 0 ? Math.max(...monthlyCards.map(c => Number(c.month) || 0)) + 1 : 1),
            isAptitude: false,
            aptitude: '',
            aptitude_marks: 0,
            aptitude_total: 100,
            isLogical: false,
            logical: '',
            logical_marks: 0,
            logical_total: 100,
            isTechnical: false,
            technical: '',
            technical_marks: 0,
            technical_total: 100,
            isCommunication: false,
            communication: '',
            communication_marks: 0,
            communication_total: 100,
            totalDays: 0,
            attend: '',
            note: ''
        });
        setIsModalOpen(true);
    };

    const handleEdit = (card) => {
        setEditingCardId(card._id);
        setFormError(null);
        setFormData({
            month: card.month || 1,
            isAptitude: card.isAptitude || false,
            aptitude: card.aptitude || '',
            aptitude_marks: card.aptitude_marks ?? 0,
            aptitude_total: card.aptitude_total ?? 100,
            isLogical: card.isLogical || false,
            logical: card.logical || '',
            logical_marks: card.logical_marks ?? 0,
            logical_total: card.logical_total ?? 100,
            isTechnical: card.isTechnical || false,
            technical: card.technical || '',
            technical_marks: card.technical_marks ?? 0,
            technical_total: card.technical_total ?? 100,
            isCommunication: card.isCommunication || false,
            communication: card.communication || '',
            communication_marks: card.communication_marks ?? 0,
            communication_total: card.communication_total ?? 100,
            totalDays: card.totalDays ?? 0,
            attend: card.attend || '',
            note: card.note || ''
        });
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
            await deleteMonthlyCardData(deleteModal.cardId);
            setDeleteModal({ isOpen: false, cardId: null, isDeleting: false });
            showToastNotification('success', "Monthly mentor card deleted successfully.", "Entry Deleted");
            fetchInternAndCards();
        } catch (error) {
            console.error("Error deleting monthly card:", error);
            const errMsg = error?.response?.data?.message || error?.message || "Failed to delete monthly card";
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

        if (!formData.month) {
            setFormError("Please provide a valid month number.");
            showToastNotification('warning', "Please provide a valid month number.", "Month Required");
            return;
        }

        const submissionData = {
            ...formData,
            month: Number(formData.month),
            aptitude_marks: Number(formData.aptitude_marks) || 0,
            aptitude_total: Number(formData.aptitude_total) || 0,
            logical_marks: Number(formData.logical_marks) || 0,
            logical_total: Number(formData.logical_total) || 0,
            technical_marks: Number(formData.technical_marks) || 0,
            technical_total: Number(formData.technical_total) || 0,
            communication_marks: Number(formData.communication_marks) || 0,
            communication_total: Number(formData.communication_total) || 0,
            totalDays: Number(formData.totalDays) || 0,
            internId: internId
        };

        try {
            setSubmitting(true);
            setFormError(null);
            if (editingCardId) {
                await putMonthlyCardData(editingCardId, submissionData);
            } else {
                await postMonthlyCardData(submissionData);
            }
            setIsModalOpen(false);
            setEditingCardId(null);
            setFormError(null);
            showToastNotification('success', editingCardId ? "Monthly mentor card updated successfully!" : "Monthly mentor card saved successfully!", "Saved Successfully");
            fetchInternAndCards();
        } catch (error) {
            console.error("Error saving monthly mentor card:", error);
            const errMsg = error?.response?.data?.message || error?.message || "Error saving monthly card data";
            setFormError(errMsg);
            showToastNotification('error', errMsg, "Submission Failed");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <Navbar headData={internDetails?.fullName ? `${internDetails.fullName}'s Monthly Card` : "Monthly Mentor Card"} activeTab="Monthly Mentor Card" />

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
                                <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 bg-amber-50 text-amber-700 text-[11px] sm:text-xs font-bold rounded-full border border-amber-200">
                                    {internDetails?.course?.courseName || 'COURSE'}
                                </span>
                                <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 bg-orange-50 text-orange-600 text-[11px] sm:text-xs font-bold rounded-full border border-orange-100">
                                    {internDetails?.batch?.batchName || internDetails?.batch || 'BATCH'}
                                </span>
                                <span className="px-2.5 py-0.5 sm:px-3 sm:py-1 bg-gray-50 text-gray-600 text-[11px] sm:text-xs font-bold rounded-full border border-gray-150">
                                    {internDetails?.regNo || internDetails?.admissionNumber || 'STU-001'}
                                </span>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-gray-100">
                        <button
                            onClick={() => navigate(`/menor-card?internId=${internId}`)}
                            className="whitespace-nowrap flex-1 sm:flex-none justify-center bg-white hover:bg-orange-50 text-orange-600 border border-orange-200 font-bold py-2 sm:py-2.5 px-3 sm:px-4 rounded-lg flex items-center transition-all shadow-xs text-xs sm:text-sm"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 mr-1.5 sm:mr-2 shrink-0 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span>Weekly Card</span>
                        </button>
                        <button
                            onClick={handleAddNew}
                            className="whitespace-nowrap flex-1 sm:flex-none justify-center bg-orange-500 hover:bg-orange-600 text-white font-bold py-2 sm:py-2.5 px-3 sm:px-4 rounded-lg flex items-center transition-colors shadow-xs text-xs sm:text-sm"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 mr-1.5 sm:mr-2 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                            </svg>
                            <span>Add Monthly Data</span>
                        </button>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4 mb-6">
                    <StatCard title="AVG TECHNICAL" value={stats.avgTechnical} total="100" color="border-orange-500" className="col-span-2 md:col-span-1" />
                    <StatCard title="AVG APTITUDE" value={stats.avgAptitude} total="100" color="border-amber-500" />
                    <StatCard title="AVG LOGICAL" value={stats.avgLogical} total="100" color="border-orange-500" />
                    <StatCard title="AVG COMMUNICATION" value={stats.avgCommunication} total="100" color="border-amber-500" />
                    <StatCard title="ATTENDANCE" value={stats.attendancePercent} total="%" sub="Overall" color="border-orange-500" />
                </div>

                {/* Evaluations Section: Table on Desktop (md+), Cards on Mobile (< md) */}
                
                {/* Desktop Table View (md and above) */}
                <div className="hidden md:block bg-white rounded-2xl border border-gray-150 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto w-full">
                        <table className="w-full text-left border-collapse min-w-max">
                            <thead>
                                <tr className="text-[10px] text-gray-400 uppercase tracking-widest border-b border-gray-150 bg-gray-50/50">
                                    <th className="p-4">Month</th>
                                    <th className="p-4">Aptitude</th>
                                    <th className="p-4">Logical</th>
                                    <th className="p-4">Technical</th>
                                    <th className="p-4">Communication</th>
                                    <th className="p-4">Attendance</th>
                                    <th className="p-4">Mentor Note</th>
                                    <th className="p-4">Mentor</th>
                                    <th className="p-4 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="text-sm">
                                {monthlyCards.length > 0 ? (
                                    (() => {
                                        const sortedCards = [...monthlyCards].sort((a, b) => Number(a.month) - Number(b.month));
                                        return sortedCards.map((row, idx) => (
                                            <tr key={row._id || idx} className="border-b border-gray-150 hover:bg-gray-50/50 transition-colors group">
                                                <td className="p-4 font-bold text-orange-600 border-r border-gray-150 whitespace-nowrap">
                                                    Month {row.month}
                                                </td>

                                                {/* Aptitude */}
                                                <td className="p-4">
                                                    {row.isAptitude ? (
                                                        <div>
                                                            {row.aptitude && <div className="text-xs text-gray-500 mb-1 max-w-[150px] truncate" title={row.aptitude}>{row.aptitude}</div>}
                                                            <ScoreBadge score={`${row.aptitude_marks ?? 0}/${row.aptitude_total ?? 100}`} color="bg-amber-50 text-amber-700 border border-amber-200/50" />
                                                        </div>
                                                    ) : <span className="text-gray-400">—</span>}
                                                </td>

                                                {/* Logical */}
                                                <td className="p-4">
                                                    {row.isLogical ? (
                                                        <div>
                                                            {row.logical && <div className="text-xs text-gray-500 mb-1 max-w-[150px] truncate" title={row.logical}>{row.logical}</div>}
                                                            <ScoreBadge score={`${row.logical_marks ?? 0}/${row.logical_total ?? 100}`} color="bg-orange-50 text-orange-700 border border-orange-200/50" />
                                                        </div>
                                                    ) : <span className="text-gray-400">—</span>}
                                                </td>

                                                {/* Technical */}
                                                <td className="p-4">
                                                    {row.isTechnical ? (
                                                        <div>
                                                            {row.technical && <div className="text-xs text-gray-500 mb-1 max-w-[150px] truncate" title={row.technical}>{row.technical}</div>}
                                                            <ScoreBadge score={`${row.technical_marks ?? 0}/${row.technical_total ?? 100}`} color="bg-orange-100 text-orange-800 border border-orange-200/50" />
                                                        </div>
                                                    ) : <span className="text-gray-400">—</span>}
                                                </td>

                                                {/* Communication */}
                                                <td className="p-4">
                                                    {row.isCommunication ? (
                                                        <div>
                                                            {row.communication && <div className="text-xs text-gray-500 mb-1 max-w-[150px] truncate" title={row.communication}>{row.communication}</div>}
                                                            <ScoreBadge score={`${row.communication_marks ?? 0}/${row.communication_total ?? 100}`} color="bg-amber-100 text-amber-800 border border-amber-200/50" />
                                                        </div>
                                                    ) : <span className="text-gray-400">—</span>}
                                                </td>

                                                {/* Attendance */}
                                                <td className="p-4 text-gray-700 whitespace-nowrap">
                                                    <span className="font-semibold text-gray-900">{row.attend || 0}</span> / {row.totalDays || 0} Days
                                                </td>

                                                {/* Note */}
                                                <td className="p-4 text-gray-600 max-w-[200px] truncate" title={row.note}>
                                                    {row.note || <span className="text-gray-400">—</span>}
                                                </td>

                                                {/* Mentor */}
                                                <td className="p-4 font-semibold text-orange-600 whitespace-nowrap">
                                                    {row.mentorId?.fullName || '-'}
                                                </td>

                                                {/* Actions */}
                                                <td className="p-4">
                                                    <div className="flex items-center justify-center gap-2">
                                                        <button
                                                            onClick={() => handleEdit(row)}
                                                            className="px-3 py-1 bg-orange-50 text-orange-600 hover:bg-orange-100 rounded-lg border border-orange-200 transition-all text-[10px] font-bold"
                                                            title="Edit Entry"
                                                        >
                                                            EDIT
                                                        </button>
                                                        <button
                                                            onClick={() => handleDelete(row._id)}
                                                            className="px-3 py-1 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg border border-red-200 transition-all text-[10px] font-bold"
                                                            title="Delete Entry"
                                                        >
                                                            DELETE
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ));
                                    })()
                                ) : (
                                    <tr>
                                        <td colSpan="9" className="p-10 text-center text-gray-500">
                                            {loading ? 'Loading data...' : 'No monthly card data available for this intern.'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Mobile Card View (Below md) */}
                <div className="block md:hidden space-y-3.5">
                    {monthlyCards.length > 0 ? (
                        (() => {
                            const sortedCards = [...monthlyCards].sort((a, b) => Number(a.month) - Number(b.month));
                            return sortedCards.map((row, idx) => (
                                <div
                                    key={row._id || idx}
                                    className="bg-white rounded-2xl p-4 border border-gray-150 shadow-xs space-y-3"
                                >
                                    {/* Top Row: Month Badge & Attendance */}
                                    <div className="flex items-center justify-between pb-2.5 border-b border-gray-100">
                                        <span className="px-3 py-1 bg-orange-50 text-orange-700 font-extrabold text-sm rounded-lg border border-orange-100">
                                            Month {row.month}
                                        </span>
                                        <div className="text-xs text-gray-600 font-medium">
                                            Attendance: <span className="font-bold text-gray-900">{row.attend || 0}</span> / {row.totalDays || 0} Days
                                        </div>
                                    </div>

                                    {/* 4 Skill Scores Grid */}
                                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                                        {/* Aptitude */}
                                        <div className="bg-gray-50/70 p-2.5 rounded-xl border border-gray-150/70">
                                            <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block mb-1">Aptitude</span>
                                            {row.isAptitude ? (
                                                <div>
                                                    {row.aptitude && <div className="text-[11px] text-gray-600 truncate mb-1" title={row.aptitude}>{row.aptitude}</div>}
                                                    <ScoreBadge score={`${row.aptitude_marks ?? 0}/${row.aptitude_total ?? 100}`} color="bg-amber-50 text-amber-700 border border-amber-200/50" />
                                                </div>
                                            ) : (
                                                <span className="text-xs text-gray-400">—</span>
                                            )}
                                        </div>

                                        {/* Logical */}
                                        <div className="bg-gray-50/70 p-2.5 rounded-xl border border-gray-150/70">
                                            <span className="text-[10px] font-bold text-orange-700 uppercase tracking-wider block mb-1">Logical</span>
                                            {row.isLogical ? (
                                                <div>
                                                    {row.logical && <div className="text-[11px] text-gray-600 truncate mb-1" title={row.logical}>{row.logical}</div>}
                                                    <ScoreBadge score={`${row.logical_marks ?? 0}/${row.logical_total ?? 100}`} color="bg-orange-50 text-orange-700 border border-orange-200/50" />
                                                </div>
                                            ) : (
                                                <span className="text-xs text-gray-400">—</span>
                                            )}
                                        </div>

                                        {/* Technical */}
                                        <div className="bg-gray-50/70 p-2.5 rounded-xl border border-gray-150/70">
                                            <span className="text-[10px] font-bold text-orange-800 uppercase tracking-wider block mb-1">Technical</span>
                                            {row.isTechnical ? (
                                                <div>
                                                    {row.technical && <div className="text-[11px] text-gray-600 truncate mb-1" title={row.technical}>{row.technical}</div>}
                                                    <ScoreBadge score={`${row.technical_marks ?? 0}/${row.technical_total ?? 100}`} color="bg-orange-100 text-orange-800 border border-orange-200/50" />
                                                </div>
                                            ) : (
                                                <span className="text-xs text-gray-400">—</span>
                                            )}
                                        </div>

                                        {/* Communication */}
                                        <div className="bg-gray-50/70 p-2.5 rounded-xl border border-gray-150/70">
                                            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block mb-1">Communication</span>
                                            {row.isCommunication ? (
                                                <div>
                                                    {row.communication && <div className="text-[11px] text-gray-600 truncate mb-1" title={row.communication}>{row.communication}</div>}
                                                    <ScoreBadge score={`${row.communication_marks ?? 0}/${row.communication_total ?? 100}`} color="bg-amber-100 text-amber-800 border border-amber-200/50" />
                                                </div>
                                            ) : (
                                                <span className="text-xs text-gray-400">—</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Mentor & Notes */}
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
                                            className="px-3 py-1.5 bg-orange-50 text-orange-600 hover:bg-orange-100 rounded-lg border border-orange-200 transition-all text-xs font-bold active:scale-95"
                                            title="Edit Entry"
                                        >
                                            EDIT
                                        </button>
                                        <button
                                            onClick={() => handleDelete(row._id)}
                                            className="px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg border border-red-200 transition-all text-xs font-bold active:scale-95"
                                            title="Delete Entry"
                                        >
                                            DELETE
                                        </button>
                                    </div>
                                </div>
                            ));
                        })()
                    ) : (
                        <div className="bg-white rounded-2xl p-6 text-center text-gray-500 border border-gray-150 shadow-xs">
                            {loading ? 'Loading data...' : 'No monthly card data available for this intern.'}
                        </div>
                    )}
                </div>
            </div>

            {/* Add / Edit Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white border border-gray-150 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto scrollbar-hide [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] shadow-2xl">
                        <div className="p-6 border-b border-gray-150 flex justify-between items-center sticky top-0 bg-white z-10">
                            <h2 className="text-2xl font-bold text-gray-900">
                                {editingCardId ? 'Edit Monthly Mentor Card' : 'Add Monthly Mentor Card'}
                            </h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors text-xl font-bold">
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-6">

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

                            {/* Month & Attendance Header */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Month Number</label>
                                    <input 
                                        type="number" 
                                        name="month" 
                                        value={formData.month} 
                                        onChange={handleInputChange} 
                                        min="1" 
                                        required 
                                        className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-800 focus:outline-none focus:border-orange-500 h-[42px]" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Days Attended</label>
                                    <input 
                                        type="text" 
                                        name="attend" 
                                        value={formData.attend} 
                                        onChange={handleInputChange} 
                                        placeholder="e.g. 22"
                                        className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-800 focus:outline-none focus:border-orange-500 h-[42px]" 
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Total Days in Month</label>
                                    <input 
                                        type="number" 
                                        name="totalDays" 
                                        value={formData.totalDays} 
                                        onChange={handleInputChange} 
                                        min="0"
                                        placeholder="e.g. 26"
                                        className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-800 focus:outline-none focus:border-orange-500 h-[42px]" 
                                    />
                                </div>
                            </div>

                            {/* 1. Aptitude Section */}
                            <div className="border border-gray-200 rounded-xl p-4">
                                <label className="flex items-center text-gray-800 font-bold mb-2 cursor-pointer select-none">
                                    <input 
                                        type="checkbox" 
                                        name="isAptitude" 
                                        checked={formData.isAptitude} 
                                        onChange={handleInputChange} 
                                        className="mr-3 w-5 h-5 rounded border-gray-300 text-orange-500 focus:ring-0 focus:ring-offset-0" 
                                    />
                                    Include Aptitude Evaluation
                                </label>
                                {formData.isAptitude && (
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3 pt-3 border-t border-gray-150">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Topic / Description</label>
                                            <input 
                                                type="text" 
                                                name="aptitude" 
                                                value={formData.aptitude} 
                                                onChange={handleInputChange} 
                                                placeholder="Aptitude topic / test"
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]" 
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Marks Obtained</label>
                                            <input 
                                                type="number" 
                                                name="aptitude_marks" 
                                                value={formData.aptitude_marks} 
                                                onChange={handleInputChange} 
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]" 
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Total Marks</label>
                                            <input 
                                                type="number" 
                                                name="aptitude_total" 
                                                value={formData.aptitude_total} 
                                                onChange={handleInputChange} 
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]" 
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* 2. Logical Section */}
                            <div className="border border-gray-200 rounded-xl p-4">
                                <label className="flex items-center text-gray-800 font-bold mb-2 cursor-pointer select-none">
                                    <input 
                                        type="checkbox" 
                                        name="isLogical" 
                                        checked={formData.isLogical} 
                                        onChange={handleInputChange} 
                                        className="mr-3 w-5 h-5 rounded border-gray-300 text-orange-500 focus:ring-0 focus:ring-offset-0" 
                                    />
                                    Include Logical Reasoning Evaluation
                                </label>
                                {formData.isLogical && (
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3 pt-3 border-t border-gray-150">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Topic / Description</label>
                                            <input 
                                                type="text" 
                                                name="logical" 
                                                value={formData.logical} 
                                                onChange={handleInputChange} 
                                                placeholder="Logical reasoning topic / test"
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]" 
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Marks Obtained</label>
                                            <input 
                                                type="number" 
                                                name="logical_marks" 
                                                value={formData.logical_marks} 
                                                onChange={handleInputChange} 
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]" 
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Total Marks</label>
                                            <input 
                                                type="number" 
                                                name="logical_total" 
                                                value={formData.logical_total} 
                                                onChange={handleInputChange} 
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]" 
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* 3. Technical Section */}
                            <div className="border border-gray-200 rounded-xl p-4">
                                <label className="flex items-center text-gray-800 font-bold mb-2 cursor-pointer select-none">
                                    <input 
                                        type="checkbox" 
                                        name="isTechnical" 
                                        checked={formData.isTechnical} 
                                        onChange={handleInputChange} 
                                        className="mr-3 w-5 h-5 rounded border-gray-300 text-orange-500 focus:ring-0 focus:ring-offset-0" 
                                    />
                                    Include Technical Evaluation
                                </label>
                                {formData.isTechnical && (
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3 pt-3 border-t border-gray-150">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Topic / Description</label>
                                            <input 
                                                type="text" 
                                                name="technical" 
                                                value={formData.technical} 
                                                onChange={handleInputChange} 
                                                placeholder="Technical topic / test"
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]" 
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Marks Obtained</label>
                                            <input 
                                                type="number" 
                                                name="technical_marks" 
                                                value={formData.technical_marks} 
                                                onChange={handleInputChange} 
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]" 
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Total Marks</label>
                                            <input 
                                                type="number" 
                                                name="technical_total" 
                                                value={formData.technical_total} 
                                                onChange={handleInputChange} 
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]" 
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* 4. Communication Section */}
                            <div className="border border-gray-200 rounded-xl p-4">
                                <label className="flex items-center text-gray-800 font-bold mb-2 cursor-pointer select-none">
                                    <input 
                                        type="checkbox" 
                                        name="isCommunication" 
                                        checked={formData.isCommunication} 
                                        onChange={handleInputChange} 
                                        className="mr-3 w-5 h-5 rounded border-gray-300 text-orange-500 focus:ring-0 focus:ring-offset-0" 
                                    />
                                    Include Communication Evaluation
                                </label>
                                {formData.isCommunication && (
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3 pt-3 border-t border-gray-150">
                                        <div>
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Topic / Description</label>
                                            <input 
                                                type="text" 
                                                name="communication" 
                                                value={formData.communication} 
                                                onChange={handleInputChange} 
                                                placeholder="Communication topic / presentation"
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]" 
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Marks Obtained</label>
                                            <input 
                                                type="number" 
                                                name="communication_marks" 
                                                value={formData.communication_marks} 
                                                onChange={handleInputChange} 
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]" 
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-gray-600 mb-1">Total Marks</label>
                                            <input 
                                                type="number" 
                                                name="communication_total" 
                                                value={formData.communication_total} 
                                                onChange={handleInputChange} 
                                                className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-800 text-sm h-[40px]" 
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Note Section */}
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Mentor Note & Feedback</label>
                                <textarea 
                                    name="note" 
                                    value={formData.note} 
                                    onChange={handleInputChange} 
                                    rows="3" 
                                    placeholder="Enter overall monthly performance review and recommendations..."
                                    className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-800 focus:outline-none focus:border-orange-500 transition-colors"
                                />
                            </div>

                            {/* Actions */}
                            <div className="flex justify-end gap-3 pt-4 border-t border-gray-150">
                                <button 
                                    type="button" 
                                    onClick={() => setIsModalOpen(false)} 
                                    className="px-5 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors font-medium text-sm"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    className="whitespace-nowrap shrink-0 px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white transition-colors font-medium text-sm shadow-sm"
                                >
                                    Save
                                </button>
                            </div>
                        </form>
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
                        <h3 className="text-lg font-bold text-gray-900 mb-1.5">Delete Monthly Mentor Card</h3>
                        <p className="text-xs sm:text-sm text-gray-500 mb-6 leading-relaxed">
                            Are you sure you want to delete this monthly mentor card record? This action will remove it from the intern's evaluation history.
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

const StatCard = ({ title, value, total, sub, color, className = "" }) => (
    <div className={`bg-white px-3.5 py-3 sm:py-3.5 rounded-xl border-b-[3px] ${color} border-x border-t border-gray-150 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between ${className}`}>
        <div className="text-[9.5px] 2xl:text-[10px] font-bold text-gray-400 tracking-wide mb-1.5 flex items-center justify-between gap-1 whitespace-nowrap min-w-0">
            <span className="truncate">{title}</span>
            {title.includes('AVG') && <span className="bg-orange-100 text-orange-700 font-semibold px-1.5 py-0.5 rounded text-[8px] shrink-0">AVG</span>}
        </div>
        <div className="flex items-baseline gap-1">
            <span className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">{value}</span>
            {total && <span className="text-gray-400 text-xs sm:text-sm font-semibold">{total === '%' ? '%' : `/ ${total}`}</span>}
        </div>
        {sub && <p className="text-[10.5px] text-gray-400 italic mt-0.5">{sub}</p>}
    </div>
);

const ScoreBadge = ({ score, color }) => (
    <div className={`px-2.5 py-0.5 rounded-md inline-flex items-center justify-center font-bold text-xs border ${color}`}>
        {score}
    </div>
);

export default MonthlyMenorCard;
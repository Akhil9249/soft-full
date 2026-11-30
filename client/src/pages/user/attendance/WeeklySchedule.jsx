import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Navbar } from '../../../components/user/UserNavBar';
import AdminService from '../../../services/admin-api-service/AdminService';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const getDefaultDates = () => {
  const today = new Date();
  const day = today.getDay();
  const sunday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - day);
  const saturday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - day + 6);

  const formatToYYYYMMDD = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dt = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dt}`;
  };

  return { startDate: formatToYYYYMMDD(sunday), endDate: formatToYYYYMMDD(saturday) };
};

const getWeekRange = (dateString) => {
  if (!dateString) return { startDate: '', endDate: '' };
  const [year, month, day] = dateString.split('-').map(Number);
  const dateObj = new Date(year, month - 1, day);
  const dayOfWeek = dateObj.getDay();

  const sunday = new Date(year, month - 1, day - dayOfWeek);
  const saturday = new Date(year, month - 1, day - dayOfWeek + 6);

  const formatToYYYYMMDD = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dt = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dt}`;
  };

  return {
    startDate: formatToYYYYMMDD(sunday),
    endDate: formatToYYYYMMDD(saturday)
  };
};

const DAYS_ORDER = {
  'sunday': 1,
  'monday': 2,
  'tuesday': 3,
  'wednesday': 4,
  'thursday': 5,
  'friday': 6,
  'saturday': 7
};

const parseTimeToMinutes = (timeStr) => {
  if (!timeStr) return 9999;
  const match = timeStr.trim().match(/^(\d{1,2})[:.](\d{2})\s*(AM|PM)?/i);
  if (!match) return 9999;
  
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const ampm = match[3]?.toUpperCase();
  
  if (ampm) {
    if (ampm === 'PM' && hours !== 12) {
      hours += 12;
    } else if (ampm === 'AM' && hours === 12) {
      hours = 0;
    }
  }
  return hours * 60 + minutes;
};

const parseTimeSlotToMinutes = (timeSlotStr) => {
  if (!timeSlotStr) return 9999;
  const parts = timeSlotStr.split(/[-–to]/);
  const startTimeStr = parts[0]?.trim();
  return parseTimeToMinutes(startTimeStr);
};

const WeeklySchedule = () => {
  const headData = "My Weekly Schedule";
  const activeTab = "Weekly Schedule";

  const defaultDates = getDefaultDates();
  const [startDate, setStartDate] = useState(defaultDates.startDate);
  const [endDate, setEndDate] = useState(defaultDates.endDate);

  const [internDetails, setInternDetails] = useState(null);
  const [allSchedules, setAllSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);

  const { getMyWeeklyScheduleData } = AdminService();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch weekly schedules and intern details in a single API call resolved by backend auth token
      const response = await getMyWeeklyScheduleData();
      const schedulesList = response.data?.schedules || [];
      const intern = response.data?.intern || null;

      setAllSchedules(schedulesList);
      setInternDetails(intern);

    } catch (err) {
      console.error('Error fetching student schedules:', err);
      setError(err.response?.data?.message || 'Failed to fetch weekly schedule');
    } finally {
      setLoading(false);
    }
  }, [getMyWeeklyScheduleData]);

  useEffect(() => {
    fetchData();
  }, []);

  const handleDateChange = (e) => {
    const selectedDate = e.target.value;
    if (selectedDate) {
      // Automatically select the Sunday of the chosen week
      const { startDate: sundayDate, endDate: saturdayDate } = getWeekRange(selectedDate);
      if (e.target) {
        e.target.value = sundayDate;
      }
      setStartDate(sundayDate);
      setEndDate(saturdayDate);
    } else {
      setStartDate('');
      setEndDate('');
    }
  };

  // Filter schedules for the selected week using local date string representation to avoid timezone shifts
  const filteredSchedules = allSchedules.filter(s => {
    if (!s.startDate || !s.endDate) return false;
    
    const getLocalYYYYMMDD = (dateStr) => {
      const date = new Date(dateStr);
      const offset = date.getTimezoneOffset();
      const localDate = new Date(date.getTime() - (offset * 60 * 1000));
      return localDate.toISOString().split('T')[0];
    };

    const schedStart = getLocalYYYYMMDD(s.startDate);
    const schedEnd = getLocalYYYYMMDD(s.endDate);
    
    return schedStart >= startDate && schedEnd <= endDate;
  });

  // Extract unique batches the intern belongs to
  const internBatches = (() => {
    const uniqueBatches = [];
    const seenIds = new Set();
    allSchedules.forEach(s => {
      const batches = s.schedule?.sub_details?.batch || [];
      batches.forEach(b => {
        if (b && !seenIds.has(b._id)) {
          seenIds.add(b._id);
          uniqueBatches.push(b);
        }
      });
    });
    return uniqueBatches;
  })();

  const getGroupedAndSortedSchedule = useCallback(() => {
    if (filteredSchedules.length === 0) return [];

    const groups = {};
    filteredSchedules.forEach(doc => {
      if (!doc.schedule) return;
      const sub = doc.schedule.sub_details;
      if (!sub) return;

      const dayName = (sub.day?.name || 'N/A').trim();
      const dayKey = dayName.toLowerCase();

      if (!groups[dayKey]) {
        groups[dayKey] = {
          dayName: dayName,
          slots: []
        };
      }

      const timeSlotStr = doc.schedule.time?.timeSlot || 'N/A';

      groups[dayKey].slots.push({
        timeSlot: timeSlotStr,
        subject: sub.subject?.moduleName || 'N/A',
        batches: sub.batch || [],
        note: sub.note || '',
        mentor: doc.mentor
      });
    });

    return Object.values(groups).map(group => {
      const sortedSlots = [...group.slots].sort((a, b) => {
        return parseTimeSlotToMinutes(a.timeSlot) - parseTimeSlotToMinutes(b.timeSlot);
      });

      return {
        dayName: group.dayName,
        slots: sortedSlots
      };
    }).sort((a, b) => {
      const orderA = DAYS_ORDER[a.dayName.toLowerCase()] || 8;
      const orderB = DAYS_ORDER[b.dayName.toLowerCase()] || 8;
      return orderA - orderB;
    });
  }, [filteredSchedules]);

  const scheduleDetails = getGroupedAndSortedSchedule();

  const leftColRef = useRef(null);
  const [leftColHeight, setLeftColHeight] = useState(null);

  useEffect(() => {
    const updateHeight = () => {
      if (leftColRef.current && window.innerWidth >= 1024) {
        setLeftColHeight(leftColRef.current.offsetHeight);
      } else {
        setLeftColHeight(null);
      }
    };

    updateHeight();

    let resizeObserver;
    if (typeof ResizeObserver !== 'undefined' && leftColRef.current) {
      resizeObserver = new ResizeObserver(() => {
        updateHeight();
      });
      resizeObserver.observe(leftColRef.current);
    }

    window.addEventListener('resize', updateHeight);

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      window.removeEventListener('resize', updateHeight);
    };
  }, [internBatches, internDetails, scheduleDetails]);

  const handleExport = async () => {
    if (!internDetails) return;
    try {
      setExporting(true);
      const doc = new jsPDF('portrait', 'mm', 'a4');

      // Title
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(247, 147, 30);
      doc.text('My Weekly Schedule Report', 14, 20);

      // Student details
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(`Student Name: ${internDetails.fullName}`, 14, 28);
      doc.setFont('helvetica', 'normal');
      doc.text(`Email: ${internDetails.email}`, 14, 33);
      doc.text(`Course: ${internDetails.course?.courseName || 'N/A'}`, 14, 38);
      doc.text(`Branch: ${internDetails.branch?.branchName || 'N/A'}`, 14, 43);
      const formattedStartDate = startDate ? new Date(startDate).toLocaleDateString('en-GB') : 'N/A';
      const formattedEndDate = endDate ? new Date(endDate).toLocaleDateString('en-GB') : 'N/A';
      doc.text(`Schedule Week: ${formattedStartDate} to ${formattedEndDate}`, 14, 48);

      // Section 1: My Batches
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(247, 147, 30);
      doc.text('My Batches', 14, 58);

      const batchData = internBatches.map(b => [
        b?.batchName || 'N/A',
        b?.branchName || internDetails.branch?.branchName || 'N/A'
      ]);

      autoTable(doc, {
        startY: 61,
        head: [['Batch Name', 'Branch']],
        body: batchData,
        theme: 'striped',
        headStyles: { fillColor: [247, 147, 30], textColor: 255, fontStyle: 'bold', fontSize: 9 },
        styles: { fontSize: 8, cellPadding: 3, overflow: 'linebreak' }
      });

      // Section 2: Weekly Schedule Timeline
      const finalY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 12 : 75;
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(247, 147, 30);
      doc.text('Weekly Schedule Details', 14, finalY);

      const scheduleRows = [];
      scheduleDetails.forEach(dayGroup => {
        dayGroup.slots.forEach(slot => {
          scheduleRows.push([
            slot.timeSlot || 'N/A',
            dayGroup.dayName || 'N/A',
            slot.subject || 'N/A',
            slot.mentor?.fullName || 'N/A',
            slot.note || 'N/A'
          ]);
        });
      });

      autoTable(doc, {
        startY: finalY + 3,
        head: [['Time Slot', 'Day', 'Subject', 'Mentor', 'Note']],
        body: scheduleRows,
        theme: 'striped',
        headStyles: { fillColor: [247, 147, 30], textColor: 255, fontStyle: 'bold', fontSize: 9 },
        styles: { fontSize: 8, cellPadding: 3, overflow: 'linebreak' }
      });

      doc.save(`my_schedule_${internDetails.fullName.replace(/\s+/g, '_')}.pdf`);
    } catch (e) {
      console.error('Export failed:', e);
      alert('Export failed: ' + (e.message || e));
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navbar headData={headData} activeTab={activeTab} />
        <div className="p-1 sm:p-6 max-w-[1270px] mx-auto">
          <div className="bg-white rounded-xl shadow-sm p-12">
            <div className="flex flex-col items-center justify-center gap-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
              <span className="text-lg text-gray-600 font-medium">Loading weekly schedule...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen">
        <Navbar headData={headData} activeTab={activeTab} />
        <div className="p-3 sm:p-6 max-w-[1250px] mx-auto">
          <div className="bg-white rounded-xl shadow-lg p-2 text-center max-w-md mx-auto">
            <svg className="w-16 h-16 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
            </svg>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Error Loading Schedule</h3>
            <p className="text-sm text-gray-600 mb-6">{error}</p>
            <button
              onClick={fetchData}
              className="px-6 py-2 bg-orange-500 text-white font-semibold rounded-lg hover:bg-orange-600 transition-colors shadow-sm"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 p-3 pb-2 sm:p-6 lg:p-8 font-sans text-gray-800 w-full max-w-full overflow-x-hidden">
      <div className="max-w-[1250px] mx-auto space-y-6 w-full min-w-0">
        <Navbar headData={headData} activeTab={activeTab} />

        {/* Date Selector Top Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-gray-200/80 shadow-sm mb-6 min-w-0">
          <div className="flex items-center gap-3 sm:gap-3.5 flex-1 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600 font-bold border border-orange-100 shadow-sm shrink-0 aspect-square">
              <svg className="w-5 h-5 sm:w-5.5 sm:h-5.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm sm:text-base font-bold text-slate-800 truncate">My Weekly Timeline</h3>
              <p className="text-xs text-slate-500 font-medium truncate">View class timings, subjects, and mentors</p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto min-w-0 md:justify-end">
            {/* Date Range Selector */}
            <div className="flex items-center gap-1.5 sm:gap-2 flex-1 md:flex-initial min-w-0">
              <input
                key={startDate}
                type="date"
                className="flex-1 md:w-auto min-w-0 px-2.5 sm:px-3 py-2 border border-gray-200 rounded-xl text-xs sm:text-sm bg-white text-gray-700 font-medium focus:outline-none focus:ring-2 focus:ring-orange-500 shadow-sm hover:border-gray-300 transition-colors cursor-pointer"
                value={startDate}
                onChange={handleDateChange}
              />
              {endDate && (
                <span className="text-[11px] sm:text-xs font-bold bg-orange-50 text-orange-700 px-2 sm:px-3 py-2 rounded-xl border border-orange-100 shadow-sm whitespace-nowrap shrink-0">
                  To: {new Date(endDate).toLocaleDateString('en-GB')}
                </span>
              )}
            </div>

            {internDetails && (
              <button
                onClick={handleExport}
                disabled={exporting}
                className="flex items-center justify-center p-2 sm:p-2.5 bg-white text-gray-700 rounded-xl border border-gray-200 hover:bg-gray-50 shadow-sm hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-orange-500 disabled:opacity-50 transition-colors shrink-0"
                title="Export My Schedule to PDF"
              >
                <svg className="w-4.5 h-4.5 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                </svg>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full min-w-0">

          {/* Left Column: Profile Card & My Batches (span 5) */}
          <div ref={leftColRef} className="lg:col-span-5 space-y-6 w-full min-w-0">

            {/* Profile Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5">
              <div className="flex items-center gap-3.5 mb-4">
                <div className="w-12 h-12 sm:w-14 sm:h-14 bg-orange-100/80 rounded-xl flex items-center justify-center text-orange-600 shadow-sm border border-orange-100 flex-shrink-0">
                  <svg className="w-6 h-6 sm:w-7 sm:h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <span className="inline-flex px-2 py-0.5 text-[9.5px] font-bold rounded-full mb-1 uppercase tracking-wider bg-orange-100 text-orange-800">
                    INTERN
                  </span>
                  <h4 className="text-base font-bold text-slate-900 leading-tight truncate">{internDetails?.fullName}</h4>
                  <p className="text-xs text-slate-600 mt-0.5 font-medium truncate">{internDetails?.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                <div className="bg-slate-50/50 rounded-xl p-2.5 sm:p-3 text-center border border-slate-100">
                  <div className="text-xl font-extrabold text-orange-600">{internBatches.length}</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">My Batches</div>
                </div>
                <div className="bg-slate-50/50 rounded-xl p-2.5 sm:p-3 text-center border border-slate-100">
                  <div className="text-xl font-extrabold text-amber-600">{scheduleDetails.length}</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">Weekly Slots</div>
                </div>
              </div>
            </div>

            {/* My Batches List */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
              <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
                <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600 border border-orange-100">
                  <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <h4 className="text-sm font-bold text-slate-800">My Batches ({internBatches.length})</h4>
              </div>

              {internBatches.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-sm font-medium">
                  You are not assigned to any batches.
                </div>
              ) : (
                <div className="space-y-4">
                  {internBatches.map((batch) => (
                    <div
                      key={batch?._id}
                      className="group bg-white border border-slate-200/80 rounded-xl p-4 shadow-sm hover:shadow-md hover:border-orange-200/80 transition-all"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="text-sm font-bold text-slate-800 group-hover:text-orange-600 transition-colors">{batch?.batchName}</h5>
                      </div>
                      <div className="flex items-center space-x-2 text-[11px] text-slate-600 font-medium">
                        <span className="truncate">{batch?.branchName || internDetails?.branch?.branchName || 'N/A'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* Right Column: Weekly Schedule Timeline (span 7) */}
          <div
            className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-6 flex flex-col min-h-0 w-full min-w-0 overflow-hidden"
            style={leftColHeight ? { height: `${leftColHeight}px` } : {}}
          >

            <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4 flex-shrink-0">
              <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600 border border-orange-100">
                <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h4 className="text-sm font-bold text-slate-800">Weekly Schedule Timeline</h4>
            </div>

            {scheduleDetails.length === 0 ? (
              <div className="flex-1 flex items-center justify-center py-12 text-slate-500 text-sm font-medium">
                No classes scheduled for you during this week.
              </div>
            ) : (
              <div
                className="flex-1 overflow-y-auto overflow-x-hidden pr-1.5 min-h-0 [scrollbar-width:thin] [scrollbar-color:#fdba74_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-orange-200 hover:[&::-webkit-scrollbar-thumb]:bg-orange-300 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent"
              >
                <div className="space-y-6 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-[2px] before:bg-orange-100 pb-2">
                  {scheduleDetails.map((dayGroup, index) => (
                    <div key={index} className="relative pl-7 group">

                      {/* Timeline dot */}
                      <div className="absolute left-[7px] top-1.5 w-3.5 h-3.5 -translate-x-1/2 rounded-full bg-orange-500 border-3 border-white shadow-sm group-hover:scale-110 transition-transform" />

                      <div className="bg-white border border-slate-200/70 rounded-2xl p-4.5 shadow-sm hover:shadow-md hover:border-orange-200/80 transition-all">
                        <div className="flex items-center justify-between mb-4">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-orange-50 text-orange-700 text-xs font-bold rounded-lg border border-orange-100/60 shadow-sm uppercase tracking-wider">
                            {dayGroup?.dayName || 'N/A'}
                          </span>
                        </div>

                        <div className="space-y-3.5">
                          {(dayGroup?.slots || []).map((slotDetail, slotIndex) => (
                            <div key={slotIndex} className="bg-slate-50/50 rounded-xl p-3.5 border border-slate-100">
                              <div className="flex items-center justify-between mb-2">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-orange-50 text-orange-700 text-xs font-bold rounded-lg border border-orange-100/60 shadow-sm">
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                  {slotDetail?.timeSlot || 'N/A'}
                                </span>
                              </div>

                              {/* Subject */}
                              {slotDetail?.subject && slotDetail.subject !== 'N/A' && (
                                <div className="mt-2.5 flex items-center text-[11px] text-orange-700 font-semibold bg-orange-50/50 px-2.5 py-1.5 rounded-lg border border-orange-100/60 w-fit">
                                  <svg className="w-3.5 h-3.5 mr-1.5 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.433 9.496 5 8 5c-4 0-8 3-8 8s4 8 8 8c.94 0 1.841-.213 2.684-.606m3.56-5.894C15.687 7.159 15.589 8 15 8s-1.5-.5-1.5-.5V5a2 2 0 00-2-2h-2c-1.5 0-2 1-2 2v2.5" />
                                  </svg>
                                  <span>Subject: {slotDetail.subject}</span>
                                </div>
                              )}

                              {/* Mentor details */}
                              {slotDetail?.mentor?.fullName && (
                                <div className="mt-2 text-xs text-slate-600 font-medium flex items-center">
                                  <span className="mr-1.5">👨‍🏫</span>
                                  <span>Mentor: {slotDetail.mentor.fullName}</span>
                                </div>
                              )}

                              {/* Note */}
                              {slotDetail?.note && (
                                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-start gap-1.5 text-[11px] text-slate-700 bg-slate-50/50 p-2 rounded-lg border border-slate-100">
                                  <span className="text-orange-500 flex-shrink-0 mt-0.5">📝</span>
                                  <span className="italic leading-relaxed whitespace-pre-wrap break-words">{slotDetail.note}</span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
};

export default WeeklySchedule;
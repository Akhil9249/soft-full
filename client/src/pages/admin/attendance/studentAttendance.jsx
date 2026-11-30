import React, { useMemo, useState, useEffect } from 'react'
import { Link } from 'react-router-dom';
import { Navbar } from '../../../components/admin/AdminNavBar';
import Tabs from '../../../components/button/Tabs';
import AdminService from '../../../services/admin-api-service/AdminService';
import Report from './Report';

const headData = "Attendance"
const tabOptions = [
    { value: "Student Attendance", label: "Student Attendance" },
    { value: "Report", label: "Report" },
];

// --- MOCK ICON COMPONENTS (for single-file use) ---
const Zap = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>;
const User = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>;
const LogOut = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" x2="9" y1="12" y2="12" /></svg>;
const LayoutDashboard = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" /></svg>;
const Settings = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.22a2 2 0 0 1-1.415 1.415L4.47 6.47a2 2 0 0 0-2.268.96l-.004.004a2 2 0 0 0 0 1.94l.206.356a2 2 0 0 1 1.415 1.415v.44a2 2 0 0 1-2 2v.22a2 2 0 0 0 2 2h.22a2 2 0 0 1 1.415 1.415l.356.206a2 2 0 0 0 .96 2.268l.004.004a2 2 0 0 0 1.94 0l.356-.206a2 2 0 0 1 1.415-1.415h.44a2 2 0 0 1 2 2v.22a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.22a2 2 0 0 1 1.415-1.415l.356-.206a2 2 0 0 0 .96-2.268l.004-.004a2 2 0 0 0 0-1.94l-.206-.356a2 2 0 0 1-1.415-1.415v-.44a2 2 0 0 1 2-2v-.22a2 2 0 0 0-2-2h-.22a2 2 0 0 1-1.415-1.415L17.53 6.47a2 2 0 0 0-2.268-.96l-.004-.004a2 2 0 0 0-1.94 0l-.356.206a2 2 0 0 1-1.415 1.415V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></svg>;
const BookOpen = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 10V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5" /><path d="M6 15L2 22" /><path d="M18 15l4 7" /><path d="M12 2v20" /><path d="M12 2v20" /></svg>;
const FileText = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /></svg>;
const CheckSquare = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" /><path d="m9 12 2 2 4-4" /></svg>;
const Calendar = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2v4" /><path d="M16 2v4" /><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M3 10h18" /></svg>;
const ChevronRight = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>;
const ChevronDown = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>;
// --- END MOCK ICON COMPONENTS ---



const customOrange = "bg-[#E99732]";
const customOrangeHover = "hover:bg-[#d98a2e]";

// Helper to parse time string (e.g. "08:30 AM", "2:00 PM") to minutes from midnight
const parseTimeToMinutes = (timeStr) => {
    if (!timeStr) return 9999;
    const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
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

// Helper to parse a time slot (e.g. "08:30 AM - 11:30 AM") to start minutes for ascending sort
const parseTimeSlotToMinutes = (timeSlotStr) => {
    if (!timeSlotStr) return 9999;
    const parts = String(timeSlotStr).split(/[-–to]/);
    const startTimeStr = parts[0]?.trim();
    return parseTimeToMinutes(startTimeStr);
};

// Softronics Logo Component for Sidebar
const SidebarLogo = () => (
    <div className="flex items-center space-x-2 p-5 border-b border-gray-100 select-none">
        <Zap className="w-6 h-6 text-amber-600 rotate-45" fill="none" strokeWidth="3" />
        <span className="text-xl font-extrabold text-gray-800 tracking-tight">
            Softronics
        </span>
        <sup className="text-xs text-gray-800 font-semibold">&reg;</sup>
    </div>
);

// Sidebar Navigation Item
const NavItem = ({ icon: Icon, label, isActive, hasSubMenu, onClick }) => (
    <div
        className={`flex justify-between items-center py-3 px-5 text-sm font-medium cursor-pointer transition-all duration-150 ease-in-out ${isActive ? 'text-amber-600 border-l-4 border-amber-600 bg-amber-50' : 'text-gray-600 hover:bg-gray-100'
            }`}
        onClick={onClick}
    >
        <div className="flex items-center space-x-3">
            <Icon className="w-5 h-5" />
            <span>{label}</span>
        </div>
        {hasSubMenu && (
            <ChevronRight className={`w-4 h-4 transition-transform ${isActive ? 'rotate-90' : ''}`} />
        )}
    </div>
);

// Main Sidebar Component
const Sidebar = ({ activeMenu, setActiveMenu }) => {
    const isAttendanceActive = activeMenu.startsWith('Attendance');
    const isScheduleActive = activeMenu.startsWith('Schedule');

    const handleMenuClick = (label) => {
        if (label === activeMenu) {
            setActiveMenu(''); // Collapse if already active
        } else {
            setActiveMenu(label);
        }
    };

    return (
        <div className="w-64 flex flex-col bg-white border-r border-gray-200">
            <SidebarLogo />
            <nav className="flex-grow pt-4">
                <NavItem icon={LayoutDashboard} label="Dashboard" isActive={activeMenu === 'Dashboard'} onClick={() => handleMenuClick('Dashboard')} />
                <NavItem icon={Settings} label="Administration" isActive={activeMenu === 'Administration'} hasSubMenu onClick={() => handleMenuClick('Administration')} />
                <NavItem icon={BookOpen} label="Course management" isActive={activeMenu === 'Course management'} hasSubMenu onClick={() => handleMenuClick('Course management')} />
                <NavItem icon={FileText} label="Syllabus Management" isActive={activeMenu === 'Syllabus Management'} hasSubMenu onClick={() => handleMenuClick('Syllabus Management')} />
                <NavItem icon={CheckSquare} label="Task Management" isActive={activeMenu === 'Task Management'} hasSubMenu onClick={() => handleMenuClick('Task Management')} />

                {/* Attendance Menu */}
                <NavItem
                    icon={Calendar}
                    label="Attendance"
                    isActive={isAttendanceActive}
                    hasSubMenu
                    onClick={() => handleMenuClick('Attendance')}
                />
                {isAttendanceActive && (
                    <div className="pl-12 text-sm space-y-2 py-2 text-gray-600">
                        <div className={`cursor-pointer hover:text-amber-600 ${activeMenu === 'Attendance:Student Attendance' ? 'font-semibold text-amber-600' : ''}`} onClick={() => setActiveMenu('Attendance:Student Attendance')}>Student Attendance</div>
                        <div className={`cursor-pointer hover:text-amber-600 ${activeMenu === 'Attendance:Leave Request' ? 'font-semibold text-amber-600' : ''}`} onClick={() => setActiveMenu('Attendance:Leave Request')}>Leave Request</div>
                    </div>
                )}

                {/* Schedule Menu */}
                <NavItem
                    icon={Calendar}
                    label="Schedule"
                    isActive={isScheduleActive}
                    hasSubMenu
                    onClick={() => handleMenuClick('Schedule')}
                />
                {isScheduleActive && (
                    <div className="pl-12 text-sm space-y-2 py-2 text-gray-600">
                        <div>Batches</div>
                        <div>Mentor's Batches</div>
                        <div>Timings</div>
                        <div>Weekly Schedule</div>
                    </div>
                )}
            </nav>

            {/* Log Out */}
            <div className="mt-auto py-4 border-t border-gray-100">
                <div className="flex items-center space-x-3 py-3 px-5 text-sm font-medium text-red-500 cursor-pointer hover:bg-red-50" onClick={() => console.log('Logging out...')}>
                    <LogOut className="w-5 h-5" />
                    <span>Log Out</span>
                </div>
            </div>
        </div>
    );
};

// Header Component
// const Header = () => (
//     <header className="flex justify-between items-center px-6 py-4 bg-white border-b border-gray-200">
//         <div className="text-sm text-gray-500">
//             <span className="font-semibold text-gray-800 text-xl">Attendance</span>
//             <div className="text-xs mt-1">Attendance &gt; Student Attendance</div>
//         </div>
//         <div className="flex items-center space-x-4">
//             <div className="flex items-center space-x-2 text-gray-700">
//                 <User className="w-8 h-8 p-1 bg-gray-100 rounded-full" />
//                 <div>
//                     <div className="font-semibold text-sm">Priyesh</div>
//                     <div className="text-xs text-gray-500">Super Admin</div>
//                 </div>
//             </div>
//         </div>
//     </header>
// );

// Status Card Component
const StatusCard = ({ label, value, colorClass }) => (
    <div className="p-3 sm:p-4 bg-white rounded-lg sm:rounded-xl shadow-sm flex flex-col justify-center items-center">
        <div className="text-[10px] sm:text-xs font-semibold text-gray-500 mb-1">{label}</div>
        <div className="text-2xl sm:text-3xl font-extrabold" style={{ color: colorClass }}>
            {value}
        </div>
    </div>
);

const ActionBar = ({
    activeTab,
    setActiveTab,
    branches,
    selectedBranch,
    onBranchChange,
    branchesLoading,
    isMentor,
    batches,
    selectedBatch,
    onBatchChange,
    batchesLoading,
    timings = [],
    selectedTiming = '',
    onTimingChange = () => { },
    dayCombinations = [],
    selectedDayCombination = '',
    onDayCombinationChange = () => { },
    isStaffWithoutBranchControl = false
}) => {
    return (
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-4 sm:mb-6">
            <div className="flex space-x-3 w-full lg:w-auto">
                <Tabs tabs={tabOptions} activeTab={activeTab} setActiveTab={setActiveTab} />
            </div>

            <div className="flex flex-col sm:flex-row gap-2 sm:gap-2 w-full lg:w-auto flex-wrap">
                {/* Day Combination Dropdown */}
                <select
                    value={selectedDayCombination}
                    onChange={onDayCombinationChange}
                    className="w-full sm:w-auto px-3 sm:px-4 py-2 text-xs sm:text-sm border border-gray-300 rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent font-medium"
                >
                    <option value="">All Day Combinations</option>
                    {dayCombinations.map((combo) => (
                        <option key={combo._id} value={combo._id}>
                            {combo.name}
                        </option>
                    ))}
                </select>

                {isMentor ? (
                    <>
                        {/* Timing Dropdown */}
                        <select
                            value={selectedTiming}
                            onChange={onTimingChange}
                            disabled={batchesLoading}
                            className="w-full sm:w-auto px-3 sm:px-4 py-2 text-xs sm:text-sm border border-gray-300 rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent font-medium"
                        >
                            <option value="">
                                {batchesLoading ? 'Loading timings...' : 'All Timings'}
                            </option>
                            {[...timings]
                                .sort((a, b) => {
                                    const timeA = parseTimeSlotToMinutes(a.timeSlot);
                                    const timeB = parseTimeSlotToMinutes(b.timeSlot);
                                    if (timeA !== timeB) return timeA - timeB;
                                    return (a.timeSlot || '').localeCompare(b.timeSlot || '');
                                })
                                .map((t) => (
                                    <option key={t._id} value={t._id}>
                                        {t.timeSlot}
                                    </option>
                                ))}
                        </select>
                    </>
                ) : (
                    <>
                        {/* Branch Dropdown */}
                        <select
                            value={selectedBranch}
                            onChange={onBranchChange}
                            disabled={branchesLoading || isStaffWithoutBranchControl}
                            className="w-full sm:w-auto px-3 sm:px-4 py-2 text-xs sm:text-sm border border-gray-300 rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent font-medium disabled:opacity-75 disabled:cursor-not-allowed"
                        >
                            {branchesLoading ? (
                                <option value="" disabled>Loading branches...</option>
                            ) : branches.length === 0 ? (
                                <option value="" disabled>No branches available</option>
                            ) : (
                                branches.map((branch) => (
                                    <option key={branch._id} value={branch._id}>
                                        {branch.branchName}
                                    </option>
                                ))
                            )}
                        </select>

                        {/* Batches Dropdown */}
                        <select
                            value={selectedBatch}
                            onChange={onBatchChange}
                            disabled={batchesLoading}
                            className="w-full sm:w-auto px-3 sm:px-4 py-2 text-xs sm:text-sm border border-gray-300 rounded-md bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent font-medium"
                        >
                            <option value="">
                                {batchesLoading ? 'Loading batches...' : 'All Batches'}
                            </option>
                            {batches.map((batch) => (
                                <option key={batch._id} value={batch._id}>
                                    {batch.batchName}
                                </option>
                            ))}
                        </select>
                    </>
                )}
            </div>
        </div>
    );
};

// Toggle Switch Component
const AttendanceToggle = ({ isPresent, onToggle, disabled = false }) => (
    <label className={`relative inline-flex items-center ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
        <input type="checkbox" checked={isPresent} onChange={onToggle} disabled={disabled} className="sr-only peer" />
        <div className={`w-11 h-6 rounded-full peer peer-focus:outline-none transition-colors duration-200 ${isPresent
            ? 'bg-green-500 after:translate-x-full peer-checked:bg-green-500'
            : 'bg-gray-300'
            } after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all`}
        ></div>
    </label>
);

// Attendance Table Row
const AttendanceRow = ({ attendance, isPresent, onToggle }) => (
    <div className="grid grid-cols-6 py-3 border-b border-gray-100 text-xs sm:text-sm items-center">
        <div className="font-medium text-gray-800 pl-2 sm:pl-4 truncate">{attendance.name}</div>
        <div className="text-gray-600 truncate text-[10px] sm:text-xs">{attendance.email || 'N/A'}</div>
        <div className="text-gray-600 truncate text-[10px] sm:text-xs pr-2">{attendance.courseName || 'N/A'}</div>
        <div className="flex items-center justify-center">
            {attendance.attendanceStatus === null ? (
                <span className="px-1.5 sm:px-2 py-1 rounded-full text-[10px] sm:text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200">
                    Not Created
                </span>
            ) : (
                <span className={`px-1.5 sm:px-2 py-1 rounded-full text-[10px] sm:text-xs font-medium ${attendance.attendanceStatus
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                    }`}>
                    {attendance.attendanceStatus ? 'Present' : 'Absent'}
                </span>
            )}
        </div>
        {/* Mentor Card Link */}
        <div className="flex items-center justify-center text-sm">
            <Link to={`/menor-card?internId=${attendance.id}`} className="text-orange-600 hover:text-orange-800 underline font-medium text-[10px] sm:text-xs">
                View Card
            </Link>
        </div>
        <div className="flex justify-end pr-2 sm:pr-4">
            <AttendanceToggle isPresent={isPresent} onToggle={onToggle} disabled={attendance.attendanceStatus === null} />
        </div>
    </div>
);

// Helper to get day name safely from YYYY-MM-DD string without timezone offset issues
const getDayNameFromDateString = (dateStr) => {
    if (!dateStr) return '';
    const parts = String(dateStr).split('-');
    const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    if (parts.length === 3) {
        const [year, month, day] = parts.map(Number);
        const dateObj = new Date(year, month - 1, day);
        return daysOfWeek[dateObj.getDay()];
    }
    const dateObj = new Date(dateStr);
    return daysOfWeek[dateObj.getDay()];
};

// Helper to find the matching DayCombination document for a given date
const findMatchingDayCombination = (combos, dateStr) => {
    if (!combos || !Array.isArray(combos) || combos.length === 0 || !dateStr) {
        return null;
    }

    const currentDayName = getDayNameFromDateString(dateStr);
    if (!currentDayName) return null;
    const currentDayLower = currentDayName.toLowerCase();
    const shortDay = currentDayLower.substring(0, 3); // "sun", "mon", "tue", "wed", "thu", "fri", "sat"

    const dayObjMatches = (d) => {
        if (!d) return false;
        if (typeof d === 'string') {
            return d.toLowerCase() === currentDayLower || d.toLowerCase() === shortDay;
        }
        if (typeof d === 'object') {
            const dayStr = d.day ? d.day.toLowerCase() : '';
            const nameStr = d.name ? d.name.toLowerCase() : '';
            if (dayStr === currentDayLower) return true;
            if (dayStr.includes(shortDay)) return true;
            if (nameStr === currentDayLower || (nameStr.length > 1 && currentDayLower.startsWith(nameStr))) return true;
        }
        return false;
    };

    // 1. Single day match (exact day combination where only this day is present or name equals day)
    const exactSingleMatch = combos.find(c => {
        const nameLower = (c.name || '').trim().toLowerCase();
        if (nameLower === currentDayLower) return true;
        if (Array.isArray(c.dayCombination) && c.dayCombination.length === 1 && dayObjMatches(c.dayCombination[0])) {
            return true;
        }
        return false;
    });
    if (exactSingleMatch) return exactSingleMatch;

    // 2. Day combination populated array match (e.g. MWF or TTS containing this day)
    const arrayMatch = combos.find(c => {
        if (Array.isArray(c.dayCombination) && c.dayCombination.length > 0) {
            return c.dayCombination.some(dayObjMatches);
        }
        return false;
    });
    if (arrayMatch) return arrayMatch;

    // 3. Name contains the day name or short day
    const nameMatch = combos.find(c => {
        const nameLower = (c.name || '').trim().toLowerCase();
        return nameLower.includes(currentDayLower) || nameLower.includes(shortDay);
    });
    if (nameMatch) return nameMatch;

    // 4. Common acronym / grouping match
    const acronymMatch = combos.find(c => {
        const nameLower = (c.name || '').trim().toLowerCase();
        if (["monday", "wednesday", "friday"].includes(currentDayLower) && nameLower.includes("mwf")) {
            return true;
        }
        if (["tuesday", "thursday", "saturday"].includes(currentDayLower) && nameLower.includes("tts")) {
            return true;
        }
        if (["saturday", "sunday"].includes(currentDayLower) && nameLower.includes("weekend")) {
            return true;
        }
        if (nameLower.includes("daily") || nameLower.includes("regular")) {
            return true;
        }
        return false;
    });
    if (acronymMatch) return acronymMatch;

    return null;
};

const DAY_NAME_TO_INDEX = {
    sunday: 0,
    sun: 0,
    monday: 1,
    mon: 1,
    tuesday: 2,
    tue: 2,
    wednesday: 3,
    wed: 3,
    thursday: 4,
    thu: 4,
    friday: 5,
    fri: 5,
    saturday: 6,
    sat: 6
};

// Helper to extract day of week indices (0-6) from a DayCombination document
const getDayIndicesFromCombination = (combo) => {
    if (!combo) return [];
    const indices = [];

    // 1. Check combo.dayCombination array
    if (Array.isArray(combo.dayCombination)) {
        combo.dayCombination.forEach(d => {
            if (!d) return;
            if (typeof d === 'string') {
                const lower = d.toLowerCase();
                if (DAY_NAME_TO_INDEX[lower] !== undefined && !indices.includes(DAY_NAME_TO_INDEX[lower])) {
                    indices.push(DAY_NAME_TO_INDEX[lower]);
                }
            } else if (typeof d === 'object') {
                const dayStr = (d.day || '').toLowerCase();
                if (DAY_NAME_TO_INDEX[dayStr] !== undefined && !indices.includes(DAY_NAME_TO_INDEX[dayStr])) {
                    indices.push(DAY_NAME_TO_INDEX[dayStr]);
                }
                const nameStr = (d.name || '').toLowerCase();
                if (DAY_NAME_TO_INDEX[nameStr] !== undefined && !indices.includes(DAY_NAME_TO_INDEX[nameStr])) {
                    indices.push(DAY_NAME_TO_INDEX[nameStr]);
                }
            }
        });
    }

    if (indices.length > 0) {
        return indices;
    }

    // 2. Check combo.name full day names
    const nameLower = (combo.name || '').toLowerCase();
    const dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    dayNames.forEach((name, idx) => {
        if (nameLower.includes(name) && !indices.includes(idx)) {
            indices.push(idx);
        }
    });

    if (indices.length > 0) {
        return indices;
    }

    // 3. Check combo.name short day names
    const shortDays = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    shortDays.forEach((short, idx) => {
        if (nameLower.includes(short) && !indices.includes(idx)) {
            indices.push(idx);
        }
    });

    if (indices.length > 0) {
        return indices;
    }

    // 4. Common acronyms
    if (nameLower.includes("mwf")) {
        return [1, 3, 5]; // Mon, Wed, Fri
    }
    if (nameLower.includes("tts")) {
        return [2, 4, 6]; // Tue, Thu, Sat
    }
    if (nameLower.includes("weekend")) {
        return [6, 0]; // Sat, Sun
    }

    return [];
};

// Helper to calculate the corresponding date in the current week for a given day combination
const getDateForDayCombinationInCurrentWeek = (combo, referenceDate = new Date()) => {
    const indices = getDayIndicesFromCombination(combo);
    if (!indices || indices.length === 0) return null;

    // Use current week from referenceDate (or today)
    const refDate = referenceDate ? new Date(referenceDate) : new Date();
    const refDayIndex = refDate.getDay();

    // If reference day is already one of the days in the combination, keep it
    let targetDayIndex = indices.includes(refDayIndex) ? refDayIndex : indices[0];

    // Calculate Sunday (start of week)
    const sunday = new Date(refDate);
    sunday.setDate(refDate.getDate() - refDayIndex);

    // Calculate target date
    const targetDate = new Date(sunday);
    targetDate.setDate(sunday.getDate() + targetDayIndex);

    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');
    const dayStr = String(targetDate.getDate()).padStart(2, '0');
    const dateString = `${year}-${month}-${dayStr}`;

    const formattedDate = targetDate.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });

    return { dateString, formattedDate, targetDate };
};

const AttendanceContent = ({ activeTab, setActiveTab }) => {
    const {
        createDailyAttendanceForAllInterns,
        updateSingleInternAttendance,
        getInternsAttendanceData,
        getInternsByAttendanceDate,
        getBranchesData,
        getTimingsData,
        getDaysCombinationsData,
        getAllBatchesData,
        getMentorBatchesData,
        getUserProfile
    } = AdminService();

    // Role detection
    const userRole = localStorage.getItem("role")?.toLowerCase();
    const isMentor = userRole === "mentor";
    const isSuperAdmin = userRole === "super admin";
    const isStaffWithoutBranchControl = !isMentor && !isSuperAdmin;
    const rawUserId = localStorage.getItem("userId");
    const loggedInUserId = (rawUserId === "undefined" || rawUserId === "null") ? "" : (rawUserId || "");

    // State for attendance data from backend
    const [attendanceRecords, setAttendanceRecords] = useState([]); // Attendance records for display
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [attendance, setAttendance] = useState({});
    const [selectedDate, setSelectedDate] = useState(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
    const [currentDate, setCurrentDate] = useState(new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }));

    // State for branches
    const [branches, setBranches] = useState([]);
    const [selectedBranch, setSelectedBranch] = useState(''); // Empty string means "All Branches"
    const [branchesLoading, setBranchesLoading] = useState(false);

    // State for batches
    const [batches, setBatches] = useState([]);
    const [allBatches, setAllBatches] = useState([]);
    const [selectedBatch, setSelectedBatch] = useState('');
    const [batchesLoading, setBatchesLoading] = useState(false);

    // State for assigned timing (for mentor view)
    const [selectedTiming, setSelectedTiming] = useState('');

    // State for day combinations (for mentor view)
    const [dayCombinations, setDayCombinations] = useState([]);
    const [selectedDayCombination, setSelectedDayCombination] = useState('');

    // State for unique timing slots from mentor
    const [mentorTimings, setMentorTimings] = useState([]);

    // Filter batches reactive to selected branch (for admin) or selected timing/day combo (for mentor)
    const filteredBatches = useMemo(() => {
        if (isMentor) {
            let list = batches;
            if (selectedTiming) {
                list = list.filter(batch =>
                    Array.isArray(batch.timings) &&
                    batch.timings.some(t => t._id === selectedTiming)
                );
            }
            if (selectedDayCombination) {
                list = list.filter(batch =>
                    Array.isArray(batch.dayCombinations) &&
                    batch.dayCombinations.some(d => d._id === selectedDayCombination)
                );
            }
            return list;
        }
        if (!selectedBranch) {
            return allBatches;
        }
        return allBatches.filter(batch => {
            const branchId = typeof batch.branch === 'object' && batch.branch !== null ? batch.branch._id : batch.branch;
            return branchId === selectedBranch;
        });
    }, [isMentor, batches, allBatches, selectedBranch, selectedTiming, selectedDayCombination]);

    // Filter timings reactive to the selected day combination (for mentor view) sorted in ascending order
    const filteredTimings = useMemo(() => {
        let list = mentorTimings;
        if (selectedDayCombination) {
            list = mentorTimings.filter(t =>
                Array.isArray(t.days) && t.days.includes(selectedDayCombination)
            );
        }
        return [...list].sort((a, b) => {
            const timeA = parseTimeSlotToMinutes(a.timeSlot);
            const timeB = parseTimeSlotToMinutes(b.timeSlot);
            if (timeA !== timeB) return timeA - timeB;
            return (a.timeSlot || '').localeCompare(b.timeSlot || '');
        });
    }, [mentorTimings, selectedDayCombination]);

    // State for pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(5);
    const [totalPages, setTotalPages] = useState(1);
    const [totalRecords, setTotalRecords] = useState(0);

    // State for full dataset counts (not paginated)
    const [allAttendanceRecords, setAllAttendanceRecords] = useState([]); // Full dataset
    const [totalPresent, setTotalPresent] = useState(0); // Total present from full dataset
    const [totalAbsent, setTotalAbsent] = useState(0); // Total absent from full dataset

    console.log("allAttendanceRecords===", allAttendanceRecords);

    // Fetch branches from backend
    const fetchBranches = async (date) => {
        try {
            setBranchesLoading(true);
            const response = await getBranchesData();
            // console.log('Branches response:', response);

            if (response?.data) {
                setBranches(response.data);
                if (response.data.length > 0) {
                    let initialBranchId = response.data[0]._id;
                    if (isSuperAdmin) {
                        const calicutBranch = response.data.find(branch =>
                            branch.branchName && branch.branchName.toLowerCase().includes("calicut")
                        );
                        if (calicutBranch) {
                            initialBranchId = calicutBranch._id;
                        }
                    } else if (isStaffWithoutBranchControl) {
                        let staffBranchId = localStorage.getItem("branch");
                        if (staffBranchId && staffBranchId !== "undefined" && staffBranchId !== "null") {
                            const exists = response.data.some(b => b._id === staffBranchId);
                            if (exists) {
                                initialBranchId = staffBranchId;
                            }
                        } else {
                            try {
                                const profileRes = await getUserProfile();
                                const profileBranch = profileRes?.data?.user?.branch;
                                if (profileBranch) {
                                    const profileBranchId = typeof profileBranch === 'object' ? profileBranch._id : profileBranch;
                                    localStorage.setItem("branch", profileBranchId);
                                    const exists = response.data.some(b => b._id === profileBranchId);
                                    if (exists) {
                                        initialBranchId = profileBranchId;
                                    }
                                }
                            } catch (e) {
                                console.error("Failed to fetch staff profile for branch selection:", e);
                            }
                        }
                    }
                    setSelectedBranch(initialBranchId);
                    // Fetch attendance immediately for the selected branch
                    await fetchAttendanceForDate(date, initialBranchId, null, 1, null);
                } else {
                    await fetchAttendanceForDate(date, null, null, 1, null);
                }
            }
        } catch (err) {
            console.error('Failed to load branches:', err);
            setError('Failed to load branches');
        } finally {
            setBranchesLoading(false);
        }
    };

    // Fetch all batches from backend (for admin view)
    const fetchAllBatches = async () => {
        try {
            setBatchesLoading(true);
            const response = await getAllBatchesData();
            if (response?.data) {
                setAllBatches(response.data);
            }
        } catch (err) {
            console.error('Failed to load all batches:', err);
            setError('Failed to load batches');
        } finally {
            setBatchesLoading(false);
        }
    };

    // Initialize data for mentor
    const initializeMentorData = async () => {
        try {
            setLoading(true);
            setBatchesLoading(true);

            // 1. Fetch batches and day combinations in parallel
            const [batchesRes, daysRes] = await Promise.all([
                getMentorBatchesData(loggedInUserId, selectedDate).catch(() => null),
                getDaysCombinationsData().catch(() => null)
            ]);

            let defaultBatchId = null;
            let defaultDayComboId = null;

            // 3. Process day combinations
            if (daysRes?.data) {
                const combos = (daysRes.data?.data || daysRes.data || []).filter(c => c.isActive !== false && c.isDeleted !== true);
                setDayCombinations(combos);

                // Find matching combo for selectedDate
                const matchingCombo = findMatchingDayCombination(combos, selectedDate);
                if (matchingCombo) {
                    defaultDayComboId = matchingCombo._id;
                    setSelectedDayCombination(defaultDayComboId);
                }
            }

            let defaultTimingId = null;
            // 2. Process batches and timings
            if (batchesRes?.data) {
                const batchesData = batchesRes.data.batches || batchesRes.data || [];
                const timingsData = batchesRes.data.timings || [];
                setBatches(batchesData);
                setMentorTimings(timingsData);

                // Default select first timing for the default day combination (sorted in ascending order)
                const activeTimings = defaultDayComboId
                    ? timingsData.filter(t => Array.isArray(t.days) && t.days.includes(defaultDayComboId))
                    : timingsData;

                const sortedTimings = [...activeTimings].sort((a, b) => parseTimeSlotToMinutes(a.timeSlot) - parseTimeSlotToMinutes(b.timeSlot));

                if (sortedTimings.length > 0) {
                    defaultTimingId = sortedTimings[0]._id;
                    setSelectedTiming(defaultTimingId);
                }
            }

            // 4. Fetch initial attendance using the resolved defaults
            await fetchAttendanceForDate(
                selectedDate,
                null,
                null,
                1,
                null, // batchId is null
                defaultTimingId, // timingId
                defaultDayComboId
            );
        } catch (err) {
            console.error("Error initializing mentor data:", err);
            setError("Failed to initialize mentor data");
        } finally {
            setLoading(false);
            setBatchesLoading(false);
        }
    };

    // Fetch day combinations from backend (for non-mentor view)
    const fetchDayCombinations = async (targetDate = selectedDate) => {
        try {
            const res = await getDaysCombinationsData();
            if (res?.data) {
                const combos = (res.data?.data || res.data || []).filter(c => c.isActive !== false && c.isDeleted !== true);
                setDayCombinations(combos);

                const matchingCombo = findMatchingDayCombination(combos, targetDate);
                if (matchingCombo) {
                    setSelectedDayCombination(matchingCombo._id);
                    return matchingCombo._id;
                }
            }
        } catch (err) {
            console.error('Failed to load day combinations:', err);
        }
        return '';
    };

    // Fetch mentor batches from backend (for manual invocation if needed)
    const fetchMentorBatches = async (date = selectedDate) => {
        try {
            setBatchesLoading(true);
            const response = await getMentorBatchesData(loggedInUserId, date);
            console.log('Mentor batches response:', response);
            if (response?.data) {
                const batchesData = response.data.batches || response.data || [];
                const timingsData = response.data.timings || [];
                setBatches(batchesData);
                setMentorTimings(timingsData);

                // Automatically find matching day combination for this date
                const matchingCombo = findMatchingDayCombination(dayCombinations, date);
                const activeDayComboId = matchingCombo ? matchingCombo._id : selectedDayCombination;
                if (matchingCombo) {
                    setSelectedDayCombination(activeDayComboId);
                }

                // Default select first timing for the selected day combination (sorted in ascending order)
                const activeTimings = activeDayComboId
                    ? timingsData.filter(t => Array.isArray(t.days) && t.days.includes(activeDayComboId))
                    : timingsData;

                const sortedTimings = [...activeTimings].sort((a, b) => parseTimeSlotToMinutes(a.timeSlot) - parseTimeSlotToMinutes(b.timeSlot));

                const nextTimingId = sortedTimings.length > 0 ? sortedTimings[0]._id : '';
                setSelectedTiming(nextTimingId);

                // Fetch attendance immediately
                await fetchAttendanceForDate(date, null, null, 1, null, nextTimingId || null, activeDayComboId || null);
            }
        } catch (err) {
            console.error('Failed to load mentor batches:', err);
            setError('Failed to load batches');
        } finally {
            setBatchesLoading(false);
        }
    };

    // Fetch attendance data for selected date and filters
    const fetchAttendanceForDate = async (date, branchId = null, courseId = null, page = 1, batchId = null, timingId = null, dayComboId = undefined, customLimit = null) => {
        try {
            setLoading(true);
            const activeBatchId = batchId || selectedBatch || null;
            const activeTimingId = timingId !== undefined ? timingId : (selectedTiming || null);
            const activeDayComboId = dayComboId !== undefined ? dayComboId : (selectedDayCombination || null);
            const activeLimit = customLimit || itemsPerPage;
            const response = await getInternsByAttendanceDate(date, branchId, activeDayComboId, courseId, activeTimingId, activeBatchId);
            console.log('Interns with attendance for date:', date, 'branch:', branchId, 'course:', courseId, 'batch:', activeBatchId, 'timing:', activeTimingId, 'dayCombo:', activeDayComboId, response);

            if (response?.data?.data && response.data.data.length > 0) {
                // Transform the response data to match our expected format
                const transformedInterns = response.data.data.map(record => ({
                    id: record._id,
                    name: record.fullName,
                    email: record.email,
                    mentor: record.role || 'Intern',
                    courseName: record.courseName,
                    branchId: record.branchId || record.branch?._id,
                    branchName: record.branchName || record.branch?.branchName,
                    attendanceStatus: record.attendanceStatus,
                    attendanceId: record.attendanceId,
                    checkInTime: record.checkInTime,
                    checkOutTime: record.checkOutTime,
                    totalHours: record.totalHours,
                    remarks: record.remarks
                }));

                // Store full dataset for total counts
                setAllAttendanceRecords(transformedInterns);

                // Calculate total present and absent from full dataset
                const totalPresentCount = transformedInterns.filter(record => record.attendanceStatus === true).length;
                const totalAbsentCount = transformedInterns.filter(record => record.attendanceStatus === false).length;
                setTotalPresent(totalPresentCount);
                setTotalAbsent(totalAbsentCount);

                // Calculate pagination
                const totalRecords = transformedInterns.length;
                const totalPages = Math.ceil(totalRecords / activeLimit) || 1;
                const startIndex = (page - 1) * activeLimit;
                const endIndex = startIndex + activeLimit;
                const paginatedRecords = transformedInterns.slice(startIndex, endIndex);

                setAttendanceRecords(paginatedRecords);
                setTotalRecords(totalRecords);
                setTotalPages(totalPages);
                setCurrentPage(page);

                // Update attendance state with the selected date's data
                const attendanceMap = {};
                paginatedRecords.forEach(record => {
                    attendanceMap[record.id] = record.attendanceStatus;
                });
                setAttendance(attendanceMap);

                // console.log('Filtered interns for display:', paginatedRecords);
            } else {
                // If no attendance data for the selected date, show empty list
                console.log('No attendance data found for date:', date, 'branch:', branchId, 'batch:', activeBatchId);
                setAttendanceRecords([]);
                setAllAttendanceRecords([]);
                setAttendance({});
                setTotalRecords(0);
                setTotalPages(1);
                setCurrentPage(1);
                setTotalPresent(0);
                setTotalAbsent(0);
            }
        } catch (err) {
            console.error('Failed to load attendance for date:', err);
            // On error, show empty list
            setAttendanceRecords([]);
            setAllAttendanceRecords([]);
            setAttendance({});
            setTotalRecords(0);
            setTotalPages(1);
            setCurrentPage(1);
            setTotalPresent(0);
            setTotalAbsent(0);
        } finally {
            setLoading(false);
        }
    };

    // Create daily attendance records for all ongoing interns
    const createDailyAttendance = async () => {
        try {
            setLoading(true);
            if (isMentor) {
                await createDailyAttendanceForAllInterns(
                    null,
                    null,
                    selectedDayCombination || null,
                    selectedTiming || null,
                    selectedDate,
                    selectedBatch || null
                );
                console.log('Daily attendance created successfully for batch:', selectedBatch);
                await fetchAttendanceForDate(selectedDate, null, null, 1, selectedBatch || null, selectedTiming || null, selectedDayCombination || null);
            } else {
                await createDailyAttendanceForAllInterns(
                    selectedBranch || null,
                    null,
                    selectedDayCombination || null,
                    null,
                    selectedDate,
                    selectedBatch || null
                );
                console.log('Daily attendance created successfully');
                await fetchAttendanceForDate(selectedDate, selectedBranch || null, null, 1, selectedBatch || null, null, selectedDayCombination || null); // Refresh attendance for selected date, branch, and batch
            }
        } catch (err) {
            console.error('Failed to create daily attendance:', err);
            setError('Failed to create daily attendance');
        } finally {
            setLoading(false);
        }
    };

    // Update single intern attendance
    const updateAttendance = async (internId, status) => {
        try {
            // You'll need to get the current user ID (markedBy) from your auth context
            const markedBy = "current_user_id"; // Replace with actual user ID

            const response = await updateSingleInternAttendance({
                internId,
                date: selectedDate,
                status,
                markedBy,
                remarks: `Updated via UI - ${status ? 'Present' : 'Absent'}`
            });

            // Update local state after successful backend update
            if (response?.data) {
                // Update the attendance state for the specific intern
                setAttendance(prev => ({
                    ...prev,
                    [internId]: status
                }));

                // Update the full dataset with the new status
                setAllAttendanceRecords(prev =>
                    prev.map(record =>
                        record.id === internId
                            ? { ...record, attendanceStatus: status }
                            : record
                    )
                );

                // Recalculate total present and absent counts
                const updatedRecords = allAttendanceRecords.map(record =>
                    record.id === internId
                        ? { ...record, attendanceStatus: status }
                        : record
                );

                const newTotalPresent = updatedRecords.filter(record => record.attendanceStatus === true).length;
                const newTotalAbsent = updatedRecords.filter(record => record.attendanceStatus === false).length;

                setTotalPresent(newTotalPresent);
                setTotalAbsent(newTotalAbsent);

                // Update the paginated records if the updated record is on the current page
                setAttendanceRecords(prev =>
                    prev.map(record =>
                        record.id === internId
                            ? { ...record, attendanceStatus: status }
                            : record
                    )
                );

                console.log(`Attendance updated for intern ${internId}: ${status ? 'Present' : 'Absent'}`);
            }
        } catch (err) {
            console.error('Failed to update attendance:', err);
            setError('Failed to update attendance');
        }
    };

    // Handle day combination selection
    const handleDayCombinationChange = async (e) => {
        const dayComboId = e.target.value;
        setSelectedDayCombination(dayComboId);
        setCurrentPage(1); // Reset to first page when filter changes

        // Automatically determine corresponding date in current week for the selected day combination
        let targetDateStr = selectedDate;
        if (dayComboId) {
            const selectedCombo = dayCombinations.find(c => c._id === dayComboId);
            const dateInfo = getDateForDayCombinationInCurrentWeek(selectedCombo, new Date());
            if (dateInfo) {
                targetDateStr = dateInfo.dateString;
                setSelectedDate(targetDateStr);
                setCurrentDate(dateInfo.formattedDate);
            }
        }

        if (isMentor) {
            // Fetch batches and timings for the target date
            let currentTimings = mentorTimings;
            try {
                setBatchesLoading(true);
                const response = await getMentorBatchesData(loggedInUserId, targetDateStr);
                const batchesData = response?.data?.batches || response?.data || [];
                const timingsData = response?.data?.timings || [];
                setBatches(batchesData);
                setMentorTimings(timingsData);
                currentTimings = timingsData;
            } catch (err) {
                console.error("Failed to load mentor batches on day combination change:", err);
            } finally {
                setBatchesLoading(false);
            }

            // Filter timings for the new day combination (sorted in ascending order)
            const activeTimings = dayComboId
                ? currentTimings.filter(t => Array.isArray(t.days) && t.days.includes(dayComboId))
                : currentTimings;

            const sortedTimings = [...activeTimings].sort((a, b) => parseTimeSlotToMinutes(a.timeSlot) - parseTimeSlotToMinutes(b.timeSlot));

            // Default select first timing in listed
            const nextTimingId = sortedTimings.length > 0 ? sortedTimings[0]._id : '';
            setSelectedTiming(nextTimingId);

            // Fetch attendance records for the resolved date, day combination, and timing
            await fetchAttendanceForDate(targetDateStr, null, null, 1, null, nextTimingId || null, dayComboId || null);
        } else {
            // Fetch attendance for the resolved date and day combination with existing filters
            await fetchAttendanceForDate(targetDateStr, selectedBranch || null, null, 1, selectedBatch || null, null, dayComboId || null);
        }
    };

    // Load data when component mounts
    useEffect(() => {
        const loadInitialData = async () => {
            try {
                setLoading(true);
                if (isMentor) {
                    await initializeMentorData();
                } else {
                    await Promise.all([
                        fetchBranches(selectedDate),
                        fetchAllBatches(),
                        fetchDayCombinations(selectedDate)
                    ]);
                }
            } catch (err) {
                console.error("Failed to load initial data:", err);
                setError("Failed to load data");
            } finally {
                setLoading(false);
            }
        };

        loadInitialData();
    }, []);

    // Update currentDate when selectedDate changes
    useEffect(() => {
        const [y, m, d] = String(selectedDate).split('-').map(Number);
        const dateObj = (y && m && d) ? new Date(y, m - 1, d) : new Date(selectedDate);
        const formattedDate = dateObj.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
        setCurrentDate(formattedDate);
    }, [selectedDate]);

    const handleToggle = async (studentId) => {
        const newStatus = !attendance[studentId];
        setAttendance(prev => ({
            ...prev,
            [studentId]: newStatus,
        }));

        // Update attendance in backend
        await updateAttendance(studentId, newStatus);
    };

    // Handle branch selection
    const handleBranchChange = async (e) => {
        const branchId = e.target.value;
        setSelectedBranch(branchId);
        setSelectedBatch(''); // Reset batch selection when branch changes
        setCurrentPage(1); // Reset to first page when filter changes

        // Fetch attendance records for the selected branch (batch reset to null)
        await fetchAttendanceForDate(selectedDate, branchId || null, null, 1, null);
    };

    // Handle timing selection (for mentor view)
    const handleTimingChange = async (e) => {
        const timingId = e.target.value;
        setSelectedTiming(timingId);
        setCurrentPage(1); // Reset to first page when filter changes

        // Fetch attendance records for the selected timing
        await fetchAttendanceForDate(selectedDate, null, null, 1, null, timingId || null, selectedDayCombination || null);
    };

    // Handle batch selection
    const handleBatchChange = async (e) => {
        const batchId = e.target.value;
        setSelectedBatch(batchId);
        setCurrentPage(1); // Reset to first page when filter changes

        // Fetch attendance records for the selected batch
        await fetchAttendanceForDate(selectedDate, selectedBranch || null, null, 1, batchId || null);
    };

    // Pagination handlers
    const handlePageChange = async (newPage) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setCurrentPage(newPage);
            if (allAttendanceRecords && allAttendanceRecords.length > 0) {
                const startIndex = (newPage - 1) * itemsPerPage;
                const endIndex = startIndex + itemsPerPage;
                const paginated = allAttendanceRecords.slice(startIndex, endIndex);
                setAttendanceRecords(paginated);

                const attendanceMap = {};
                paginated.forEach(record => {
                    attendanceMap[record.id] = record.attendanceStatus;
                });
                setAttendance(prev => ({ ...prev, ...attendanceMap }));
            } else {
                await fetchAttendanceForDate(
                    selectedDate,
                    isMentor ? null : (selectedBranch || null),
                    null,
                    newPage,
                    selectedBatch || null,
                    isMentor ? selectedTiming : null
                );
            }
        }
    };

    const handleLimitChange = async (newLimit) => {
        setItemsPerPage(newLimit);
        setCurrentPage(1);
        if (allAttendanceRecords && allAttendanceRecords.length > 0) {
            const total = allAttendanceRecords.length;
            const pages = Math.ceil(total / newLimit) || 1;
            setTotalPages(pages);
            const paginated = allAttendanceRecords.slice(0, newLimit);
            setAttendanceRecords(paginated);

            const attendanceMap = {};
            paginated.forEach(record => {
                attendanceMap[record.id] = record.attendanceStatus;
            });
            setAttendance(prev => ({ ...prev, ...attendanceMap }));
        } else {
            await fetchAttendanceForDate(
                selectedDate,
                isMentor ? null : (selectedBranch || null),
                null,
                1,
                selectedBatch || null,
                isMentor ? selectedTiming : null,
                undefined,
                newLimit
            );
        }
    };

    // Total present and absent are now calculated from full dataset in fetchAttendanceForDate

    const todayDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });


    return (
        <div className="px-2 sm:px-4 lg:px-6">
            <ActionBar
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                branches={branches}
                selectedBranch={selectedBranch}
                onBranchChange={handleBranchChange}
                branchesLoading={branchesLoading}
                isMentor={isMentor}
                batches={filteredBatches}
                selectedBatch={selectedBatch}
                onBatchChange={handleBatchChange}
                batchesLoading={batchesLoading}
                timings={filteredTimings}
                selectedTiming={selectedTiming}
                onTimingChange={handleTimingChange}
                dayCombinations={dayCombinations}
                selectedDayCombination={selectedDayCombination}
                onDayCombinationChange={handleDayCombinationChange}
                isStaffWithoutBranchControl={isStaffWithoutBranchControl}
            />

            {/* Create Daily Attendance Button */}
            <div className="mb-4 sm:mb-6 flex justify-end">
                <div className="flex space-x-3">
                    <button
                        onClick={() => setShowConfirmModal(true)}
                        disabled={loading}
                        className={`px-3 sm:px-4 py-2 text-xs sm:text-sm text-white font-semibold rounded-lg ${customOrange} ${customOrangeHover} shadow-md disabled:opacity-50`}
                    >
                        {loading ? 'Creating...' : 'Create Daily Attendance'}
                    </button>
                </div>
            </div>

            {/* Confirmation Modal */}
            {showConfirmModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 px-4">
                    <div className="bg-white rounded-xl shadow-lg w-full max-w-sm p-5 sm:p-6 text-center transform transition-all duration-300 scale-100">
                        <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-orange-100 mb-4">
                            <Zap className="h-6 w-6 text-amber-600" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 mb-2">Create Attendance</h3>
                        <p className="text-sm text-gray-500 mb-6">
                            Are you sure you want to create daily attendance records for the selected date?
                        </p>
                        <div className="flex justify-center flex-col sm:flex-row gap-3">
                            <button
                                onClick={() => setShowConfirmModal(false)}
                                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-semibold rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    setShowConfirmModal(false);
                                    createDailyAttendance();
                                }}
                                className={`px-4 py-2 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors ${customOrange} ${customOrangeHover}`}
                            >
                                Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Loading State */}
            {loading && (
                <div className="flex flex-col items-center justify-center min-h-[300px] p-8 sm:p-12 gap-4">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
                    <span className="text-lg text-gray-600 font-medium">Loading mentor schedule details...</span>
                </div>
            )}

            {/* Error State */}
            {error && (
                <div className="text-center py-6 sm:py-8">
                    <div className="text-xs sm:text-sm text-red-500">{error}</div>
                </div>
            )}

            {/* Content */}
            {!loading && (
                <>
                    {/* Branch Filter Info */}
                    {/* <div className="mb-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                                <span className="text-gray-600 font-medium">Showing:</span>
                                <span className="text-gray-800 font-semibold">
                                    {selectedBranch 
                                        ? branches.find(branch => branch._id === selectedBranch)?.branchName || 'Unknown Branch'
                                        : 'All Branches'
                                    }
                                </span>
                            </div>
                            <div className="text-gray-600 text-sm">
                                {attendanceRecords.length} attendance records
                            </div>
                        </div>
                    </div> */}

                    {/* Status Cards */}
                    <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-4 sm:mb-6 lg:mb-8">
                        <StatusCard label="Total Records" value={totalRecords < 10 ? `0${totalRecords}` : totalRecords} colorClass="#000" />
                        <StatusCard label="Total Present" value={totalPresent < 10 ? `0${totalPresent}` : totalPresent} colorClass="#10B981" />
                        <StatusCard label="Total Absent" value={totalAbsent < 10 ? `0${totalAbsent}` : totalAbsent} colorClass="#EF4444" />
                    </div>

                    {/* No attendance records message */}
                    {attendanceRecords.length === 0 && (
                        <div className="text-center py-6 sm:py-8 bg-yellow-50 border border-yellow-200 rounded-lg px-4">
                            <div className="text-xs sm:text-sm text-yellow-800 font-medium">No attendance records found for the selected date</div>
                            <div className="text-xs sm:text-sm text-yellow-600 mt-1">Try selecting a different date or create daily attendance records</div>
                        </div>
                    )}

                    {/* Attendance Table Section */}
                    <div className="bg-white p-3 sm:p-4 lg:p-6 rounded-lg sm:rounded-xl">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 mb-4 sm:mb-6 border-b border-gray-100 pb-3 sm:pb-4">
                            <h3 className="text-lg sm:text-xl font-bold text-gray-900">Attendance</h3>
                            <div className="flex flex-col sm:flex-row items-start sm:items-center text-gray-600 gap-2 sm:gap-3 w-full sm:w-auto">
                                <span className="text-xs sm:text-sm text-gray-500">Selected Date:</span>
                                <span className="text-xs sm:text-sm font-medium text-gray-800">{currentDate}</span>
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={async (e) => {
                                        const newDate = e.target.value;
                                        if (!newDate) return;
                                        setSelectedDate(newDate);

                                        // Convert the selected date to the display format (DD/MM/YYYY)
                                        const [y, m, d] = newDate.split('-').map(Number);
                                        const dateObj = (y && m && d) ? new Date(y, m - 1, d) : new Date(newDate);
                                        const formattedDate = dateObj.toLocaleDateString('en-GB', {
                                            day: '2-digit',
                                            month: '2-digit',
                                            year: 'numeric'
                                        });
                                        setCurrentDate(formattedDate);

                                        // Automatically determine and select the day combination for the selected date
                                        let currentCombos = dayCombinations;
                                        if (!currentCombos || currentCombos.length === 0) {
                                            try {
                                                const daysRes = await getDaysCombinationsData();
                                                if (daysRes?.data) {
                                                    currentCombos = (daysRes.data?.data || daysRes.data || []).filter(
                                                        c => c.isActive !== false && c.isDeleted !== true
                                                    );
                                                    setDayCombinations(currentCombos);
                                                }
                                            } catch (err) {
                                                console.error("Failed to load day combinations on date change:", err);
                                            }
                                        }

                                        const matchingCombo = findMatchingDayCombination(currentCombos, newDate);
                                        const nextDayComboId = matchingCombo ? matchingCombo._id : '';
                                        setSelectedDayCombination(nextDayComboId);

                                        if (isMentor) {
                                            // Fetch batches and timings for the new date's week
                                            try {
                                                setBatchesLoading(true);
                                                const response = await getMentorBatchesData(loggedInUserId, newDate);
                                                const batchesData = response?.data?.batches || response?.data || [];
                                                const timingsData = response?.data?.timings || [];
                                                setBatches(batchesData);
                                                setMentorTimings(timingsData);

                                                // Find first timing for the newly resolved day combination (sorted in ascending order)
                                                const activeTimings = nextDayComboId
                                                    ? timingsData.filter(t => Array.isArray(t.days) && t.days.includes(nextDayComboId))
                                                    : timingsData;

                                                const sortedTimings = [...activeTimings].sort((a, b) => parseTimeSlotToMinutes(a.timeSlot) - parseTimeSlotToMinutes(b.timeSlot));

                                                const nextTimingId = sortedTimings.length > 0 ? sortedTimings[0]._id : '';
                                                setSelectedTiming(nextTimingId);

                                                // Fetch attendance for the new date with updated day combination and timing
                                                await fetchAttendanceForDate(
                                                    newDate,
                                                    null,
                                                    null,
                                                    1,
                                                    null,
                                                    nextTimingId || null,
                                                    nextDayComboId || null
                                                );
                                            } catch (err) {
                                                console.error("Failed to load mentor batches for new date:", err);
                                            } finally {
                                                setBatchesLoading(false);
                                            }
                                        } else {
                                            // Fetch attendance for the new date with all selected filters and auto-selected day combination
                                            await fetchAttendanceForDate(
                                                newDate,
                                                selectedBranch || null,
                                                null,
                                                1,
                                                selectedBatch || null,
                                                null,
                                                nextDayComboId || null
                                            );
                                        }
                                    }}
                                    className="w-full sm:w-auto px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500"
                                />
                            </div>
                        </div>

                        {/* Desktop Table View */}
                        <div className="hidden md:block overflow-x-auto">
                            {/* Table Header */}
                            <div className="grid grid-cols-6 pb-3 border-b-2 border-gray-200 font-semibold text-gray-700 text-xs sm:text-sm sticky top-0 bg-white">
                                <div className="pl-2 sm:pl-4">Intern Name</div>
                                <div>Email</div>
                                <div className="pr-2">Course</div>
                                <div className="text-center">Status</div>
                                <div className="text-center">Mentor Card</div>
                                <div className="text-right pr-2 sm:pr-4">Actions</div>
                            </div>

                            {/* Table Body */}
                            <div className="divide-y divide-gray-50">
                                {attendanceRecords.map((attendanceRecord) => (
                                    <AttendanceRow
                                        key={attendanceRecord.id}
                                        attendance={attendanceRecord}
                                        isPresent={attendance[attendanceRecord.id]}
                                        onToggle={() => handleToggle(attendanceRecord.id)}
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Mobile Card View */}
                        <div className="md:hidden space-y-3">
                            {attendanceRecords.map((attendanceRecord) => (
                                <div key={attendanceRecord.id} className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                                    <div className="flex items-start justify-between mb-2">
                                        <div className="flex-1 min-w-0">
                                            <div className="text-sm font-medium text-gray-900 truncate">{attendanceRecord.name}</div>
                                            <div className="text-xs text-gray-500 truncate">{attendanceRecord.email || 'N/A'}</div>
                                        </div>
                                        {attendanceRecord.attendanceStatus === null ? (
                                            <span className="px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 ml-2 bg-gray-100 text-gray-800 border border-gray-200">
                                                Not Created
                                            </span>
                                        ) : (
                                            <span className={`px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 ml-2 ${attendanceRecord.attendanceStatus
                                                ? 'bg-green-100 text-green-800'
                                                : 'bg-red-100 text-red-800'
                                                }`}>
                                                {attendanceRecord.attendanceStatus ? 'Present' : 'Absent'}
                                            </span>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-1 gap-2 text-xs text-gray-600 mb-3">
                                        <div>
                                            <span className="font-medium">Course:</span> {attendanceRecord.courseName || 'N/A'}
                                        </div>
                                        <div>
                                            <span className="font-medium">Mentor Card:</span> <Link to={`/menor-card?internId=${attendanceRecord.id}`} className="text-orange-600 hover:text-orange-800 underline">View Card</Link>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                                        <span className="text-xs text-gray-600">Toggle Status:</span>
                                        <AttendanceToggle
                                            isPresent={attendance[attendanceRecord.id]}
                                            onToggle={() => handleToggle(attendanceRecord.id)}
                                            disabled={attendanceRecord.attendanceStatus === null}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Pagination Controls */}
                        {(totalRecords > 0 || totalPages > 1) && (
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 px-4 py-3 bg-white border-t border-gray-200">
                                <div className="flex items-center text-xs sm:text-sm text-gray-700 text-center sm:text-left">
                                    <span>
                                        Showing {totalRecords === 0 ? 0 : ((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, totalRecords)} of {totalRecords} results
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
                                                    itemsPerPage === size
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
                                        onClick={() => handlePageChange(currentPage - 1)}
                                        disabled={currentPage <= 1 || loading}
                                        className={`w-28 py-2 text-sm font-medium rounded-md border transition-colors duration-200 flex items-center justify-center ${
                                            currentPage > 1 && !loading
                                                ? 'text-gray-700 bg-white border-gray-300 hover:bg-gray-50 cursor-pointer'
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
                                        <span className="text-sm text-gray-600 whitespace-nowrap">
                                            Page {currentPage} of {totalPages}
                                        </span>
                                    </div>

                                    {/* Next Button */}
                                    <button
                                        onClick={() => handlePageChange(currentPage + 1)}
                                        disabled={currentPage >= totalPages || loading}
                                        className={`w-28 py-2 text-sm font-medium rounded-md border transition-colors duration-200 flex items-center justify-center ${
                                            currentPage < totalPages && !loading
                                                ? 'text-gray-700 bg-white border-gray-300 hover:bg-gray-50 cursor-pointer'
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

                        {/* Save Button */}
                        {/* <div className="mt-8 flex justify-end">
                    <button className={`px-8 py-3 text-white font-semibold rounded-lg ${customOrange} ${customOrangeHover} shadow-md`}>
                        Save
                    </button>
                </div> */}
                    </div>
                </>
            )}
        </div>
    );
};



export const StudentAttendance = () => {
    // State to manage active sidebar menu item
    const [activeMenu, setActiveMenu] = useState('Attendance:Student Attendance');
    const [activeTab, setActiveTab] = useState('Student Attendance');

    return (
        <div >

            <Navbar headData={headData} activeTab={activeTab} />

            <main className="flex-1 overflow-y-auto">
                {activeTab === 'Student Attendance' ? <AttendanceContent activeTab={activeTab} setActiveTab={setActiveTab} /> : <Report activeTab={activeTab} setActiveTab={setActiveTab} />}
            </main>
            {/* </div> */}
        </div>
    )
}

// export default studentAttendance
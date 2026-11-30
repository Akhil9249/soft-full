import React, { useState, useEffect } from 'react';
import { Navbar } from '../../../components/user/UserNavBar';
import UserService from '../../../services/user-api-service/UserService';

const InternsMenorCard = () => {
    const { getMyMentorCardData } = UserService();

    const [internDetails, setInternDetails] = useState(null);
    const [mentorCards, setMentorCards] = useState([]);
    const [loading, setLoading] = useState(true);

    const [stats, setStats] = useState({
        totalCards: 0,
        testsConducted: 0,
        avgTestScore: 0
    });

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
        setLoading(true);
        try {
            const response = await getMyMentorCardData();
            const cards = response.data?.cards || [];
            const intern = response.data?.intern || null;

            // Sort ascending by date (orderly by date: earliest date first)
            const sortedCards = [...cards].sort((a, b) => {
                const dateA = new Date(a.startDate || a.createdAt || 0).getTime();
                const dateB = new Date(b.startDate || b.createdAt || 0).getTime();
                if (dateA !== dateB) return dateA - dateB;
                return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
            });

            setInternDetails(intern);
            setMentorCards(sortedCards);
            calculateStats(sortedCards);
        } catch (error) {
            console.error("Error fetching mentor card data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchInternAndCards();
    }, []);

    return (
        <div className="px-2">
            <Navbar headData="My Mentor Card" activeTab="My Card" />
            <div className="min-h-screen bg-gray-50/50 text-gray-700 p-1 sm:p-6 font-sans rounded-2xl space-y-4 sm:space-y-6 mb-6">
                {/* Header Section */}
                <div className="bg-white rounded-2xl p-4 sm:p-6 border border-gray-100 shadow-sm flex items-center justify-between">
                    <div className="flex items-center gap-3.5 sm:gap-6 min-w-0">
                        <div className="w-14 h-14 sm:w-20 sm:h-20 shrink-0 aspect-square bg-orange-100 text-orange-500 rounded-2xl flex items-center justify-center text-xl sm:text-3xl font-bold shadow-sm">
                            {internDetails?.fullName
                                ? internDetails.fullName.split(' ').map(n => n[0]).join('').toUpperCase()
                                : '...'}
                        </div>
                        <div className="min-w-0 flex-1">
                            <h1 className="text-xl sm:text-3xl font-bold text-gray-900 mb-1.5 sm:mb-2.5 truncate">{internDetails?.fullName || 'Loading...'}</h1>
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
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mb-6">
                    <StatCard title="TOTAL CARDS" value={stats.totalCards} color="border-orange-500" />
                    <StatCard title="TESTS CONDUCTED" value={stats.testsConducted} color="border-amber-500" />
                    <StatCard title="AVG TEST SCORE" value={stats.avgTestScore} total="100" color="border-orange-500" />
                </div>

                {/* Mentor Cards Section */}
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
                                </tr>
                            </thead>
                            <tbody className="text-sm">
                                {loading ? (
                                    <tr>
                                        <td colSpan="7" className="p-10 text-center text-gray-500">Loading your mentor card details...</td>
                                    </tr>
                                ) : mentorCards.length > 0 ? (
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
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="7" className="p-10 text-center text-gray-500">No mentor card details are currently available for you.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Mobile Card View (Below md) */}
                <div className="block md:hidden space-y-3.5">
                    {loading ? (
                        <div className="bg-white rounded-2xl p-6 text-center text-gray-500 border border-gray-150 shadow-xs">
                            Loading your mentor card details...
                        </div>
                    ) : mentorCards.length > 0 ? (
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
                            </div>
                        ))
                    ) : (
                        <div className="bg-white rounded-2xl p-6 text-center text-gray-500 border border-gray-150 shadow-xs">
                            No mentor card details are currently available for you.
                        </div>
                    )}
                </div>
            </div>
        </div>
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

export default InternsMenorCard;

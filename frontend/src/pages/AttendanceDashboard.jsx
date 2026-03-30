import { useState, useEffect } from 'react';
import { attendanceAPI } from '../services/api';

export default function AttendanceDashboard() {
    const [attendanceLogs, setAttendanceLogs] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [filter, setFilter] = useState({
        userId: '',
        dateFrom: '',
        dateTo: '',
    });

    useEffect(() => {
        fetchAttendance();
    }, []);

    const fetchAttendance = async (userId = null, dateFrom = null, dateTo = null) => {
        setIsLoading(true);
        try {
            const response = await attendanceAPI.getAttendance(userId, dateFrom, dateTo);
            setAttendanceLogs(response.data);
        } catch (error) {
            console.error('Error fetching attendance:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilter((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleApplyFilter = (e) => {
        e.preventDefault();
        fetchAttendance(
            filter.userId || null,
            filter.dateFrom || null,
            filter.dateTo || null
        );
    };

    const handleResetFilter = () => {
        setFilter({ userId: '', dateFrom: '', dateTo: '' });
        fetchAttendance();
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleString('en-US', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });
    };

    return (
        <div className="page">
            <h1 className="page-title">📊 Attendance Dashboard</h1>
            <p className="page-subtitle">View and manage attendance records</p>

            <div className="bg-white p-6 rounded-lg shadow-md mb-8">
                <form onSubmit={handleApplyFilter} className="bg-transparent p-0 shadow-none">
                    <div className="grid md:grid-cols-3 gap-4 mb-4">
                        <input
                            type="number"
                            name="userId"
                            placeholder="Filter by User ID"
                            value={filter.userId}
                            onChange={handleFilterChange}
                            className="form-input"
                        />
                        <input
                            type="date"
                            name="dateFrom"
                            value={filter.dateFrom}
                            onChange={handleFilterChange}
                            className="form-input"
                        />
                        <input
                            type="date"
                            name="dateTo"
                            value={filter.dateTo}
                            onChange={handleFilterChange}
                            className="form-input"
                        />
                    </div>
                    <div className="flex gap-3">
                        <button type="submit" className="btn btn-primary">
                            🔎 Apply Filter
                        </button>
                        <button
                            type="button"
                            onClick={handleResetFilter}
                            className="btn btn-secondary"
                        >
                            ↺ Reset
                        </button>
                    </div>
                </form>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-8">
                <div className="card text-center">
                    <h3 className="text-gray-600 text-sm font-semibold uppercase mb-2">Total Records</h3>
                    <p className="text-3xl font-bold text-secondary">{attendanceLogs.length}</p>
                </div>
                <div className="card text-center">
                    <h3 className="text-gray-600 text-sm font-semibold uppercase mb-2">Unique Users</h3>
                    <p className="text-3xl font-bold text-secondary">
                        {new Set(attendanceLogs.map((log) => log.user_id)).size}
                    </p>
                </div>
                <div className="card text-center">
                    <h3 className="text-gray-600 text-sm font-semibold uppercase mb-2">Avg Confidence</h3>
                    <p className="text-3xl font-bold text-secondary">
                        {attendanceLogs.length > 0
                            ? (
                                (attendanceLogs.reduce((sum, log) => sum + log.confidence, 0) /
                                    attendanceLogs.length) *
                                100
                            ).toFixed(1)
                            : '0'}
                        %
                    </p>
                </div>
            </div>

            {isLoading ? (
                <div className="spinner">Loading attendance records...</div>
            ) : attendanceLogs.length === 0 ? (
                <div className="card text-center py-12 text-gray-600">
                    <p className="text-lg">No attendance records found</p>
                </div>
            ) : (
                <div className="table-wrapper">
                    <table className="w-full">
                        <thead>
                            <tr>
                                <th className="table-cell">#</th>
                                <th className="table-cell">User Name</th>
                                <th className="table-cell">User ID</th>
                                <th className="table-cell">Detected Time</th>
                                <th className="table-cell">Confidence</th>
                            </tr>
                        </thead>
                        <tbody>
                            {attendanceLogs.map((log, index) => (
                                <tr key={log.id}>
                                    <td className="table-cell">{index + 1}</td>
                                    <td className="table-cell">{log.user_name}</td>
                                    <td className="table-cell">{log.user_id}</td>
                                    <td className="table-cell">{formatDate(log.detected_time)}</td>
                                    <td className="table-cell">
                                        <span className="confidence-badge bg-secondary text-white px-3 py-1 rounded-full font-bold">
                                            {(log.confidence * 100).toFixed(1)}%
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

import { useState, useEffect } from 'react';
import { classAPI, reportAPI } from '../services/api';

export default function ReportPage() {
    const [classes, setClasses] = useState([]);
    const [selectedClassId, setSelectedClassId] = useState('');
    const [reportData, setReportData] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [filterData, setFilterData] = useState({
        date_from: '',
        date_to: ''
    });

    useEffect(() => {
        fetchClasses();
    }, []);

    const fetchClasses = async () => {
        try {
            const response = await classAPI.listClasses();
            setClasses(response.data);
        } catch (error) {
            setMessage(`❌ Error fetching classes: ${error.message}`);
        }
    };

    const fetchReport = async () => {
        if (!selectedClassId) {
            setMessage('❌ Please select a class');
            return;
        }

        setIsLoading(true);
        try {
            const response = await reportAPI.getAttendanceReport(selectedClassId, filterData.date_from, filterData.date_to);
            setReportData(response.data);
            if (response.data.length === 0) {
                setMessage('⚠️ No attendance records found for the selected filters');
            } else {
                setMessage('');
            }
        } catch (error) {
            setMessage(`❌ Error: ${error.response?.data?.detail || error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleExportExcel = async () => {
        if (!selectedClassId) {
            setMessage('❌ Please select a class');
            return;
        }

        setIsLoading(true);
        try {
            const response = await reportAPI.exportExcel(selectedClassId, filterData.date_from, filterData.date_to);

            // Create blob from response (already a blob from responseType)
            const blob = response.data;

            // Create download link
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `attendance_report_${selectedClassId}_${new Date().toISOString().split('T')[0]}.xlsx`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            setMessage('✅ Excel report downloaded successfully');
        } catch (error) {
            setMessage(`❌ Error exporting: ${error.response?.data?.detail || error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilterData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'present':
                return '#4caf50';
            case 'late':
                return '#ff9800';
            case 'absent':
                return '#f44336';
            default:
                return '#999';
        }
    };

    const getStatusLabel = (status) => {
        const labels = {
            'present': '✅ Present',
            'late': '⏱️ Late',
            'absent': '❌ Absent'
        };
        return labels[status] || status;
    };

    const formatTime = (timeString) => {
        // Convert "01:53:17.011934" to "01:53:17"
        if (!timeString) return '-';
        return timeString.split('.')[0];
    };

    return (
        <div>
            <section className="panel">
                <h2>Attendance Reports (Admin)</h2>
                <p>View and export attendance records</p>
            </section>

            {message && (
                <div className={`flash ${message.startsWith('✅') ? 'success' : message.startsWith('⚠️') ? 'warning' : 'error'}`}>
                    {message}
                </div>
            )}

            <section className="panel">
                <h3>Filter Reports</h3>
                <div className="form-grid">
                    <div>
                        <label>Class Name</label>
                        <select
                            value={selectedClassId}
                            onChange={(e) => setSelectedClassId(e.target.value)}
                        >
                            <option value="">-- Select a class --</option>
                            {classes.map(cls => (
                                <option key={cls.id} value={cls.id}>
                                    {cls.class_name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label>From Date</label>
                        <input
                            type="date"
                            name="date_from"
                            value={filterData.date_from}
                            onChange={handleFilterChange}
                        />
                    </div>
                    <div>
                        <label>To Date</label>
                        <input
                            type="date"
                            name="date_to"
                            value={filterData.date_to}
                            onChange={handleFilterChange}
                        />
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                    <button onClick={fetchReport} disabled={isLoading}>
                        {isLoading ? 'Loading...' : '🔍 Show Report'}
                    </button>
                    <button
                        onClick={handleExportExcel}
                        disabled={isLoading || reportData.length === 0}
                        style={{ background: '#2e8b57' }}
                    >
                        📥 Export to Excel
                    </button>
                </div>
            </section>

            {reportData.length > 0 && (
                <section className="panel">
                    <h3>Attendance Records ({reportData.length})</h3>
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Roll No.</th>
                                    <th>Name</th>
                                    <th>Date</th>
                                    <th>Time</th>
                                    <th>Status</th>
                                    <th>Confidence</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.map((record, index) => (
                                    <tr key={record.id}>
                                        <td>{index + 1}</td>
                                        <td>{record.students?.student_id || '-'}</td>
                                        <td>{record.students?.student_name || '-'}</td>
                                        <td>{new Date(record.check_date).toLocaleDateString()}</td>
                                        <td>{formatTime(record.check_in_time)}</td>
                                        <td>
                                            <span
                                                style={{
                                                    color: getStatusColor(record.status),
                                                    fontWeight: 'bold'
                                                }}
                                            >
                                                {getStatusLabel(record.status)}
                                            </span>
                                        </td>
                                        <td>{(record.confidence * 100).toFixed(2)}%</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div style={{ marginTop: '1.5rem', padding: '1rem', background: '#f0f5ff', borderRadius: '4px' }}>
                        <h4>Summary</h4>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#4caf50' }}>
                                    {reportData.filter(r => r.status === 'present').length}
                                </div>
                                <div style={{ fontSize: '0.9rem', color: '#507083' }}>Present</div>
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#ff9800' }}>
                                    {reportData.filter(r => r.status === 'late').length}
                                </div>
                                <div style={{ fontSize: '0.9rem', color: '#507083' }}>Late</div>
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#f44336' }}>
                                    {reportData.filter(r => r.status === 'absent').length}
                                </div>
                                <div style={{ fontSize: '0.9rem', color: '#507083' }}>Absent</div>
                            </div>
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
}

export default function MatchResults({ results, isLoading }) {
    if (isLoading) {
        return (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#507083' }}>
                <p>🔄 Processing face recognition...</p>
            </div>
        );
    }

    if (!results) {
        return null;
    }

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

    // Single match result (for attendance checking)
    if (results.student_id) {
        return (
            <div style={{
                background: '#f0f5ff',
                border: `3px solid ${getStatusColor(results.status)}`,
                borderRadius: '4px',
                padding: '2rem',
                textAlign: 'center',
                marginTop: '1.5rem'
            }}>
                <h3 style={{ color: '#1976a2', marginBottom: '0.5rem' }}>Attendance Marked ✓</h3>
                <div style={{ fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '1rem' }}>
                    {results.student_name} ({results.student_id})
                </div>
                <div style={{
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                    color: getStatusColor(results.status),
                    marginBottom: '0.5rem'
                }}>
                    {getStatusLabel(results.status)}
                </div>
                <div style={{ color: '#507083', marginBottom: '0.5rem' }}>
                    Class: {results.class_name}
                </div>
                <div style={{ color: '#507083', marginBottom: '0.5rem' }}>
                    Time: {results.check_in_time}
                </div>
                <div style={{ color: '#507083' }}>
                    Confidence: {(results.confidence * 100).toFixed(2)}%
                </div>
            </div>
        );
    }

    // Multiple matches (for enrollment verification)
    if (Array.isArray(results)) {
        return (
            <div style={{ marginTop: '1.5rem' }}>
                <h3 style={{ color: '#1976a2', marginBottom: '1rem' }}>Matches Found ({results.length})</h3>
                {results.map((match, index) => (
                    <div
                        key={index}
                        style={{
                            background: '#f0f5ff',
                            border: '1px solid #d6e7ef',
                            borderRadius: '4px',
                            padding: '1rem',
                            marginBottom: '0.8rem'
                        }}
                    >
                        <div style={{ fontWeight: 'bold', color: '#1976a2' }}>
                            {match.user_name || match.student_name}
                        </div>
                        <div style={{ color: '#507083', fontSize: '0.9rem' }}>
                            Confidence: {(match.distance * 100).toFixed(2)}%
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return null;
}

import { useState, useEffect } from 'react';
import { classAPI, scheduleAPI } from '../services/api';

export default function SchedulePage() {
    const [classes, setClasses] = useState([]);
    const [selectedClassId, setSelectedClassId] = useState('');
    const [schedule, setSchedule] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [formData, setFormData] = useState({
        start_time: '06:00',
        close_time: '18:00',
        present_until_min: 5,
        late_until_min: 30
    });

    useEffect(() => {
        fetchClasses();
    }, []);

    useEffect(() => {
        if (selectedClassId) {
            fetchSchedule();
        }
    }, [selectedClassId]);

    const fetchClasses = async () => {
        try {
            const response = await classAPI.listClasses();
            setClasses(response.data);
        } catch (error) {
            setMessage(`❌ Error fetching classes: ${error.message}`);
        }
    };

    const fetchSchedule = async () => {
        setIsLoading(true);
        try {
            const response = await scheduleAPI.getScheduleByClass(selectedClassId);
            if (response.data) {
                setSchedule(response.data);
                setFormData({
                    start_time: response.data.start_time || '06:00',
                    close_time: response.data.close_time || '18:00',
                    present_until_min: response.data.present_until_min || 5,
                    late_until_min: response.data.late_until_min || 30
                });
            } else {
                setSchedule(null);
            }
        } catch (error) {
            console.log('No schedule found for this class');
            setSchedule(null);
        } finally {
            setIsLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: name.includes('min') ? parseInt(value) : value
        }));
    };

    const handleSaveSchedule = async (e) => {
        e.preventDefault();

        if (!selectedClassId) {
            setMessage('❌ Please select a class');
            return;
        }

        setIsLoading(true);
        try {
            // Convert time format from HH:MM to HH:MM:SS
            const payload = {
                class_id: parseInt(selectedClassId),
                start_time: formData.start_time.length === 5 ? `${formData.start_time}:00` : formData.start_time,
                close_time: formData.close_time.length === 5 ? `${formData.close_time}:00` : formData.close_time,
                present_until_min: parseInt(formData.present_until_min),
                late_until_min: parseInt(formData.late_until_min)
            };

            await scheduleAPI.saveSchedule(payload);
            setMessage('✅ Schedule saved successfully');
            fetchSchedule();
        } catch (error) {
            setMessage(`❌ Error: ${error.response?.data?.detail || error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div>
            <section className="panel">
                <h2>Class Schedules (Admin)</h2>
                <p>Set attendance times and grace periods for each class</p>
            </section>

            {message && (
                <div className={`flash ${message.startsWith('✅') ? 'success' : 'error'}`}>
                    {message}
                </div>
            )}

            <section className="panel">
                <h3>Select Class</h3>
                <div className="form-grid">
                    <div>
                        <label>Class Name</label>
                        <select
                            value={selectedClassId}
                            onChange={(e) => setSelectedClassId(e.target.value)}
                            disabled={isLoading}
                        >
                            <option value="">-- Select a class --</option>
                            {classes.map(cls => (
                                <option key={cls.id} value={cls.id}>
                                    {cls.class_name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </section>

            {selectedClassId && (
                <section className="panel">
                    <h3>Schedule Settings {schedule ? '(Existing)' : '(New)'}</h3>
                    <form onSubmit={handleSaveSchedule}>
                        <div className="form-grid">
                            <div>
                                <label>Class Start Time</label>
                                <input
                                    type="time"
                                    name="start_time"
                                    value={formData.start_time}
                                    onChange={handleInputChange}
                                />
                                <small>When the class starts (HH:MM in 24-hour format)</small>
                            </div>
                            <div>
                                <label>Class Close Time</label>
                                <input
                                    type="time"
                                    name="close_time"
                                    value={formData.close_time}
                                    onChange={handleInputChange}
                                />
                                <small>When the class ends</small>
                            </div>
                            <div>
                                <label>Grace Period (Minutes)</label>
                                <input
                                    type="number"
                                    name="present_until_min"
                                    value={formData.present_until_min}
                                    onChange={handleInputChange}
                                    min="0"
                                />
                                <small>Students marked "Present" within this time</small>
                            </div>
                            <div>
                                <label>Late Period (Minutes)</label>
                                <input
                                    type="number"
                                    name="late_until_min"
                                    value={formData.late_until_min}
                                    onChange={handleInputChange}
                                    min="0"
                                />
                                <small>Students marked "Late" within this time (after grace period)</small>
                            </div>
                        </div>
                        <button type="submit" disabled={isLoading}>
                            {isLoading ? 'Saving...' : '💾 Save Schedule'}
                        </button>
                    </form>

                    <div style={{ marginTop: '2rem', padding: '1rem', background: '#f0f5ff', borderRadius: '4px' }}>
                        <h4>Summary for {classes.find(c => c.id === selectedClassId)?.class_name}</h4>
                        <ul style={{ margin: '0.5rem 0', paddingLeft: '1.5rem' }}>
                            <li>Start: {formData.start_time}</li>
                            <li>End: {formData.close_time}</li>
                            <li>✅ Present: Within {formData.present_until_min} min</li>
                            <li>⏱️ Late: {formData.present_until_min + 1} to {formData.late_until_min} min</li>
                            <li>❌ Absent: After {formData.late_until_min} min</li>
                        </ul>
                    </div>
                </section>
            )}
        </div>
    );
}

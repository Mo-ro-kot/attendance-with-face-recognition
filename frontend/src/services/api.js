import axios from 'axios';

// Use relative path so it works with any domain (localhost, ngrok, etc.)
const API_BASE_URL = '/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// User Management
export const userAPI = {
    listUsers: () => api.get('/users'),
    getUser: (userId) => api.get(`/users/${userId}`),
    updateUser: (userId, userData) => api.put(`/users/${userId}`, userData),
    deleteUser: (userId) => api.delete(`/users/${userId}`),
};

// Enrollment
export const enrollmentAPI = {
    enrollUser: (formData) => {
        const config = {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        };
        return api.post('/enroll', formData, config);
    },
};

// Recognition
export const recognitionAPI = {
    recognizeImage: (imageFile) => {
        const formData = new FormData();
        formData.append('image_file', imageFile);
        const config = {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        };
        return api.post('/recognize/image', formData, config);
    },
    recognizeFrame: (imageFile) => {
        const formData = new FormData();
        formData.append('image_file', imageFile);
        const config = {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        };
        return api.post('/recognize/video', formData, config);
    },
};

// Attendance
export const attendanceAPI = {
    logAttendance: (userId, confidence, imagePath) => {
        return api.post('/attendance', {
            user_id: userId,
            confidence: confidence,
            image_path: imagePath,
        });
    },
    getAttendance: (userId = null, dateFrom = null, dateTo = null) => {
        const params = {};
        if (userId) params.user_id = userId;
        if (dateFrom) params.date_from = dateFrom;
        if (dateTo) params.date_to = dateTo;
        return api.get('/attendance', { params });
    },
};

// Classes
export const classAPI = {
    listClasses: () => api.get('/classes'),
    createClass: (className) => api.post('/classes', { class_name: className }),
    deleteClass: (classId) => api.delete(`/classes/${classId}`),
};

// Schedules
export const scheduleAPI = {
    listSchedules: (classId = null) => {
        const params = {};
        if (classId) params.class_id = classId;
        return api.get('/schedules', { params });
    },
    getSchedule: (classId) => api.get(`/schedules/${classId}`),
    saveSchedule: (scheduleData) => api.post('/schedules', scheduleData),
};

// Students
export const studentAPI = {
    listStudents: (classId = null) => {
        const params = {};
        if (classId) params.class_id = classId;
        return api.get('/students', { params });
    },
    createStudent: (formData) => {
        const config = {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        };
        return api.post('/students', formData, config);
    },
    deleteStudent: (studentId) => api.delete(`/students/${studentId}`),
};

// Reports & Dashboard
export const reportAPI = {
    getDashboardStats: () => api.get('/dashboard/stats'),
    getAttendanceReport: (classId = null, dateFrom = null, dateTo = null) => {
        const params = {};
        if (classId) params.class_id = classId;
        if (dateFrom) params.date_from = dateFrom;
        if (dateTo) params.date_to = dateTo;
        return api.get('/reports/attendance', { params });
    },
    exportExcel: (classId = null, dateFrom = null, dateTo = null) => {
        const params = {};
        if (classId) params.class_id = classId;
        if (dateFrom) params.date_from = dateFrom;
        if (dateTo) params.date_to = dateTo;
        return api.post('/reports/export-excel', {}, { params, responseType: 'blob' });
    },
};

export default api;

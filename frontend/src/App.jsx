import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import AttendanceCheckPage from './pages/AttendanceCheckPage';
import ClassesPage from './pages/ClassesPage';
import SchedulePage from './pages/SchedulePage';
import StudentsPage from './pages/StudentsPage';
import ReportPage from './pages/ReportPage';
import './App.css';

function App() {
  return (
    <Router>
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#f4f9ff' }}>
        <header className="topbar">
          <div className="container topbar-inner">
            <div>
              <h1 className="brand">Class Attendance Manager</h1>
              <p className="sub">Manage classes, students, and attendance with face recognition</p>
            </div>
            <nav className="menu">
              <Link to="/">🏠 Home</Link>
              <Link to="/attendance">📋 Check Attendance</Link>
              <Link to="/classes">📚 Classes</Link>
              <Link to="/schedules">⏰ Schedules</Link>
              <Link to="/students">👥 Students</Link>
              <Link to="/reports">📋 Reports</Link>
            </nav>
          </div>
        </header>

        <main style={{ flex: 1 }}>
          <div className="container page">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/attendance" element={<AttendanceCheckPage />} />
              <Route path="/classes" element={<ClassesPage />} />
              <Route path="/schedules" element={<SchedulePage />} />
              <Route path="/students" element={<StudentsPage />} />
              <Route path="/reports" element={<ReportPage />} />
            </Routes>
          </div>
        </main>

        <footer style={{ textAlign: 'center', padding: '2rem 0', borderTop: '1px solid #d6e7ef', marginTop: '2rem', color: '#4f6978' }}>
          <p>Face Recognition System © 2024 | Real-time Face Recognition with ArcFace</p>
        </footer>
      </div>
    </Router>
  );
}

function HomePage() {
  return (
    <div>
      <section className="panel" style={{ textAlign: 'center' }}>
        <h2>� Class Attendance Manager</h2>
        <p style={{ fontSize: '1.1rem', color: '#507083' }}>Manage classes, students, schedules, and attendance records</p>
      </section>

      <section style={{ marginBottom: '2rem' }}>
        <h3 style={{ textAlign: 'center', marginBottom: '1.5rem', color: '#1976a2' }}>Daily Use</h3>
        <div className="stats-grid" style={{ marginBottom: '2rem' }}>
          <div className="stat" style={{ textAlign: 'center', background: '#e8f5e9', borderLeft: '4px solid #4caf50' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📊</div>
            <h3>Check Attendance</h3>
            <p style={{ color: '#507083', marginBottom: '0.8rem' }}>Mark student attendance using face recognition</p>
            <Link to="/attendance" className="btn-link" style={{ fontSize: '0.85rem' }}>Check Attendance →</Link>
          </div>
        </div>
      </section>

      <section style={{ marginBottom: '2rem' }}>
        <h3 style={{ textAlign: 'center', marginBottom: '1.5rem', color: '#1976a2' }}>Class Management</h3>
        <div className="stats-grid" style={{ marginBottom: '2rem' }}>
          <div className="stat" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📚</div>
            <h3>Classes</h3>
            <p style={{ color: '#507083', marginBottom: '0.8rem' }}>Create and manage class groups</p>
            <Link to="/classes" className="btn-link" style={{ fontSize: '0.85rem' }}>Manage Classes →</Link>
          </div>

          <div className="stat" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>👥</div>
            <h3>Students</h3>
            <p style={{ color: '#507083', marginBottom: '0.8rem' }}>Register students and upload face images</p>
            <Link to="/students" className="btn-link" style={{ fontSize: '0.85rem' }}>Register Students →</Link>
          </div>

          <div className="stat" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>⏰</div>
            <h3>Schedules</h3>
            <p style={{ color: '#507083', marginBottom: '0.8rem' }}>Set attendance times and grace periods</p>
            <Link to="/schedules" className="btn-link" style={{ fontSize: '0.85rem' }}>Set Schedules →</Link>
          </div>

          <div className="stat" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📋</div>
            <h3>Reports</h3>
            <p style={{ color: '#507083', marginBottom: '0.8rem' }}>View and export attendance records</p>
            <Link to="/reports" className="btn-link" style={{ fontSize: '0.85rem' }}>View Reports →</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default App;

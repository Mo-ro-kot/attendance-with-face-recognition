import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import EnrollmentPage from './pages/EnrollmentPage';
import RecognitionPage from './pages/RecognitionPage';
import AttendanceDashboard from './pages/AttendanceDashboard';
import UserManagement from './pages/UserManagement';
import './App.css';

function App() {
  return (
    <Router>
      <div className="flex flex-col min-h-screen bg-gray-100">
        <nav className="sticky top-0 z-100 bg-gradient-to-r from-primary to-slate-700 text-white shadow-lg p-4">
          <div className="max-w-6xl mx-auto px-5 flex justify-between items-center">
            <Link to="/" className="flex items-center gap-2 text-xl font-bold hover:opacity-90 transition">
              <span className="text-2xl">🔍</span>
              Face Recognition System
            </Link>
            <ul className="flex list-none gap-8">
              <li><Link to="/" className="text-white font-semibold px-3 py-2 rounded-lg hover:bg-white hover:bg-opacity-10 transition">🏠 Home</Link></li>
              <li><Link to="/enrollment" className="text-white font-semibold px-3 py-2 rounded-lg hover:bg-white hover:bg-opacity-10 transition">👤 Enrollment</Link></li>
              <li><Link to="/recognition" className="text-white font-semibold px-3 py-2 rounded-lg hover:bg-white hover:bg-opacity-10 transition">🔍 Recognition</Link></li>
              <li><Link to="/attendance" className="text-white font-semibold px-3 py-2 rounded-lg hover:bg-white hover:bg-opacity-10 transition">📊 Attendance</Link></li>
              <li><Link to="/users" className="text-white font-semibold px-3 py-2 rounded-lg hover:bg-white hover:bg-opacity-10 transition">👥 Users</Link></li>
            </ul>
          </div>
        </nav>

        <main className="flex-1 max-w-6xl w-full mx-auto px-5 py-8">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/enrollment" element={<EnrollmentPage />} />
            <Route path="/recognition" element={<RecognitionPage />} />
            <Route path="/attendance" element={<AttendanceDashboard />} />
            <Route path="/users" element={<UserManagement />} />
          </Routes>
        </main>

        <footer className="bg-primary text-white text-center py-8 mt-12 border-t-2 border-gray-400">
          <p>Face Recognition System © 2024 | Real-time Face Recognition with ArcFace</p>
        </footer>
      </div>
    </Router>
  );
}

function HomePage() {
  return (
    <div className="page">
      <div className="text-center">
        <h1 className="page-title text-4xl md:text-5xl font-bold text-primary mb-4">🔍 Face Recognition System</h1>
        <p className="page-subtitle text-xl text-gray-600 mb-12">Advanced real-time face detection and identification</p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <div className="card text-center hover:-translate-y-1">
            <div className="text-5xl mb-4">👤</div>
            <h3 className="text-xl font-bold text-primary mb-3">User Enrollment</h3>
            <p className="text-gray-600 mb-4">Register new users with their facial data for the system</p>
            <Link to="/enrollment" className="btn btn-primary">Start Enrollment →</Link>
          </div>

          <div className="card text-center hover:-translate-y-1">
            <div className="text-5xl mb-4">🔍</div>
            <h3 className="text-xl font-bold text-primary mb-3">Real-time Recognition</h3>
            <p className="text-gray-600 mb-4">Identify faces from camera feed or uploaded images</p>
            <Link to="/recognition" className="btn btn-primary">Start Recognition →</Link>
          </div>

          <div className="card text-center hover:-translate-y-1">
            <div className="text-5xl mb-4">📊</div>
            <h3 className="text-xl font-bold text-primary mb-3">Attendance Dashboard</h3>
            <p className="text-gray-600 mb-4">Track and manage attendance logs with detailed analytics</p>
            <Link to="/attendance" className="btn btn-primary">View Attendance →</Link>
          </div>

          <div className="card text-center hover:-translate-y-1">
            <div className="text-5xl mb-4">👥</div>
            <h3 className="text-xl font-bold text-primary mb-3">User Management</h3>
            <p className="text-gray-600 mb-4">Manage enrolled users and their profiles</p>
            <Link to="/users" className="btn btn-primary">Manage Users →</Link>
          </div>
        </div>

        <div className="card text-center">
          <h3 className="text-2xl font-bold text-primary mb-4">Technology Stack</h3>
          <div className="flex flex-wrap gap-3 justify-center">
            <span className="badge badge-blue">ArcFace</span>
            <span className="badge badge-blue">InsightFace</span>
            <span className="badge badge-blue">FastAPI</span>
            <span className="badge badge-blue">React</span>
            <span className="badge badge-blue">PostgreSQL</span>
            <span className="badge badge-blue">pgvector</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;

import { useState, useEffect } from 'react';
import { userAPI } from '../services/api';

export default function UserManagement() {
    const [users, setUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [editData, setEditData] = useState({});
    const [message, setMessage] = useState('');

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setIsLoading(true);
        try {
            const response = await userAPI.listUsers();
            setUsers(response.data);
        } catch (error) {
            setMessage(`❌ Error fetching users: ${error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleEditClick = (user) => {
        setEditingId(user.id);
        setEditData({
            name: user.name,
            email: user.email || '',
            phone: user.phone || '',
        });
    };

    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSaveEdit = async (userId) => {
        try {
            await userAPI.updateUser(userId, editData);
            setMessage('✅ User updated successfully');
            setEditingId(null);
            fetchUsers();
        } catch (error) {
            setMessage(`❌ Error updating user: ${error.message}`);
        }
    };

    const handleDeleteUser = async (userId) => {
        if (!window.confirm('Are you sure you want to delete this user?')) {
            return;
        }

        try {
            await userAPI.deleteUser(userId);
            setMessage('✅ User deleted successfully');
            fetchUsers();
        } catch (error) {
            setMessage(`❌ Error deleting user: ${error.message}`);
        }
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setEditData({});
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        });
    };

    return (
        <div className="page">
            <h1 className="page-title">👥 User Management</h1>
            <p className="page-subtitle">Manage enrolled users</p>

            <div className="bg-white p-6 rounded-lg shadow-md mb-8 flex justify-between items-center">
                <button onClick={fetchUsers} className="btn btn-secondary">
                    🔄 Refresh
                </button>
                <span className="text-gray-600 font-semibold">Total Users: {users.length}</span>
            </div>

            {message && (
                <div className={`message mb-6 ${message.startsWith('✅') ? 'message-success' : 'message-error'}`}>
                    {message}
                </div>
            )}

            {isLoading ? (
                <div className="spinner">Loading users...</div>
            ) : users.length === 0 ? (
                <div className="card text-center py-12 text-gray-600">
                    <p className="text-lg">No users enrolled yet. Go to enrollment page to add users.</p>
                </div>
            ) : (
                <div className="table-wrapper">
                    <table className="w-full">
                        <thead>
                            <tr>
                                <th className="table-cell">#</th>
                                <th className="table-cell">Name</th>
                                <th className="table-cell">Email</th>
                                <th className="table-cell">Phone</th>
                                <th className="table-cell">Enrollment Date</th>
                                <th className="table-cell">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((user, index) => (
                                <tr key={user.id}>
                                    <td className="table-cell">{index + 1}</td>
                                    {editingId === user.id ? (
                                        <>
                                            <td className="table-cell">
                                                <input
                                                    type="text"
                                                    name="name"
                                                    value={editData.name}
                                                    onChange={handleEditChange}
                                                    className="form-input text-sm w-full"
                                                />
                                            </td>
                                            <td className="table-cell">
                                                <input
                                                    type="email"
                                                    name="email"
                                                    value={editData.email}
                                                    onChange={handleEditChange}
                                                    className="form-input text-sm w-full"
                                                />
                                            </td>
                                            <td className="table-cell">
                                                <input
                                                    type="tel"
                                                    name="phone"
                                                    value={editData.phone}
                                                    onChange={handleEditChange}
                                                    className="form-input text-sm w-full"
                                                />
                                            </td>
                                        </>
                                    ) : (
                                        <>
                                            <td className="table-cell">{user.name}</td>
                                            <td className="table-cell">{user.email || '-'}</td>
                                            <td className="table-cell">{user.phone || '-'}</td>
                                        </>
                                    )}
                                    <td className="table-cell">{formatDate(user.enrollment_date)}</td>
                                    <td className="table-cell">
                                        <div className="flex gap-2">
                                            {editingId === user.id ? (
                                                <>
                                                    <button
                                                        onClick={() => handleSaveEdit(user.id)}
                                                        className="action-btn save-btn"
                                                    >
                                                        ✅ Save
                                                    </button>
                                                    <button
                                                        onClick={handleCancelEdit}
                                                        className="action-btn cancel-btn"
                                                    >
                                                        ❌ Cancel
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button
                                                        onClick={() => handleEditClick(user)}
                                                        className="action-btn edit-btn"
                                                    >
                                                        ✏️ Edit
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteUser(user.id)}
                                                        className="action-btn delete-btn"
                                                    >
                                                        🗑️ Delete
                                                    </button>
                                                </>
                                            )}
                                        </div>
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

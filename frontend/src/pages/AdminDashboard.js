import { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import axios from 'axios';
import Layout from '../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Users, GraduationCap, BookOpen, Calendar } from 'lucide-react';
import UserManagement from '../components/admin/UserManagement';
import StudentManagement from '../components/admin/StudentManagement';
import TeacherManagement from '../components/admin/TeacherManagement';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function AdminDashboard({ user, setUser }) {
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/dashboard/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const DashboardHome = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900" data-testid="dashboard-title">Admin Dashboard</h2>
        <p className="text-gray-600 mt-1">Manage your school system</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none shadow-lg hover:shadow-xl transition-shadow" data-testid="total-students-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-blue-100">Total Students</CardTitle>
            <GraduationCap className="w-5 h-5 text-blue-100" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.total_students || 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none shadow-lg hover:shadow-xl transition-shadow" data-testid="total-teachers-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-green-100">Total Teachers</CardTitle>
            <Users className="w-5 h-5 text-green-100" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.total_teachers || 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-none shadow-lg hover:shadow-xl transition-shadow" data-testid="total-classes-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-purple-100">Total Classes</CardTitle>
            <BookOpen className="w-5 h-5 text-purple-100" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.total_classes || 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-none shadow-lg hover:shadow-xl transition-shadow" data-testid="total-subjects-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-orange-100">Total Subjects</CardTitle>
            <Calendar className="w-5 h-5 text-orange-100" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.total_subjects || 0}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button className="p-6 bg-blue-50 hover:bg-blue-100 rounded-xl border-2 border-blue-200 transition-colors text-left" data-testid="add-user-button">
              <h3 className="font-semibold text-blue-900 mb-1">Add New User</h3>
              <p className="text-sm text-blue-700">Create student, teacher, or parent account</p>
            </button>
            <button className="p-6 bg-green-50 hover:bg-green-100 rounded-xl border-2 border-green-200 transition-colors text-left" data-testid="create-class-button">
              <h3 className="font-semibold text-green-900 mb-1">Create Class</h3>
              <p className="text-sm text-green-700">Set up new class and assign teachers</p>
            </button>
            <button className="p-6 bg-purple-50 hover:bg-purple-100 rounded-xl border-2 border-purple-200 transition-colors text-left" data-testid="view-reports-button">
              <h3 className="font-semibold text-purple-900 mb-1">View Reports</h3>
              <p className="text-sm text-purple-700">Access analytics and reports</p>
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  return (
    <Layout user={user} setUser={setUser}>
      <Routes>
        <Route path="/" element={<DashboardHome />} />
        <Route path="/users" element={<UserManagement />} />
        <Route path="/students" element={<StudentManagement />} />
        <Route path="/teachers" element={<TeacherManagement />} />
      </Routes>
    </Layout>
  );
}

export default AdminDashboard;
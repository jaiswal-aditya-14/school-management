import { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { toast } from 'sonner';
import { UserPlus, Search } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function TeacherManagement() {
  const [teachers, setTeachers] = useState([]);
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    user_id: '',
    employee_id: '',
    subjects: '',
    classes_assigned: '',
    qualification: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [teachersRes, usersRes] = await Promise.all([
        axios.get(`${API}/teachers`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API}/users`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setTeachers(teachersRes.data);
      setUsers(usersRes.data.filter(u => u.role === 'teacher'));
    } catch (error) {
      toast.error('Failed to fetch data');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const payload = {
        ...formData,
        subjects: formData.subjects.split(',').map(s => s.trim()),
        classes_assigned: formData.classes_assigned.split(',').map(c => c.trim())
      };
      await axios.post(`${API}/teachers`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Teacher added successfully!');
      setShowForm(false);
      setFormData({
        user_id: '',
        employee_id: '',
        subjects: '',
        classes_assigned: '',
        qualification: ''
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add teacher');
    }
  };

  const filteredTeachers = teachers.filter(teacher =>
    teacher.employee_id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900" data-testid="teacher-management-title">Teacher Management</h2>
          <p className="text-gray-600 mt-1">Manage teacher records</p>
        </div>
        <Button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 hover:bg-blue-700"
          data-testid="add-teacher-button"
        >
          <UserPlus className="w-4 h-4 mr-2" />
          Add Teacher
        </Button>
      </div>

      {showForm && (
        <Card className="shadow-lg" data-testid="teacher-form">
          <CardHeader>
            <CardTitle>Add Teacher Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>User Account</Label>
                  <select
                    value={formData.user_id}
                    onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    data-testid="user-select"
                  >
                    <option value="">Select User</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.first_name} {user.last_name} ({user.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="employee_id">Employee ID</Label>
                  <Input
                    id="employee_id"
                    value={formData.employee_id}
                    onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                    required
                    data-testid="employee-id-input"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="subjects">Subjects (comma-separated)</Label>
                <Input
                  id="subjects"
                  value={formData.subjects}
                  onChange={(e) => setFormData({ ...formData, subjects: e.target.value })}
                  placeholder="e.g., Mathematics, Physics"
                  data-testid="subjects-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="classes_assigned">Classes Assigned (comma-separated)</Label>
                <Input
                  id="classes_assigned"
                  value={formData.classes_assigned}
                  onChange={(e) => setFormData({ ...formData, classes_assigned: e.target.value })}
                  placeholder="e.g., 10A, 10B"
                  data-testid="classes-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="qualification">Qualification</Label>
                <Input
                  id="qualification"
                  value={formData.qualification}
                  onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                  placeholder="e.g., M.Sc. Mathematics"
                  data-testid="qualification-input"
                />
              </div>
              <div className="flex gap-3">
                <Button type="submit" className="bg-green-600 hover:bg-green-700" data-testid="submit-teacher-button">
                  Add Teacher
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)} data-testid="cancel-button">
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="shadow-lg">
        <CardHeader>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              placeholder="Search by employee ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
              data-testid="search-teachers-input"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3 font-semibold text-gray-700">Employee ID</th>
                  <th className="text-left p-3 font-semibold text-gray-700">Subjects</th>
                  <th className="text-left p-3 font-semibold text-gray-700">Classes</th>
                  <th className="text-left p-3 font-semibold text-gray-700">Qualification</th>
                </tr>
              </thead>
              <tbody>
                {filteredTeachers.map((teacher) => (
                  <tr key={teacher.id} className="border-b hover:bg-gray-50" data-testid={`teacher-row-${teacher.id}`}>
                    <td className="p-3">{teacher.employee_id}</td>
                    <td className="p-3">{teacher.subjects?.join(', ') || '-'}</td>
                    <td className="p-3">{teacher.classes_assigned?.join(', ') || '-'}</td>
                    <td className="p-3">{teacher.qualification || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredTeachers.length === 0 && (
              <p className="text-gray-500 text-center py-8">No teachers found</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default TeacherManagement;
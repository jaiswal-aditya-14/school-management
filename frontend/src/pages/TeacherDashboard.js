import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import axios from 'axios';
import { BookOpen, Users, Calendar, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function TeacherDashboard({ user, setUser }) {
  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const classesRes = await axios.get(`${API}/classes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const assignmentsRes = await axios.get(`${API}/assignments`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setClasses(classesRes.data);
      setAssignments(assignmentsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  return (
    <Layout user={user} setUser={setUser}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900" data-testid="teacher-dashboard-title">Teacher Dashboard</h2>
          <p className="text-gray-600 mt-1">Manage your classes and students</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-blue-100">My Classes</CardTitle>
              <BookOpen className="w-5 h-5 text-blue-100" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{classes.length}</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-green-100">Total Students</CardTitle>
              <Users className="w-5 h-5 text-green-100" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {classes.reduce((sum, cls) => sum + (cls.students?.length || 0), 0)}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-none shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-purple-100">Assignments</CardTitle>
              <Calendar className="w-5 h-5 text-purple-100" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{assignments.length}</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>My Classes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {classes.length > 0 ? (
                  classes.map((cls) => (
                    <div key={cls.id} className="p-4 bg-blue-50 rounded-lg border border-blue-100 hover:bg-blue-100 transition-colors" data-testid={`class-${cls.id}`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-semibold text-gray-900">{cls.name} - Section {cls.section}</h4>
                          <p className="text-sm text-gray-600 mt-1">{cls.students?.length || 0} students</p>
                        </div>
                        <Button size="sm" className="bg-blue-600 hover:bg-blue-700" data-testid={`mark-attendance-${cls.id}`}>
                          Mark Attendance
                        </Button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-8">No classes assigned yet</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Recent Assignments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {assignments.length > 0 ? (
                  assignments.slice(0, 5).map((assignment) => (
                    <div key={assignment.id} className="p-4 bg-green-50 rounded-lg border border-green-100" data-testid={`assignment-${assignment.id}`}>
                      <h4 className="font-semibold text-gray-900">{assignment.title}</h4>
                      <p className="text-sm text-gray-600 mt-1">Due: {new Date(assignment.due_date).toLocaleDateString()}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-8">No assignments created yet</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Button className="h-20 bg-blue-600 hover:bg-blue-700 flex-col" data-testid="create-assignment-button">
                <Calendar className="w-6 h-6 mb-2" />
                Create Assignment
              </Button>
              <Button className="h-20 bg-green-600 hover:bg-green-700 flex-col" data-testid="enter-grades-button">
                <CheckCircle className="w-6 h-6 mb-2" />
                Enter Grades
              </Button>
              <Button className="h-20 bg-purple-600 hover:bg-purple-700 flex-col" data-testid="view-timetable-button">
                <BookOpen className="w-6 h-6 mb-2" />
                View Timetable
              </Button>
              <Button className="h-20 bg-orange-600 hover:bg-orange-700 flex-col" data-testid="send-announcement-button">
                <Users className="w-6 h-6 mb-2" />
                Send Announcement
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

export default TeacherDashboard;
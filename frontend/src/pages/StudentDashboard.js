import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import axios from 'axios';
import { BookOpen, Calendar, TrendingUp, Award, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function StudentDashboard({ user, setUser }) {
  const [student, setStudent] = useState(null);
  const [grades, setGrades] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [recommendations, setRecommendations] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);

  useEffect(() => {
    fetchStudentData();
  }, []);

  const fetchStudentData = async () => {
    try {
      const token = localStorage.getItem('token');
      const studentsRes = await axios.get(`${API}/students`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const myStudent = studentsRes.data.find(s => s.user_id === user.id);
      setStudent(myStudent);

      if (myStudent) {
        const gradesRes = await axios.get(`${API}/grades/student/${myStudent.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setGrades(gradesRes.data);

        const attendanceRes = await axios.get(`${API}/attendance/student/${myStudent.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setAttendance(attendanceRes.data);
      }

      const assignmentsRes = await axios.get(`${API}/assignments`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAssignments(assignmentsRes.data);
    } catch (error) {
      console.error('Error fetching student data:', error);
    }
  };

  const getAIRecommendations = async () => {
    if (!student) return;
    
    setLoadingAI(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API}/ai/recommendations`,
        { student_id: student.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setRecommendations(response.data.recommendations);
      toast.success('AI recommendations generated!');
    } catch (error) {
      toast.error('Failed to get AI recommendations');
    } finally {
      setLoadingAI(false);
    }
  };

  const calculateAttendancePercentage = () => {
    if (attendance.length === 0) return 0;
    const present = attendance.filter(a => a.status === 'present').length;
    return Math.round((present / attendance.length) * 100);
  };

  const calculateAverageGrade = () => {
    if (grades.length === 0) return 0;
    const total = grades.reduce((sum, g) => sum + (g.marks / g.max_marks) * 100, 0);
    return Math.round(total / grades.length);
  };

  return (
    <Layout user={user} setUser={setUser}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900" data-testid="student-dashboard-title">Student Dashboard</h2>
          <p className="text-gray-600 mt-1">Welcome back, {user.first_name}!</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-blue-100">Attendance</CardTitle>
              <Calendar className="w-5 h-5 text-blue-100" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{calculateAttendancePercentage()}%</div>
              <p className="text-xs text-blue-100 mt-1">{attendance.length} days recorded</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-green-100">Average Grade</CardTitle>
              <TrendingUp className="w-5 h-5 text-green-100" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{calculateAverageGrade()}%</div>
              <p className="text-xs text-green-100 mt-1">{grades.length} assessments</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-none shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-purple-100">Assignments</CardTitle>
              <BookOpen className="w-5 h-5 text-purple-100" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{assignments.length}</div>
              <p className="text-xs text-purple-100 mt-1">Active assignments</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Recent Grades</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {grades.length > 0 ? (
                  grades.slice(0, 5).map((grade) => (
                    <div key={grade.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg" data-testid={`grade-${grade.id}`}>
                      <div>
                        <p className="font-medium text-gray-900">{grade.exam_type}</p>
                        <p className="text-sm text-gray-600">{new Date(grade.date).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-gray-900">{grade.marks}/{grade.max_marks}</p>
                        <p className="text-sm text-gray-600">{Math.round((grade.marks / grade.max_marks) * 100)}%</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-8">No grades available yet</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Pending Assignments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {assignments.length > 0 ? (
                  assignments.slice(0, 5).map((assignment) => (
                    <div key={assignment.id} className="p-4 bg-orange-50 rounded-lg border border-orange-100" data-testid={`assignment-${assignment.id}`}>
                      <h4 className="font-semibold text-gray-900">{assignment.title}</h4>
                      <p className="text-sm text-gray-600 mt-1">{assignment.description}</p>
                      <p className="text-xs text-orange-600 mt-2 font-medium">Due: {new Date(assignment.due_date).toLocaleDateString()}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center py-8">No pending assignments</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-lg border-2 border-purple-200 bg-gradient-to-r from-purple-50 to-pink-50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-purple-600" />
                <CardTitle className="text-purple-900">AI Learning Recommendations</CardTitle>
              </div>
              <Button
                onClick={getAIRecommendations}
                disabled={loadingAI}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                data-testid="get-ai-recommendations-button"
              >
                {loadingAI ? 'Generating...' : 'Get Recommendations'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recommendations ? (
              <div className="p-4 bg-white rounded-lg border border-purple-200" data-testid="ai-recommendations">
                <p className="text-gray-700 whitespace-pre-line">{recommendations}</p>
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">Click the button above to get personalized learning recommendations powered by AI</p>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

export default StudentDashboard;
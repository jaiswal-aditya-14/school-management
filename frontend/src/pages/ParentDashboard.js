import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import axios from 'axios';
import { GraduationCap, Calendar, TrendingUp, CreditCard, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function ParentDashboard({ user, setUser }) {
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [grades, setGrades] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [fees, setFees] = useState([]);

  useEffect(() => {
    fetchParentData();
  }, []);

  const fetchParentData = async () => {
    try {
      const token = localStorage.getItem('token');
      const studentsRes = await axios.get(`${API}/students`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // For demo, showing first student as child
      const childData = studentsRes.data.slice(0, 1);
      setChildren(childData);
      
      if (childData.length > 0) {
        setSelectedChild(childData[0]);
        fetchChildDetails(childData[0].id);
      }
    } catch (error) {
      console.error('Error fetching parent data:', error);
    }
  };

  const fetchChildDetails = async (studentId) => {
    try {
      const token = localStorage.getItem('token');
      
      const gradesRes = await axios.get(`${API}/grades/student/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setGrades(gradesRes.data);

      const attendanceRes = await axios.get(`${API}/attendance/student/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAttendance(attendanceRes.data);

      const feesRes = await axios.get(`${API}/fees/student/${studentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFees(feesRes.data);
    } catch (error) {
      console.error('Error fetching child details:', error);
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

  const getTotalPendingFees = () => {
    return fees
      .filter(f => f.status === 'pending')
      .reduce((sum, f) => sum + f.amount, 0);
  };

  return (
    <Layout user={user} setUser={setUser}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900" data-testid="parent-dashboard-title">Parent Dashboard</h2>
          <p className="text-gray-600 mt-1">Track your child's progress</p>
        </div>

        {selectedChild && (
          <>
            <Card className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white border-none shadow-lg">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                    <GraduationCap className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold">Student Profile</h3>
                    <p className="text-blue-100 mt-1">
                      {selectedChild.class_name} - Section {selectedChild.section} | Roll No: {selectedChild.roll_no}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-none shadow-lg">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-green-100">Attendance</CardTitle>
                  <Calendar className="w-5 h-5 text-green-100" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{calculateAttendancePercentage()}%</div>
                  <p className="text-xs text-green-100 mt-1">{attendance.length} days</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-none shadow-lg">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-purple-100">Average Grade</CardTitle>
                  <TrendingUp className="w-5 h-5 text-purple-100" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{calculateAverageGrade()}%</div>
                  <p className="text-xs text-purple-100 mt-1">{grades.length} assessments</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-none shadow-lg">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-orange-100">Pending Fees</CardTitle>
                  <CreditCard className="w-5 h-5 text-orange-100" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">₹{getTotalPendingFees()}</div>
                  <p className="text-xs text-orange-100 mt-1">{fees.filter(f => f.status === 'pending').length} pending</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle>Recent Performance</CardTitle>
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
                  <CardTitle>Fee Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {fees.length > 0 ? (
                      fees.map((fee) => (
                        <div
                          key={fee.id}
                          className={`p-4 rounded-lg border ${fee.status === 'paid' ? 'bg-green-50 border-green-200' : 'bg-orange-50 border-orange-200'}`}
                          data-testid={`fee-${fee.id}`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium text-gray-900">₹{fee.amount}</p>
                              <p className="text-sm text-gray-600">Due: {new Date(fee.due_date).toLocaleDateString()}</p>
                            </div>
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-medium ${fee.status === 'paid' ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800'}`}
                            >
                              {fee.status}
                            </span>
                          </div>
                          {fee.status === 'pending' && (
                            <Button size="sm" className="w-full mt-3 bg-blue-600 hover:bg-blue-700" data-testid={`pay-fee-${fee.id}`}>
                              Pay Now
                            </Button>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 text-center py-8">No fee records available</p>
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
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Button className="h-20 bg-blue-600 hover:bg-blue-700 flex-col" data-testid="view-timetable-button">
                    <Calendar className="w-6 h-6 mb-2" />
                    View Timetable
                  </Button>
                  <Button className="h-20 bg-green-600 hover:bg-green-700 flex-col" data-testid="contact-teacher-button">
                    <MessageCircle className="w-6 h-6 mb-2" />
                    Contact Teacher
                  </Button>
                  <Button className="h-20 bg-purple-600 hover:bg-purple-700 flex-col" data-testid="download-report-button">
                    <TrendingUp className="w-6 h-6 mb-2" />
                    Download Report
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {!selectedChild && (
          <Card className="shadow-lg">
            <CardContent className="py-12">
              <p className="text-gray-500 text-center">No child data available</p>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}

export default ParentDashboard;
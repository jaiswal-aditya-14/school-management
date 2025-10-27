# School Management System

A comprehensive, secure, and user-friendly School Management System built with FastAPI (Python) backend, React frontend, and MongoDB database. Designed for Indian private schools (CBSE, ICSE, state boards).

## 🎯 Features

### Multi-Role Access System
- **Admin**: Full system control, user management, reports, analytics
- **Principal**: Academic analytics, teacher performance, school-wide reports
- **Teachers**: Attendance, grades, assignments, communication
- **Students**: View assignments, timetables, grades, AI learning recommendations
- **Parents**: Track student performance, fee payments, communication

### Core Modules

#### 1. Authentication & Security
- Role-based access control with JWT tokens
- BCrypt password hashing
- Session timeout policies
- Audit trails and access logs

#### 2. Academic Management
- Attendance tracking (daily, subject-wise)
- Grade management and automated report cards
- Assignment upload, submission, grading workflows
- Exam management and performance analytics
- Timetable scheduling

#### 3. Fee Management
- Integrated Razorpay payment gateway
- Fee tracking and payment history
- Payment receipts

#### 4. Communication & Collaboration
- Role-based messaging system
- Real-time announcements
- Event management
- Parent-teacher communication

#### 5. AI-Powered Learning
- Personalized learning recommendations using Gemini 2.0 Flash
- Performance-based study suggestions

## 🛠️ Tech Stack

### Backend
- **Framework**: FastAPI (Python 3.11+)
- **Database**: MongoDB (Motor async driver)
- **Authentication**: JWT with BCrypt
- **Payment**: Razorpay SDK
- **AI**: Emergent Integrations (Gemini 2.0 Flash)

### Frontend
- **Framework**: React 19
- **UI Library**: Shadcn/UI + Tailwind CSS
- **Routing**: React Router DOM v7
- **HTTP Client**: Axios
- **Notifications**: Sonner

## 🔐 Default Credentials

### Admin Account
- **Email**: admin@school.com
- **Password**: admin123

### Student Account
- **Email**: student@school.com
- **Password**: student123

### Teacher Account
- **Email**: teacher@school.com
- **Password**: teacher123

**⚠️ Important**: Change these default passwords immediately in production!

## 📚 Key API Endpoints

- `POST /api/auth/login` - User login
- `GET /api/users` - List users (Admin)
- `POST /api/students` - Add student
- `POST /api/attendance` - Mark attendance
- `POST /api/grades` - Add grades
- `POST /api/assignments` - Create assignment
- `POST /api/fees/create-order` - Create payment
- `POST /api/ai/recommendations` - Get AI recommendations

## 🎨 UI/UX Design

- **Design System**: Modern gradient theme with blue/cyan colors
- **Fonts**: Space Grotesk (headings), Manrope (body)
- **Component Library**: Shadcn/UI with Radix UI
- **Responsive**: Mobile-first design
- **Accessibility**: WCAG 2.1 compliant

## 🚀 Quick Start

### Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn server:app --reload --port 8001
```

### Frontend
```bash
cd frontend
yarn install
yarn start
```

## 🔒 Security Features

1. JWT-based authentication
2. Role-based access control
3. BCrypt password hashing
4. HTTPS communication
5. Input validation

## 🤖 AI Integration

Uses Gemini 2.0 Flash via Emergent Integrations for personalized learning recommendations.

## 📊 Database Collections

- users, students, teachers, parents
- classes, subjects, timetable
- attendance, grades, assignments, submissions
- fees, announcements, chat_messages, events

## 🌐 Payment Integration

Razorpay integration for school fee management with order creation and payment verification.

---

**Built with FastAPI + React + MongoDB | Powered by Emergent Integrations**

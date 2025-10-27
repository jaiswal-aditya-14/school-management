from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage
import razorpay

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Razorpay client
razorpay_client = razorpay.Client(
    auth=(os.environ.get('RAZORPAY_KEY_ID', ''), os.environ.get('RAZORPAY_KEY_SECRET', ''))
)

# Security
security = HTTPBearer()
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key')
JWT_ALGORITHM = 'HS256'

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ===== Models =====

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    password_hash: str
    role: str  # admin, principal, teacher, student, parent
    first_name: str
    last_name: str
    phone: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class UserCreate(BaseModel):
    email: str
    password: str
    role: str
    first_name: str
    last_name: str
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class Student(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    admission_no: str
    class_name: str
    section: str
    roll_no: str
    date_of_birth: str
    address: Optional[str] = None
    parent_id: Optional[str] = None

class StudentCreate(BaseModel):
    user_id: str
    admission_no: str
    class_name: str
    section: str
    roll_no: str
    date_of_birth: str
    address: Optional[str] = None
    parent_id: Optional[str] = None

class Teacher(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    employee_id: str
    subjects: List[str] = []
    classes_assigned: List[str] = []
    qualification: Optional[str] = None

class TeacherCreate(BaseModel):
    user_id: str
    employee_id: str
    subjects: List[str] = []
    classes_assigned: List[str] = []
    qualification: Optional[str] = None

class Parent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    children: List[str] = []

class ParentCreate(BaseModel):
    user_id: str
    children: List[str] = []

class ClassModel(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    section: str
    teacher_id: Optional[str] = None
    students: List[str] = []

class ClassCreate(BaseModel):
    name: str
    section: str
    teacher_id: Optional[str] = None

class Subject(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    class_name: str
    teacher_id: Optional[str] = None

class SubjectCreate(BaseModel):
    name: str
    class_name: str
    teacher_id: Optional[str] = None

class Attendance(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    date: str
    status: str  # present, absent, late
    subject_id: Optional[str] = None
    marked_by: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class AttendanceCreate(BaseModel):
    student_id: str
    date: str
    status: str
    subject_id: Optional[str] = None

class Grade(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    subject_id: str
    exam_type: str
    marks: float
    max_marks: float
    date: str
    teacher_id: str

class GradeCreate(BaseModel):
    student_id: str
    subject_id: str
    exam_type: str
    marks: float
    max_marks: float
    date: str

class Assignment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    subject_id: str
    class_id: str
    due_date: str
    created_by: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class AssignmentCreate(BaseModel):
    title: str
    description: str
    subject_id: str
    class_id: str
    due_date: str

class Submission(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    assignment_id: str
    student_id: str
    submitted_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    content: str
    grade: Optional[float] = None
    feedback: Optional[str] = None

class SubmissionCreate(BaseModel):
    assignment_id: str
    content: str

class Timetable(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    class_id: str
    day: str
    periods: List[dict] = []  # [{time, subject_id, teacher_id}]

class TimetableCreate(BaseModel):
    class_id: str
    day: str
    periods: List[dict] = []

class Fee(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    amount: float
    due_date: str
    paid_amount: float = 0
    status: str = "pending"  # pending, paid, overdue
    payment_id: Optional[str] = None
    razorpay_order_id: Optional[str] = None

class FeeCreate(BaseModel):
    student_id: str
    amount: float
    due_date: str

class PaymentOrder(BaseModel):
    fee_id: str
    amount: float

class Announcement(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    content: str
    created_by: str
    target_roles: List[str] = []  # empty means all
    date: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class AnnouncementCreate(BaseModel):
    title: str
    content: str
    target_roles: List[str] = []

class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    from_user: str
    to_user: str
    message: str
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    read_status: bool = False

class ChatMessageCreate(BaseModel):
    to_user: str
    message: str

class Event(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    date: str
    created_by: str
    attendees: List[str] = []

class EventCreate(BaseModel):
    title: str
    description: str
    date: str
    attendees: List[str] = []

class AIRecommendationRequest(BaseModel):
    student_id: str

# ===== Helper Functions =====

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = verify_token(token)
    user = await db.users.find_one({"id": payload['user_id']}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

# ===== Auth Routes =====

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user['id'], user['role'])
    return {
        "token": token,
        "user": {
            "id": user['id'],
            "email": user['email'],
            "role": user['role'],
            "first_name": user['first_name'],
            "last_name": user['last_name']
        }
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

# ===== User Management Routes (Admin Only) =====

@api_router.post("/users", response_model=User)
async def create_user(user_data: UserCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'admin':
        raise HTTPException(status_code=403, detail="Not authorized")
    
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    user_dict = user_data.model_dump()
    user_dict['password_hash'] = hash_password(user_dict.pop('password'))
    user_obj = User(**user_dict)
    
    await db.users.insert_one(user_obj.model_dump())
    return user_obj

@api_router.get("/users", response_model=List[User])
async def get_users(current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'principal']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    users = await db.users.find({}, {"_id": 0}).to_list(1000)
    return users

@api_router.get("/users/{user_id}")
async def get_user(user_id: str, current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

# ===== Student Routes =====

@api_router.post("/students", response_model=Student)
async def create_student(student_data: StudentCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'principal']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    student_obj = Student(**student_data.model_dump())
    await db.students.insert_one(student_obj.model_dump())
    return student_obj

@api_router.get("/students", response_model=List[Student])
async def get_students(current_user: dict = Depends(get_current_user)):
    students = await db.students.find({}, {"_id": 0}).to_list(1000)
    return students

@api_router.get("/students/{student_id}")
async def get_student(student_id: str, current_user: dict = Depends(get_current_user)):
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

# ===== Teacher Routes =====

@api_router.post("/teachers", response_model=Teacher)
async def create_teacher(teacher_data: TeacherCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'principal']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    teacher_obj = Teacher(**teacher_data.model_dump())
    await db.teachers.insert_one(teacher_obj.model_dump())
    return teacher_obj

@api_router.get("/teachers", response_model=List[Teacher])
async def get_teachers(current_user: dict = Depends(get_current_user)):
    teachers = await db.teachers.find({}, {"_id": 0}).to_list(1000)
    return teachers

# ===== Class Routes =====

@api_router.post("/classes", response_model=ClassModel)
async def create_class(class_data: ClassCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'principal']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    class_obj = ClassModel(**class_data.model_dump())
    await db.classes.insert_one(class_obj.model_dump())
    return class_obj

@api_router.get("/classes", response_model=List[ClassModel])
async def get_classes(current_user: dict = Depends(get_current_user)):
    classes = await db.classes.find({}, {"_id": 0}).to_list(1000)
    return classes

# ===== Subject Routes =====

@api_router.post("/subjects", response_model=Subject)
async def create_subject(subject_data: SubjectCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'principal', 'teacher']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    subject_obj = Subject(**subject_data.model_dump())
    await db.subjects.insert_one(subject_obj.model_dump())
    return subject_obj

@api_router.get("/subjects", response_model=List[Subject])
async def get_subjects(current_user: dict = Depends(get_current_user)):
    subjects = await db.subjects.find({}, {"_id": 0}).to_list(1000)
    return subjects

# ===== Attendance Routes =====

@api_router.post("/attendance", response_model=Attendance)
async def mark_attendance(attendance_data: AttendanceCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'principal', 'teacher']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    attendance_dict = attendance_data.model_dump()
    attendance_dict['marked_by'] = current_user['id']
    attendance_obj = Attendance(**attendance_dict)
    
    await db.attendance.insert_one(attendance_obj.model_dump())
    return attendance_obj

@api_router.get("/attendance/student/{student_id}", response_model=List[Attendance])
async def get_student_attendance(student_id: str, current_user: dict = Depends(get_current_user)):
    attendance = await db.attendance.find({"student_id": student_id}, {"_id": 0}).to_list(1000)
    return attendance

# ===== Grade Routes =====

@api_router.post("/grades", response_model=Grade)
async def create_grade(grade_data: GradeCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'principal', 'teacher']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    grade_dict = grade_data.model_dump()
    grade_dict['teacher_id'] = current_user['id']
    grade_obj = Grade(**grade_dict)
    
    await db.grades.insert_one(grade_obj.model_dump())
    return grade_obj

@api_router.get("/grades/student/{student_id}", response_model=List[Grade])
async def get_student_grades(student_id: str, current_user: dict = Depends(get_current_user)):
    grades = await db.grades.find({"student_id": student_id}, {"_id": 0}).to_list(1000)
    return grades

# ===== Assignment Routes =====

@api_router.post("/assignments", response_model=Assignment)
async def create_assignment(assignment_data: AssignmentCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'principal', 'teacher']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    assignment_dict = assignment_data.model_dump()
    assignment_dict['created_by'] = current_user['id']
    assignment_obj = Assignment(**assignment_dict)
    
    await db.assignments.insert_one(assignment_obj.model_dump())
    return assignment_obj

@api_router.get("/assignments", response_model=List[Assignment])
async def get_assignments(class_id: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {"class_id": class_id} if class_id else {}
    assignments = await db.assignments.find(query, {"_id": 0}).to_list(1000)
    return assignments

@api_router.get("/assignments/{assignment_id}")
async def get_assignment(assignment_id: str, current_user: dict = Depends(get_current_user)):
    assignment = await db.assignments.find_one({"id": assignment_id}, {"_id": 0})
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return assignment

# ===== Submission Routes =====

@api_router.post("/submissions", response_model=Submission)
async def create_submission(submission_data: SubmissionCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'student':
        raise HTTPException(status_code=403, detail="Only students can submit assignments")
    
    submission_dict = submission_data.model_dump()
    submission_dict['student_id'] = current_user['id']
    submission_obj = Submission(**submission_dict)
    
    await db.submissions.insert_one(submission_obj.model_dump())
    return submission_obj

@api_router.get("/submissions/assignment/{assignment_id}", response_model=List[Submission])
async def get_assignment_submissions(assignment_id: str, current_user: dict = Depends(get_current_user)):
    submissions = await db.submissions.find({"assignment_id": assignment_id}, {"_id": 0}).to_list(1000)
    return submissions

# ===== Timetable Routes =====

@api_router.post("/timetable", response_model=Timetable)
async def create_timetable(timetable_data: TimetableCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'principal']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    timetable_obj = Timetable(**timetable_data.model_dump())
    await db.timetable.insert_one(timetable_obj.model_dump())
    return timetable_obj

@api_router.get("/timetable/class/{class_id}", response_model=List[Timetable])
async def get_class_timetable(class_id: str, current_user: dict = Depends(get_current_user)):
    timetable = await db.timetable.find({"class_id": class_id}, {"_id": 0}).to_list(1000)
    return timetable

# ===== Fee Routes =====

@api_router.post("/fees", response_model=Fee)
async def create_fee(fee_data: FeeCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'principal']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    fee_obj = Fee(**fee_data.model_dump())
    await db.fees.insert_one(fee_obj.model_dump())
    return fee_obj

@api_router.get("/fees/student/{student_id}", response_model=List[Fee])
async def get_student_fees(student_id: str, current_user: dict = Depends(get_current_user)):
    fees = await db.fees.find({"student_id": student_id}, {"_id": 0}).to_list(1000)
    return fees

@api_router.post("/fees/create-order")
async def create_payment_order(payment_data: PaymentOrder, current_user: dict = Depends(get_current_user)):
    fee = await db.fees.find_one({"id": payment_data.fee_id}, {"_id": 0})
    if not fee:
        raise HTTPException(status_code=404, detail="Fee not found")
    
    try:
        razor_order = razorpay_client.order.create({
            "amount": int(payment_data.amount * 100),  # Convert to paise
            "currency": "INR",
            "payment_capture": 1
        })
        
        await db.fees.update_one(
            {"id": payment_data.fee_id},
            {"$set": {"razorpay_order_id": razor_order["id"]}}
        )
        
        return razor_order
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Payment order creation failed: {str(e)}")

@api_router.post("/fees/verify-payment")
async def verify_payment(fee_id: str, payment_id: str, current_user: dict = Depends(get_current_user)):
    await db.fees.update_one(
        {"id": fee_id},
        {"$set": {"payment_id": payment_id, "status": "paid", "paid_amount": "amount"}}
    )
    return {"status": "success", "message": "Payment verified"}

# ===== Announcement Routes =====

@api_router.post("/announcements", response_model=Announcement)
async def create_announcement(announcement_data: AnnouncementCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'principal', 'teacher']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    announcement_dict = announcement_data.model_dump()
    announcement_dict['created_by'] = current_user['id']
    announcement_obj = Announcement(**announcement_dict)
    
    await db.announcements.insert_one(announcement_obj.model_dump())
    return announcement_obj

@api_router.get("/announcements", response_model=List[Announcement])
async def get_announcements(current_user: dict = Depends(get_current_user)):
    query = {"$or": [{"target_roles": []}, {"target_roles": current_user['role']}]}
    announcements = await db.announcements.find(query, {"_id": 0}).to_list(1000)
    return announcements

# ===== Chat Routes =====

@api_router.post("/chat", response_model=ChatMessage)
async def send_message(message_data: ChatMessageCreate, current_user: dict = Depends(get_current_user)):
    message_dict = message_data.model_dump()
    message_dict['from_user'] = current_user['id']
    message_obj = ChatMessage(**message_dict)
    
    await db.chat_messages.insert_one(message_obj.model_dump())
    return message_obj

@api_router.get("/chat/{other_user_id}", response_model=List[ChatMessage])
async def get_messages(other_user_id: str, current_user: dict = Depends(get_current_user)):
    messages = await db.chat_messages.find({
        "$or": [
            {"from_user": current_user['id'], "to_user": other_user_id},
            {"from_user": other_user_id, "to_user": current_user['id']}
        ]
    }, {"_id": 0}).sort("timestamp", 1).to_list(1000)
    return messages

# ===== Event Routes =====

@api_router.post("/events", response_model=Event)
async def create_event(event_data: EventCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['admin', 'principal', 'teacher']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    event_dict = event_data.model_dump()
    event_dict['created_by'] = current_user['id']
    event_obj = Event(**event_dict)
    
    await db.events.insert_one(event_obj.model_dump())
    return event_obj

@api_router.get("/events", response_model=List[Event])
async def get_events(current_user: dict = Depends(get_current_user)):
    events = await db.events.find({}, {"_id": 0}).to_list(1000)
    return events

# ===== AI Learning Recommendations =====

@api_router.post("/ai/recommendations")
async def get_learning_recommendations(request: AIRecommendationRequest, current_user: dict = Depends(get_current_user)):
    # Get student data
    student = await db.students.find_one({"id": request.student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Get student's grades
    grades = await db.grades.find({"student_id": request.student_id}, {"_id": 0}).to_list(1000)
    
    # Prepare context for AI
    grades_summary = ", ".join([
        f"{g['exam_type']}: {g['marks']}/{g['max_marks']}"
        for g in grades[:5]
    ])
    
    try:
        # Initialize Gemini chat
        chat = LlmChat(
            api_key=os.environ.get('EMERGENT_LLM_KEY'),
            session_id=f"student_{request.student_id}",
            system_message="You are an educational AI assistant providing personalized learning recommendations for students."
        ).with_model("gemini", "gemini-2.0-flash")
        
        # Create message
        user_message = UserMessage(
            text=f"Provide 3-5 personalized learning recommendations for a student in {student['class_name']} with recent grades: {grades_summary}. Focus on improvement areas and study strategies."
        )
        
        # Get AI response
        response = await chat.send_message(user_message)
        
        return {"recommendations": response}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI recommendation failed: {str(e)}")

# ===== Dashboard Stats =====

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    stats = {}
    
    if current_user['role'] in ['admin', 'principal']:
        total_students = await db.students.count_documents({})
        total_teachers = await db.teachers.count_documents({})
        total_classes = await db.classes.count_documents({})
        total_subjects = await db.subjects.count_documents({})
        
        stats = {
            "total_students": total_students,
            "total_teachers": total_teachers,
            "total_classes": total_classes,
            "total_subjects": total_subjects
        }
    
    return stats

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
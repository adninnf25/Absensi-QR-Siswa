from fastapi import FastAPI, APIRouter, HTTPException, Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, date
import qrcode
from io import BytesIO
import base64
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# ============ MODELS ============

class Student(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    nisn: str
    nama: str
    kelas: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StudentCreate(BaseModel):
    nisn: str
    nama: str
    kelas: str

class StudentUpdate(BaseModel):
    nisn: Optional[str] = None
    nama: Optional[str] = None
    kelas: Optional[str] = None

class Attendance(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    student_name: str
    student_nisn: str
    student_class: str
    tanggal: str  # Format: YYYY-MM-DD
    status: str  # hadir, izin, sakit, alpa
    waktu: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AttendanceCreate(BaseModel):
    student_id: str
    status: str

class Admin(BaseModel):
    username: str
    password: str

class AdminLogin(BaseModel):
    username: str
    password: str


# ============ HELPER FUNCTIONS ============

def generate_qr_code(data: str) -> str:
    """Generate QR code and return as base64 string"""
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(data)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    
    # Convert to base64
    buffered = BytesIO()
    img.save(buffered, format="PNG")
    img_str = base64.b64encode(buffered.getvalue()).decode()
    
    return f"data:image/png;base64,{img_str}"


# ============ STUDENT ENDPOINTS ============

@api_router.post("/students", response_model=Student)
async def create_student(input: StudentCreate):
    """Tambah siswa baru"""
    # Check if NISN already exists
    existing = await db.students.find_one({"nisn": input.nisn}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="NISN sudah terdaftar")
    
    student = Student(**input.model_dump())
    doc = student.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.students.insert_one(doc)
    return student

@api_router.get("/students", response_model=List[Student])
async def get_students():
    """Get semua siswa"""
    students = await db.students.find({}, {"_id": 0}).to_list(1000)
    
    for student in students:
        if isinstance(student['created_at'], str):
            student['created_at'] = datetime.fromisoformat(student['created_at'])
    
    return students

@api_router.get("/students/{student_id}", response_model=Student)
async def get_student(student_id: str):
    """Get detail siswa by ID"""
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Siswa tidak ditemukan")
    
    if isinstance(student['created_at'], str):
        student['created_at'] = datetime.fromisoformat(student['created_at'])
    
    return student

@api_router.get("/students/nisn/{nisn}", response_model=Student)
async def get_student_by_nisn(nisn: str):
    """Get siswa by NISN (untuk scan QR)"""
    student = await db.students.find_one({"nisn": nisn}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="NISN tidak ditemukan")
    
    if isinstance(student['created_at'], str):
        student['created_at'] = datetime.fromisoformat(student['created_at'])
    
    return student

@api_router.put("/students/{student_id}", response_model=Student)
async def update_student(student_id: str, input: StudentUpdate):
    """Update data siswa"""
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Siswa tidak ditemukan")
    
    # Check if new NISN already exists
    if input.nisn and input.nisn != student['nisn']:
        existing = await db.students.find_one({"nisn": input.nisn}, {"_id": 0})
        if existing:
            raise HTTPException(status_code=400, detail="NISN sudah digunakan siswa lain")
    
    update_data = {k: v for k, v in input.model_dump().items() if v is not None}
    
    if update_data:
        await db.students.update_one({"id": student_id}, {"$set": update_data})
    
    updated_student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if isinstance(updated_student['created_at'], str):
        updated_student['created_at'] = datetime.fromisoformat(updated_student['created_at'])
    
    return updated_student

@api_router.delete("/students/{student_id}")
async def delete_student(student_id: str):
    """Hapus siswa"""
    result = await db.students.delete_one({"id": student_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Siswa tidak ditemukan")
    
    # Hapus juga data absensi siswa
    await db.attendance.delete_many({"student_id": student_id})
    
    return {"message": "Siswa berhasil dihapus"}

@api_router.get("/students/{student_id}/qrcode")
async def get_student_qrcode(student_id: str):
    """Generate QR code untuk siswa"""
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Siswa tidak ditemukan")
    
    qr_data = generate_qr_code(student['nisn'])
    
    return {
        "student_id": student_id,
        "nisn": student['nisn'],
        "nama": student['nama'],
        "qr_code": qr_data
    }


# ============ ATTENDANCE ENDPOINTS ============

@api_router.post("/attendance", response_model=Attendance)
async def create_attendance(input: AttendanceCreate):
    """Submit absensi siswa"""
    # Get student info
    student = await db.students.find_one({"id": input.student_id}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Siswa tidak ditemukan")
    
    # Check if already attended today
    today = date.today().isoformat()
    existing = await db.attendance.find_one({
        "student_id": input.student_id,
        "tanggal": today
    }, {"_id": 0})
    
    if existing:
        raise HTTPException(status_code=400, detail="Siswa sudah absen hari ini")
    
    attendance = Attendance(
        student_id=input.student_id,
        student_name=student['nama'],
        student_nisn=student['nisn'],
        student_class=student['kelas'],
        tanggal=today,
        status=input.status
    )
    
    doc = attendance.model_dump()
    doc['waktu'] = doc['waktu'].isoformat()
    
    await db.attendance.insert_one(doc)
    return attendance

@api_router.get("/attendance", response_model=List[Attendance])
async def get_attendance(
    tanggal: Optional[str] = None,
    kelas: Optional[str] = None,
    status: Optional[str] = None
):
    """Get data absensi dengan filter"""
    query = {}
    
    if tanggal:
        query['tanggal'] = tanggal
    if kelas:
        query['student_class'] = kelas
    if status:
        query['status'] = status
    
    attendance_list = await db.attendance.find(query, {"_id": 0}).sort("waktu", -1).to_list(1000)
    
    for att in attendance_list:
        if isinstance(att['waktu'], str):
            att['waktu'] = datetime.fromisoformat(att['waktu'])
    
    return attendance_list

@api_router.get("/attendance/stats")
async def get_attendance_stats(tanggal: Optional[str] = None):
    """Get statistik absensi"""
    query = {}
    if tanggal:
        query['tanggal'] = tanggal
    
    attendance_list = await db.attendance.find(query, {"_id": 0}).to_list(10000)
    
    total = len(attendance_list)
    hadir = len([a for a in attendance_list if a['status'] == 'hadir'])
    izin = len([a for a in attendance_list if a['status'] == 'izin'])
    sakit = len([a for a in attendance_list if a['status'] == 'sakit'])
    alpa = len([a for a in attendance_list if a['status'] == 'alpa'])
    
    # Get total students
    total_students = await db.students.count_documents({})
    
    return {
        "tanggal": tanggal or date.today().isoformat(),
        "total_siswa": total_students,
        "total_absen": total,
        "hadir": hadir,
        "izin": izin,
        "sakit": sakit,
        "alpa": alpa,
        "persentase_kehadiran": round((hadir / total * 100) if total > 0 else 0, 2)
    }

@api_router.get("/attendance/export")
async def export_attendance(tanggal: Optional[str] = None):
    """Export data absensi ke Excel"""
    query = {}
    if tanggal:
        query['tanggal'] = tanggal
    
    attendance_list = await db.attendance.find(query, {"_id": 0}).sort("waktu", -1).to_list(10000)
    
    # Create workbook
    wb = Workbook()
    ws = wb.active
    ws.title = "Data Absensi"
    
    # Header styling
    header_fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
    header_font = Font(bold=True, color="FFFFFF")
    
    # Headers
    headers = ["No", "NISN", "Nama", "Kelas", "Tanggal", "Status", "Waktu"]
    for col, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=header)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")
    
    # Data
    for idx, att in enumerate(attendance_list, 1):
        waktu = att['waktu']
        if isinstance(waktu, str):
            waktu = datetime.fromisoformat(waktu)
        
        ws.cell(row=idx+1, column=1, value=idx)
        ws.cell(row=idx+1, column=2, value=att['student_nisn'])
        ws.cell(row=idx+1, column=3, value=att['student_name'])
        ws.cell(row=idx+1, column=4, value=att['student_class'])
        ws.cell(row=idx+1, column=5, value=att['tanggal'])
        ws.cell(row=idx+1, column=6, value=att['status'].upper())
        ws.cell(row=idx+1, column=7, value=waktu.strftime("%Y-%m-%d %H:%M:%S"))
    
    # Adjust column widths
    ws.column_dimensions['A'].width = 5
    ws.column_dimensions['B'].width = 15
    ws.column_dimensions['C'].width = 25
    ws.column_dimensions['D'].width = 12
    ws.column_dimensions['E'].width = 12
    ws.column_dimensions['F'].width = 10
    ws.column_dimensions['G'].width = 20
    
    # Save to BytesIO
    output = BytesIO()
    wb.save(output)
    output.seek(0)
    
    filename = f"absensi_{tanggal or date.today().isoformat()}.xlsx"
    
    return Response(
        content=output.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


# ============ ADMIN ENDPOINTS ============

@api_router.post("/admin/login")
async def admin_login(input: AdminLogin):
    """Login admin (simple auth)"""
    # Simple hardcoded admin for MVP
    # TODO: Implement proper authentication with JWT
    if input.username == "admin" and input.password == "admin123":
        return {
            "success": True,
            "username": input.username,
            "message": "Login berhasil"
        }
    else:
        raise HTTPException(status_code=401, detail="Username atau password salah")


# ============ ROOT ENDPOINT ============

@api_router.get("/")
async def root():
    return {"message": "API Absensi Siswa"}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
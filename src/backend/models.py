import os
import uuid
from datetime import datetime, timezone
from typing import Optional, List
from sqlalchemy import create_engine, Column, String, Integer, Float, Boolean, Text, DateTime, ForeignKey
from sqlalchemy.orm import declarative_base, sessionmaker, relationship
from pydantic import BaseModel, ConfigDict
import bcrypt

Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False) # admin, designer, manager, approver

class Agent(Base):
    __tablename__ = "agents"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    specialization = Column(String, nullable=False)
    system_prompt = Column(Text, nullable=False)
    model = Column(String, default="openai/gpt-oss-20b")
    temperature = Column(Float, default=0.7)
    reasoning_effort = Column(String, default="low")
    allowed_tools = Column(Text, default="[]") # JSON list of tool names
    max_tokens = Column(Integer, default=2048)

class Workflow(Base):
    __tablename__ = "workflows"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    goal = Column(Text, nullable=False)
    status = Column(String, default="draft") # draft, running, paused, failed, completed
    owner_id = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    tasks = relationship("Task", back_populates="workflow", cascade="all, delete-orphan")

class Task(Base):
    __tablename__ = "tasks"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    workflow_id = Column(String, ForeignKey("workflows.id"), nullable=False)
    description = Column(Text, nullable=False)
    agent_id = Column(String, ForeignKey("agents.id"), nullable=False)
    status = Column(String, default="pending") # pending, running, waiting_approval, success, failed, skipped
    depends_on = Column(Text, default="[]") # JSON list of task IDs
    requires_approval = Column(Boolean, default=False)
    output = Column(Text, nullable=True)
    retries = Column(Integer, default=0)
    error = Column(Text, nullable=True)
    tokens_used = Column(Integer, default=0)
    workflow = relationship("Workflow", back_populates="tasks")

class ApprovalRequest(Base):
    __tablename__ = "approval_requests"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    task_id = Column(String, ForeignKey("tasks.id"), nullable=False)
    pending_action = Column(Text, nullable=False)
    status = Column(String, default="pending") # pending, approved, rejected, edited
    edited_payload = Column(Text, nullable=True)
    decided_by = Column(String, nullable=True)

class RunLog(Base):
    __tablename__ = "run_logs"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    workflow_id = Column(String, nullable=False, index=True)
    task_id = Column(String, nullable=True)
    level = Column(String, default="INFO")
    message = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class Checkpoint(Base):
    __tablename__ = "checkpoints"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    workflow_id = Column(String, nullable=False, index=True)
    task_id = Column(String, nullable=False)
    state_json = Column(Text, nullable=False)

# Pydantic Schemas
class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str

class LoginRequest(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

class AgentSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: Optional[str] = None
    name: str
    specialization: str
    system_prompt: str
    model: str = "openai/gpt-oss-20b"
    temperature: float = 0.7
    reasoning_effort: str = "low"
    allowed_tools: List[str] = []
    max_tokens: int = 2048

class TaskSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: Optional[str] = None
    workflow_id: Optional[str] = None
    description: str
    agent_id: str
    status: str = "pending"
    depends_on: List[str] = []
    requires_approval: bool = False
    output: Optional[str] = None
    retries: int = 0
    error: Optional[str] = None
    tokens_used: int = 0

class WorkflowCreateRequest(BaseModel):
    goal: str

class WorkflowSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    goal: str
    status: str
    owner_id: str
    created_at: datetime
    tasks: List[TaskSchema] = []

class ApprovalDecisionRequest(BaseModel):
    action: str # "approve", "reject", "edit"
    edited_payload: Optional[str] = None

class ApprovalRequestSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    pending_action: str
    status: str
    edited_payload: Optional[str] = None
    decided_by: Optional[str] = None

class RunLogSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    workflow_id: str
    task_id: Optional[str] = None
    level: str
    message: str
    timestamp: datetime

# Database engine & session
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "athena.db")
DATABASE_URL = f"sqlite:///{DB_PATH}"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

def init_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(User).count() == 0:
            demo_users = [
                User(id="user-admin", name="Admin User", email="admin@athena.ai", password_hash=hash_password("admin123"), role="admin"),
                User(id="user-designer", name="Workflow Designer", email="designer@athena.ai", password_hash=hash_password("designer123"), role="designer"),
                User(id="user-manager", name="Project Manager", email="manager@athena.ai", password_hash=hash_password("manager123"), role="manager"),
                User(id="user-approver", name="Executive Approver", email="approver@athena.ai", password_hash=hash_password("approver123"), role="approver"),
            ]
            db.add_all(demo_users)
            db.commit()

        if db.query(Agent).count() == 0:
            seed_agents = [
                Agent(
                    id="agent-researcher",
                    name="Researcher",
                    specialization="Information Gathering & Web Search",
                    system_prompt="You are an expert researcher. Gather accurate facts, citations, and data on the topic.",
                    model="openai/gpt-oss-20b",
                    temperature=0.3,
                    reasoning_effort="low",
                    allowed_tools='["web_search", "read_file"]',
                    max_tokens=2048
                ),
                Agent(
                    id="agent-analyst",
                    name="Analyst",
                    specialization="Data Synthesis & Fact Extraction",
                    system_prompt="You are an analytical specialist. Analyze research data, extract key insights, and find patterns.",
                    model="openai/gpt-oss-20b",
                    temperature=0.4,
                    reasoning_effort="low",
                    allowed_tools='["read_file"]',
                    max_tokens=2048
                ),
                Agent(
                    id="agent-writer",
                    name="Writer",
                    specialization="Report Generation & Drafting",
                    system_prompt="You are a professional technical writer. Synthesize insights into a coherent, structured markdown report.",
                    model="openai/gpt-oss-20b",
                    temperature=0.7,
                    reasoning_effort="low",
                    allowed_tools='["write_file"]',
                    max_tokens=3000
                ),
                Agent(
                    id="agent-reviewer",
                    name="Reviewer",
                    specialization="Quality Assessment & Fact Checking",
                    system_prompt="You are a meticulous reviewer. Verify report structure, critique tone, check completeness, and finalize output.",
                    model="openai/gpt-oss-20b",
                    temperature=0.2,
                    reasoning_effort="low",
                    allowed_tools='["read_file", "send_email_mock"]',
                    max_tokens=2048
                ),
            ]
            db.add_all(seed_agents)
            db.commit()
    finally:
        db.close()

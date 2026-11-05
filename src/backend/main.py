import os
import json
import asyncio
from datetime import datetime, timedelta, timezone
from typing import Optional, List, Dict
from contextlib import asynccontextmanager
import jwt
from fastapi import FastAPI, Depends, HTTPException, status, WebSocket, WebSocketDisconnect, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from dotenv import load_dotenv

from models import (
    init_db, get_db, SessionLocal, User, Agent, Workflow, Task, ApprovalRequest, RunLog, Checkpoint,
    UserOut, LoginRequest, TokenResponse, AgentSchema, TaskSchema, WorkflowSchema,
    WorkflowCreateRequest, ApprovalDecisionRequest, ApprovalRequestSchema, RunLogSchema,
    verify_password
)
from llm import call_llm, DEFAULT_MODEL
from orchestrator import orchestrate_goal, validate_task_graph
from executor import run_workflow, set_ws_broadcaster, get_downstream_task_ids, notify_event

load_dotenv()

JWT_SECRET = os.getenv("JWT_SECRET", "super-secret-jwt-key-team-athena-2026")
JWT_ALGORITHM = "HS256"
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

# WebSocket Connection Manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, workflow_id: str, websocket: WebSocket):
        await websocket.accept()
        if workflow_id not in self.active_connections:
            self.active_connections[workflow_id] = []
        self.active_connections[workflow_id].append(websocket)

    def disconnect(self, workflow_id: str, websocket: WebSocket):
        if workflow_id in self.active_connections:
            self.active_connections[workflow_id] = [ws for ws in self.active_connections[workflow_id] if ws != websocket]

    async def broadcast(self, workflow_id: str, message: dict):
        if workflow_id in self.active_connections:
            disconnected = []
            for connection in self.active_connections[workflow_id]:
                try:
                    await connection.send_json(message)
                except Exception:
                    disconnected.append(connection)
            for dead in disconnected:
                self.disconnect(workflow_id, dead)

ws_manager = ConnectionManager()
set_ws_broadcaster(ws_manager.broadcast)

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield

app = FastAPI(title="Athena AI Agent Workflow Orchestrator", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(hours=24))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id: str = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
    except Exception:
        raise HTTPException(status_code=401, detail="Could not validate credentials")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

def require_roles(*allowed_roles: str):
    def role_checker(user: User = Depends(get_current_user)):
        if user.role != "admin" and user.role not in allowed_roles:
            raise HTTPException(status_code=403, detail="Forbidden: insufficient permissions")
        return user
    return role_checker

@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "app": "Athena",
        "version": "1.0.0",
        "default_model": DEFAULT_MODEL
    }

@app.post("/auth/login", response_model=TokenResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(data={"sub": user.id, "role": user.role})
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))

@app.get("/auth/me", response_model=UserOut)
def get_me(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)

# Agent APIs
@app.get("/agents")
def list_agents(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    agents = db.query(Agent).all()
    res = []
    for a in agents:
        res.append({
            "id": a.id,
            "name": a.name,
            "specialization": a.specialization,
            "system_prompt": a.system_prompt,
            "model": a.model,
            "temperature": a.temperature,
            "reasoning_effort": a.reasoning_effort,
            "allowed_tools": json.loads(a.allowed_tools or "[]"),
            "max_tokens": a.max_tokens
        })
    return res

@app.post("/agents", dependencies=[Depends(require_roles("admin", "designer"))])
def create_agent(agent_data: AgentSchema, db: Session = Depends(get_db)):
    new_agent = Agent(
        name=agent_data.name,
        specialization=agent_data.specialization,
        system_prompt=agent_data.system_prompt,
        model=agent_data.model,
        temperature=agent_data.temperature,
        reasoning_effort=agent_data.reasoning_effort,
        allowed_tools=json.dumps(agent_data.allowed_tools),
        max_tokens=agent_data.max_tokens
    )
    db.add(new_agent)
    db.commit()
    db.refresh(new_agent)
    return {"message": "Agent created", "id": new_agent.id}

@app.put("/agents/{agent_id}", dependencies=[Depends(require_roles("admin", "designer"))])
def update_agent(agent_id: str, agent_data: AgentSchema, db: Session = Depends(get_db)):
    agent = db.query(Agent).filter(Agent.id == agent_id).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    agent.name = agent_data.name
    agent.specialization = agent_data.specialization
    agent.system_prompt = agent_data.system_prompt
    agent.model = agent_data.model
    agent.temperature = agent_data.temperature
    agent.reasoning_effort = agent_data.reasoning_effort
    agent.allowed_tools = json.dumps(agent_data.allowed_tools)
    agent.max_tokens = agent_data.max_tokens
    db.commit()
    return {"message": "Agent updated"}

@app.delete("/agents/{agent_id}", dependencies=[Depends(require_roles("admin"))])
def delete_agent(agent_id: str, db: Session = Depends(get_db)):
    agent = db.query(Agent).filter(Agent.id == agent_id).first()
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    db.delete(agent)
    db.commit()
    return {"message": "Agent deleted"}

# Workflow Orchestration APIs
@app.post("/workflows")
async def create_workflow(
    req: WorkflowCreateRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "designer", "manager"))
):
    agents = db.query(Agent).all()
    valid_agent_ids = {a.id for a in agents}
    
    # AI orchestrator produces structured DAG with validation and retry
    plan, tokens = await orchestrate_goal(req.goal, valid_agent_ids)
    
    wf = Workflow(goal=req.goal, status="draft", owner_id=user.id)
    db.add(wf)
    db.commit()
    db.refresh(wf)

    # Map plan task_ids (e.g. task_1) to persistent DB tasks
    id_map = {}
    for item in plan.tasks:
        db_task = Task(
            workflow_id=wf.id,
            description=item.description,
            agent_id=item.agent_id,
            status="pending",
            requires_approval=item.requires_approval
        )
        db.add(db_task)
        db.commit()
        db.refresh(db_task)
        id_map[item.task_id] = db_task.id

    # Translate and persist dependencies
    for item in plan.tasks:
        actual_id = id_map[item.task_id]
        t = db.query(Task).filter(Task.id == actual_id).first()
        translated_deps = [id_map[d] for d in item.depends_on if d in id_map]
        t.depends_on = json.dumps(translated_deps)
        db.commit()

    db.add(RunLog(workflow_id=wf.id, level="INFO", message=f"Goal orchestrated into {len(plan.tasks)} DAG tasks."))
    db.commit()

    # Automatically start execution in the background
    background_tasks.add_task(run_workflow, wf.id, SessionLocal)

    return {"workflow_id": wf.id, "status": "running", "tasks_count": len(plan.tasks)}

@app.get("/workflows")
def list_workflows(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    wfs = db.query(Workflow).order_by(Workflow.created_at.desc()).all()
    results = []
    for w in wfs:
        results.append({
            "id": w.id,
            "goal": w.goal,
            "status": w.status,
            "owner_id": w.owner_id,
            "created_at": w.created_at.isoformat(),
            "tasks_count": len(w.tasks)
        })
    return results

@app.get("/workflows/{workflow_id}")
def get_workflow(workflow_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    w = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not w:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    tasks_data = []
    for t in w.tasks:
        tasks_data.append({
            "id": t.id,
            "workflow_id": t.workflow_id,
            "description": t.description,
            "agent_id": t.agent_id,
            "status": t.status,
            "depends_on": json.loads(t.depends_on or "[]"),
            "requires_approval": t.requires_approval,
            "output": t.output,
            "retries": t.retries,
            "error": t.error,
            "tokens_used": t.tokens_used
        })

    logs = db.query(RunLog).filter(RunLog.workflow_id == workflow_id).order_by(RunLog.timestamp.asc()).all()
    logs_data = [{
        "id": l.id,
        "workflow_id": l.workflow_id,
        "task_id": l.task_id,
        "level": l.level,
        "message": l.message,
        "timestamp": l.timestamp.isoformat()
    } for l in logs]

    return {
        "id": w.id,
        "goal": w.goal,
        "status": w.status,
        "owner_id": w.owner_id,
        "created_at": w.created_at.isoformat(),
        "tasks": tasks_data,
        "logs": logs_data
    }

@app.post("/workflows/{workflow_id}/run")
def trigger_run(workflow_id: str, background_tasks: BackgroundTasks, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    w = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not w:
        raise HTTPException(status_code=404, detail="Workflow not found")
    background_tasks.add_task(run_workflow, workflow_id, SessionLocal)
    return {"message": "Workflow run started", "status": "running"}

@app.post("/workflows/{workflow_id}/pause")
def pause_workflow(workflow_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    w = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not w:
        raise HTTPException(status_code=404, detail="Workflow not found")
    w.status = "paused"
    db.commit()
    return {"message": "Workflow paused", "status": "paused"}

@app.post("/workflows/{workflow_id}/tasks/{task_id}/retry")
def retry_failed_task(workflow_id: str, task_id: str, background_tasks: BackgroundTasks, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    w = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not w:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    target_task = db.query(Task).filter(Task.id == task_id, Task.workflow_id == workflow_id).first()
    if not target_task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Reset target task and only its downstream tasks
    downstream_ids = get_downstream_task_ids(w.tasks, task_id)
    affected_ids = downstream_ids.union({task_id})

    for t in w.tasks:
        if t.id in affected_ids:
            t.status = "pending"
            t.output = None
            t.error = None
            t.retries = 0

    w.status = "running"
    db.add(RunLog(workflow_id=workflow_id, task_id=task_id, level="INFO", message=f"Retrying task and {len(downstream_ids)} downstream dependencies."))
    db.commit()

    background_tasks.add_task(run_workflow, workflow_id, SessionLocal)
    return {"message": f"Reset task {task_id} and {len(downstream_ids)} downstream tasks", "status": "running"}

@app.get("/workflows/{workflow_id}/report")
def download_final_report(workflow_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    w = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not w:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    # Synthesize complete report document from task outputs
    lines = [f"# Autonomous Execution Report: {w.goal}\n", f"**Status:** {w.status.upper()} | **Date:** {w.created_at.strftime('%Y-%m-%d %H:%M UTC')}\n", "---\n"]
    for t in w.tasks:
        agent = db.query(Agent).filter(Agent.id == t.agent_id).first()
        agent_name = agent.name if agent else "Agent"
        lines.append(f"## {agent_name}: {t.description}\n")
        lines.append(t.output or "_No output recorded_")
        lines.append("\n---\n")
    
    return {"markdown": "\n".join(lines), "goal": w.goal, "status": w.status}

# Human Approval APIs
@app.get("/approvals")
def get_approvals(db: Session = Depends(get_db), user: User = Depends(require_roles("admin", "approver", "manager"))):
    pending = db.query(ApprovalRequest).filter(ApprovalRequest.status == "pending").all()
    results = []
    for a in pending:
        task = db.query(Task).filter(Task.id == a.task_id).first()
        results.append({
            "id": a.id,
            "task_id": a.task_id,
            "workflow_id": task.workflow_id if task else None,
            "pending_action": a.pending_action,
            "status": a.status,
            "task_description": task.description if task else "",
            "task_output": task.output if task else ""
        })
    return results

@app.post("/approvals/{approval_id}/decide")
def decide_approval(
    approval_id: str,
    decision: ApprovalDecisionRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "approver"))
):
    approval = db.query(ApprovalRequest).filter(ApprovalRequest.id == approval_id).first()
    if not approval or approval.status != "pending":
        raise HTTPException(status_code=404, detail="Pending approval request not found")

    task = db.query(Task).filter(Task.id == approval.task_id).first()
    wf = db.query(Workflow).filter(Workflow.id == task.workflow_id).first()
    approval.decided_by = user.email

    if decision.action == "approve":
        approval.status = "approved"
        task.status = "success"
        wf.status = "running"
        db.add(RunLog(workflow_id=wf.id, task_id=task.id, level="INFO", message=f"Approved by {user.name}"))
        db.commit()
        background_tasks.add_task(run_workflow, wf.id, SessionLocal)
        return {"message": "Approved and resumed"}

    elif decision.action == "edit":
        approval.status = "edited"
        approval.edited_payload = decision.edited_payload
        task.output = decision.edited_payload
        task.status = "success"
        wf.status = "running"
        db.add(RunLog(workflow_id=wf.id, task_id=task.id, level="INFO", message=f"Edited and approved by {user.name}"))
        db.commit()
        background_tasks.add_task(run_workflow, wf.id, SessionLocal)
        return {"message": "Edited and resumed"}

    elif decision.action == "reject":
        approval.status = "rejected"
        task.status = "failed"
        task.error = "Rejected during human review"
        wf.status = "failed"
        db.add(RunLog(workflow_id=wf.id, task_id=task.id, level="WARNING", message=f"Rejected by {user.name}"))
        db.commit()
        return {"message": "Workflow rejected"}

    raise HTTPException(status_code=400, detail="Invalid decision action")

# WebSocket Endpoint for real-time workflow telemetry
@app.websocket("/ws/workflows/{workflow_id}")
async def websocket_workflow_stream(websocket: WebSocket, workflow_id: str):
    await ws_manager.connect(workflow_id, websocket)
    try:
        while True:
            # Keep socket alive and respond to heartbeats
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(workflow_id, websocket)

@app.post("/test/llm")
async def test_llm_call(prompt: str = "Explain DAG workflows in 1 sentence", user: User = Depends(get_current_user)):
    output, tokens = await call_llm(
        messages=[{"role": "user", "content": prompt}],
        system_prompt="You are a helpful workflow assistant. Answer concisely."
    )
    return {"prompt": prompt, "output": output, "tokens_used": tokens}

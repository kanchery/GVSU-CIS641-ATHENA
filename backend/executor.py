import json
import asyncio
from typing import Dict, List, Set, Any, Optional
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from models import Workflow, Task, ApprovalRequest, RunLog, Checkpoint, Agent
from agents import run_agent_task

MAX_STEPS = 25
MAX_RUN_TOKENS = 50000

# Event broadcast hook for real-time WebSockets
ws_broadcaster = None

def set_ws_broadcaster(broadcaster):
    global ws_broadcaster
    ws_broadcaster = broadcaster

async def notify_event(workflow_id: str, event_type: str, data: dict):
    if ws_broadcaster:
        try:
            await ws_broadcaster(workflow_id, {"type": event_type, "data": data, "timestamp": datetime.now(timezone.utc).isoformat()})
        except Exception:
            pass

def get_downstream_task_ids(tasks: List[Task], root_task_id: str) -> Set[str]:
    # Find all tasks that depend directly or transitively on root_task_id
    downstream = set()
    queue = [root_task_id]
    
    adj = {t.id: [] for t in tasks}
    for t in tasks:
        deps = json.loads(t.depends_on or "[]")
        for d in deps:
            if d in adj:
                adj[d].append(t.id)

    while queue:
        curr = queue.pop(0)
        for child in adj.get(curr, []):
            if child not in downstream:
                downstream.add(child)
                queue.append(child)
    return downstream

async def execute_single_task(
    workflow: Workflow,
    task: Task,
    agent: Agent,
    upstream_context: Dict[str, str],
    db: Session
) -> bool:
    task.status = "running"
    db.commit()
    await notify_event(workflow.id, "task_update", {"task_id": task.id, "status": "running"})

    # Task execution with exponential backoff retries
    max_retries = 3
    success = False
    last_error = ""

    for attempt in range(max_retries):
        try:
            output, tokens = await run_agent_task(
                agent=agent,
                task_description=task.description,
                upstream_context=upstream_context,
                workflow_id=workflow.id,
                task_id=task.id,
                db=db
            )
            task.output = output
            task.tokens_used += tokens
            task.retries = attempt
            success = True
            break
        except Exception as e:
            last_error = str(e)
            task.retries = attempt + 1
            db.add(RunLog(workflow_id=workflow.id, task_id=task.id, level="WARNING", message=f"Attempt {attempt + 1} failed: {last_error}"))
            db.commit()
            if attempt < max_retries - 1:
                await asyncio.sleep(1.5 ** attempt)

    if not success:
        task.status = "failed"
        task.error = last_error
        db.commit()
        await notify_event(workflow.id, "task_update", {"task_id": task.id, "status": "failed", "error": last_error})
        return False

    # Check if task requires human approval gate
    if task.requires_approval:
        task.status = "waiting_approval"
        approval = ApprovalRequest(
            task_id=task.id,
            pending_action=f"Human sign-off required for {agent.name} review output",
            status="pending"
        )
        workflow.status = "paused"
        db.add(approval)
        db.add(RunLog(workflow_id=workflow.id, task_id=task.id, level="INFO", message="Task paused: awaiting human approver decision."))
        db.commit()
        await notify_event(workflow.id, "workflow_paused", {"task_id": task.id, "approval_id": approval.id})
        await notify_event(workflow.id, "task_update", {"task_id": task.id, "status": "waiting_approval"})
        return True

    # Mark success and save state checkpoint
    task.status = "success"
    task.error = None
    
    # Checkpoint task state
    checkpoint = Checkpoint(
        workflow_id=workflow.id,
        task_id=task.id,
        state_json=json.dumps({"output": task.output, "tokens": task.tokens_used})
    )
    db.add(checkpoint)
    db.commit()

    await notify_event(workflow.id, "task_update", {"task_id": task.id, "status": "success", "output": task.output, "tokens": task.tokens_used})
    return True

async def run_workflow(workflow_id: str, db_factory) -> None:
    db = db_factory()
    try:
        workflow = db.query(Workflow).filter(Workflow.id == workflow_id).first()
        if not workflow or workflow.status in ("completed", "failed"):
            return

        workflow.status = "running"
        db.commit()
        await notify_event(workflow_id, "workflow_update", {"status": "running"})

        steps = 0
        total_tokens = sum(t.tokens_used for t in workflow.tasks)

        # Execution loop: executes waves of independent tasks concurrently
        while steps < MAX_STEPS:
            steps += 1
            db.refresh(workflow)

            # Cap tokens safeguard
            total_tokens = sum(t.tokens_used for t in workflow.tasks)
            if total_tokens > MAX_RUN_TOKENS:
                workflow.status = "failed"
                db.add(RunLog(workflow_id=workflow_id, level="ERROR", message=f"Token cap exceeded ({total_tokens} > {MAX_RUN_TOKENS})"))
                db.commit()
                await notify_event(workflow_id, "workflow_update", {"status": "failed", "error": "Token limit exceeded"})
                return

            tasks = db.query(Task).filter(Task.workflow_id == workflow_id).all()
            completed_task_ids = {t.id for t in tasks if t.status == "success"}
            outputs = {t.id: t.output or "" for t in tasks if t.status == "success"}

            # Check if workflow is paused at an approval gate
            if any(t.status == "waiting_approval" for t in tasks):
                workflow.status = "paused"
                db.commit()
                return

            # Check if any task permanently failed
            if any(t.status == "failed" for t in tasks):
                workflow.status = "failed"
                db.commit()
                await notify_event(workflow_id, "workflow_update", {"status": "failed"})
                return

            # Identify tasks ready to run (pending and all dependencies succeeded)
            ready_tasks = []
            for t in tasks:
                if t.status == "pending":
                    deps = json.loads(t.depends_on or "[]")
                    if all(d in completed_task_ids for d in deps):
                        ready_tasks.append(t)

            # If no tasks ready and all are successful, workflow is complete!
            if not ready_tasks:
                if len(completed_task_ids) == len(tasks):
                    workflow.status = "completed"
                    db.add(RunLog(workflow_id=workflow_id, level="INFO", message="Workflow completed all tasks successfully."))
                    db.commit()
                    await notify_event(workflow_id, "workflow_update", {"status": "completed"})
                return

            # Parallel execution: run all independent ready tasks concurrently
            async def run_wrapper(t: Task):
                # Fresh local session for thread safety in concurrent tasks
                local_db = db_factory()
                try:
                    local_task = local_db.query(Task).filter(Task.id == t.id).first()
                    local_wf = local_db.query(Workflow).filter(Workflow.id == workflow_id).first()
                    agent = local_db.query(Agent).filter(Agent.id == local_task.agent_id).first()
                    deps = json.loads(local_task.depends_on or "[]")
                    ctx = {d: outputs.get(d, "") for d in deps}
                    return await execute_single_task(local_wf, local_task, agent, ctx, local_db)
                finally:
                    local_db.close()

            results = await asyncio.gather(*[run_wrapper(t) for t in ready_tasks])
            if False in results:
                db.refresh(workflow)
                workflow.status = "failed"
                db.commit()
                await notify_event(workflow_id, "workflow_update", {"status": "failed"})
                return

        # Cap steps safeguard
        if steps >= MAX_STEPS:
            workflow.status = "failed"
            db.add(RunLog(workflow_id=workflow_id, level="ERROR", message=f"Max execution steps reached ({MAX_STEPS})"))
            db.commit()
            await notify_event(workflow_id, "workflow_update", {"status": "failed", "error": "Max steps reached"})

    finally:
        db.close()


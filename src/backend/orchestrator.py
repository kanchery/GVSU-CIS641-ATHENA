from typing import List, Set, Tuple
from collections import deque, defaultdict
from pydantic import BaseModel, Field
from llm import call_llm

class TaskPlanItem(BaseModel):
    task_id: str = Field(description="Unique task identifier, e.g. task_1")
    description: str = Field(description="Specific actionable description of the task")
    agent_id: str = Field(description="ID of the assigned agent (agent-researcher, agent-analyst, agent-writer, agent-reviewer)")
    depends_on: List[str] = Field(default_factory=list, description="List of task_ids this task depends on")
    requires_approval: bool = Field(default=False, description="Whether this task needs human sign-off before completion")

class TaskGraphPlan(BaseModel):
    tasks: List[TaskPlanItem] = Field(description="DAG list of planned tasks")

def validate_task_graph(plan: TaskGraphPlan, valid_agent_ids: Set[str]) -> List[str]:
    errors = []
    task_ids = {t.task_id for t in plan.tasks}
    
    if not plan.tasks:
        return ["Task graph plan is empty."]

    # 1. Check for duplicate IDs
    if len(task_ids) != len(plan.tasks):
        errors.append("Duplicate task_ids found in the graph plan.")

    # 2. Check for missing dependencies and agent existence
    graph = defaultdict(list)
    in_degree = {t.task_id: 0 for t in plan.tasks}

    for t in plan.tasks:
        if t.agent_id not in valid_agent_ids:
            errors.append(f"Task '{t.task_id}' assigned to unknown agent '{t.agent_id}'. Valid agents: {sorted(list(valid_agent_ids))}")
        
        for dep in t.depends_on:
            if dep == t.task_id:
                errors.append(f"Task '{t.task_id}' cannot depend on itself.")
            elif dep not in task_ids:
                errors.append(f"Task '{t.task_id}' depends on missing task '{dep}'.")
            else:
                graph[dep].append(t.task_id)
                in_degree[t.task_id] += 1

    # 3. Detect cycles using Kahn's algorithm
    queue = deque([node for node, deg in in_degree.items() if deg == 0])
    visited_count = 0
    while queue:
        curr = queue.popleft()
        visited_count += 1
        for neighbor in graph[curr]:
            in_degree[neighbor] -= 1
            if in_degree[neighbor] == 0:
                queue.append(neighbor)

    if visited_count != len(plan.tasks):
        errors.append("Cycle detected in task dependencies; graph must be an acyclic DAG.")

    return errors

async def orchestrate_goal(goal: str, valid_agent_ids: Set[str]) -> Tuple[TaskGraphPlan, int]:
    system_prompt = (
        "You are an expert AI Workflow Orchestrator (Athena). "
        "Decompose the user's high-level goal into a directed acyclic graph (DAG) of specialized tasks. "
        "Available agents: agent-researcher, agent-analyst, agent-writer, agent-reviewer. "
        "Assign tasks logically: Researcher gathers facts -> Analyst synthesizes -> Writer drafts -> Reviewer inspects. "
        "Reviewer should have requires_approval=True for human sign-off. "
        "Return strict JSON matching the schema."
    )
    
    history = [{"role": "user", "content": f"Create an optimal task graph for goal: {goal}"}]
    total_tokens = 0

    # Retry loop with error feedback
    for attempt in range(3):
        plan_obj, tokens = await call_llm(
            messages=history,
            response_model=TaskGraphPlan,
            system_prompt=system_prompt,
            temperature=0.3
        )
        total_tokens += tokens
        
        errors = validate_task_graph(plan_obj, valid_agent_ids)
        if not errors:
            return plan_obj, total_tokens

        # Feed back errors to LLM for correction
        error_msg = "Validation failed:\n" + "\n".join(errors) + "\nPlease correct the task graph and return valid JSON."
        history.append({"role": "assistant", "content": plan_obj.model_dump_json()})
        history.append({"role": "user", "content": error_msg})

    raise ValueError(f"Failed to generate a valid DAG after 3 attempts: {', '.join(errors)}")


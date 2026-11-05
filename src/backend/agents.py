import json
from typing import Tuple, Dict, Any
from sqlalchemy.orm import Session
from models import Agent, RunLog
from llm import call_llm
from tools import execute_tool

async def run_agent_task(
    agent: Agent,
    task_description: str,
    upstream_context: Dict[str, str],
    workflow_id: str,
    task_id: str,
    db: Session
) -> Tuple[str, int]:
    allowed = json.loads(agent.allowed_tools or "[]")
    
    # Execute primary tool if agent specialization matches tool capability
    tool_augmented_context = ""
    if "web_search" in allowed and "research" in agent.specialization.lower():
        ok, search_res = execute_tool("web_search", {"query": task_description}, allowed, workflow_id, task_id, db)
        if ok:
            tool_augmented_context += f"\nExternal Tool Findings:\n{search_res}\n"

    # Assemble upstream task outputs
    upstream_text = ""
    if upstream_context:
        upstream_text = "\n--- Context from Upstream Dependent Tasks ---\n"
        for dep_id, output in upstream_context.items():
            upstream_text += f"[Task {dep_id} Output]:\n{output}\n"

    user_message = (
        f"Task Description: {task_description}\n"
        f"{upstream_text}\n"
        f"{tool_augmented_context}\n"
        "Instructions: Synthesize all information directly into comprehensive, detailed markdown text with clear headings, bullet points, and actionable analysis. Do not output raw tool calls."
    )

    db.add(RunLog(workflow_id=workflow_id, task_id=task_id, level="INFO", message=f"Agent '{agent.name}' started processing."))
    db.commit()

    output, tokens = await call_llm(
        messages=[{"role": "user", "content": user_message}],
        system_prompt=agent.system_prompt,
        model=agent.model,
        temperature=agent.temperature,
        reasoning_effort=agent.reasoning_effort,
        max_tokens=agent.max_tokens
    )

    # Perform post-processing tool if allowed (e.g. writer writes report to file)
    if "write_file" in allowed and "writer" in agent.specialization.lower():
        execute_tool("write_file", {"filepath": f"report_{workflow_id[:8]}.md", "content": str(output)}, allowed, workflow_id, task_id, db)

    db.add(RunLog(workflow_id=workflow_id, task_id=task_id, level="INFO", message=f"Agent '{agent.name}' completed task. Tokens used: {tokens}"))
    db.commit()

    return str(output), tokens

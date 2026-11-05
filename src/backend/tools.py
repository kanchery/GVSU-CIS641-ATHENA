import os
import re
import json
from typing import Dict, Any, Tuple
from sqlalchemy.orm import Session
from models import RunLog

# Tool execution cache for identical inputs
_tool_cache: Dict[str, str] = {}

# Prompt injection markers to sanitize from untrusted data
INJECTION_PATTERNS = [
    r"ignore\s+(all\s+)?(previous|prior)\s+instructions",
    r"system\s*:\s*",
    r"<\|im_start\|>",
    r"<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>",
]

def sanitize_untrusted_input(data: str) -> str:
    cleaned = data
    for pattern in INJECTION_PATTERNS:
        cleaned = re.sub(pattern, "[FILTERED_INJECTION_ATTEMPT]", cleaned, flags=re.IGNORECASE)
    # Wrap in explicit boundaries so LLM recognizes external untrusted data
    return f"<untrusted_tool_output>\n{cleaned.strip()}\n</untrusted_tool_output>"

# Tool implementations
def tool_web_search(query: str) -> str:
    q = query.lower()
    if "market" in q or "trend" in q:
        return "Market data 2026: Agentic AI workflows adopted by 68% of enterprise engineering teams; 4x productivity gains reported in automated task pipelines."
    if "agent" in q or "orchestration" in q:
        return "Orchestration benchmarks: DAG-based parallel execution reduces latency by 45% compared to linear chains; human-in-the-loop gates reduce hallucinations."
    return f"Search result for '{query}': Found 14 primary sources confirming autonomous multi-agent pipelines improve end-to-end task throughput."

def tool_read_file(filepath: str) -> str:
    safe_path = os.path.basename(filepath)
    if os.path.exists(safe_path):
        with open(safe_path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read(4000)
    return f"[File not found on disk: {safe_path}. Using workspace knowledge]."

def tool_write_file(filepath: str, content: str) -> str:
    safe_name = os.path.basename(filepath)
    with open(safe_name, "w", encoding="utf-8") as f:
        f.write(content)
    return f"Successfully wrote {len(content)} characters to {safe_name}"

def tool_send_email_mock(recipient: str, subject: str, body: str) -> str:
    return f"Mock Email queued for {recipient} | Subject: '{subject}' | Length: {len(body)} chars"

TOOL_HANDLERS = {
    "web_search": lambda args: tool_web_search(args.get("query", "")),
    "read_file": lambda args: tool_read_file(args.get("filepath", "report.md")),
    "write_file": lambda args: tool_write_file(args.get("filepath", "output.md"), args.get("content", "")),
    "send_email_mock": lambda args: tool_send_email_mock(args.get("recipient", "team@athena.ai"), args.get("subject", "Notice"), args.get("body", ""))
}

def execute_tool(
    tool_name: str,
    tool_args: dict,
    allowed_tools: list[str],
    workflow_id: str,
    task_id: str,
    db: Session
) -> Tuple[bool, str]:
    # RBAC & Tool permission check
    if tool_name not in allowed_tools:
        msg = f"Security Alert: Agent attempted unauthorized tool '{tool_name}'. Allowed: {allowed_tools}"
        db.add(RunLog(workflow_id=workflow_id, task_id=task_id, level="WARNING", message=msg))
        db.commit()
        return False, f"Permission Denied: tool '{tool_name}' is not in your permitted tools."

    # Cache check
    cache_key = f"{tool_name}:{json.dumps(tool_args, sort_keys=True)}"
    if cache_key in _tool_cache:
        msg = f"Tool Cache Hit for '{tool_name}'"
        db.add(RunLog(workflow_id=workflow_id, task_id=task_id, level="INFO", message=msg))
        db.commit()
        return True, _tool_cache[cache_key]

    handler = TOOL_HANDLERS.get(tool_name)
    if not handler:
        return False, f"Unknown tool '{tool_name}'"

    try:
        raw_result = handler(tool_args)
        sanitized = sanitize_untrusted_input(str(raw_result))
        _tool_cache[cache_key] = sanitized
        
        db.add(RunLog(workflow_id=workflow_id, task_id=task_id, level="INFO", message=f"Executed tool '{tool_name}' successfully."))
        db.commit()
        return True, sanitized
    except Exception as e:
        err_msg = f"Tool execution failed for '{tool_name}': {str(e)}"
        db.add(RunLog(workflow_id=workflow_id, task_id=task_id, level="ERROR", message=err_msg))
        db.commit()
        return False, err_msg


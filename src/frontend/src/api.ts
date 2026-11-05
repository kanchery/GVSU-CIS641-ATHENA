export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface Agent {
  id: string;
  name: string;
  specialization: string;
  system_prompt: string;
  model: string;
  temperature: number;
  reasoning_effort: string;
  allowed_tools: string[];
  max_tokens: number;
}

export interface Task {
  id: string;
  workflow_id: string;
  description: string;
  agent_id: string;
  status: 'pending' | 'running' | 'waiting_approval' | 'success' | 'failed' | 'skipped';
  depends_on: string[];
  requires_approval: boolean;
  output: string | null;
  retries: number;
  error: string | null;
  tokens_used: number;
}

export interface RunLog {
  id: string;
  workflow_id: string;
  task_id: string | null;
  level: string;
  message: string;
  timestamp: string;
}

export interface Workflow {
  id: string;
  goal: string;
  status: 'draft' | 'running' | 'paused' | 'failed' | 'completed';
  owner_id: string;
  created_at: string;
  tasks_count?: number;
  tasks?: Task[];
  logs?: RunLog[];
}

export interface ApprovalRequest {
  id: string;
  task_id: string;
  workflow_id: string;
  pending_action: string;
  status: string;
  task_description: string;
  task_output: string;
}

const API_BASE = 'http://localhost:8000';

export function getStoredToken(): string | null {
  return localStorage.getItem('athena_token');
}

export function getStoredUser(): User | null {
  const u = localStorage.getItem('athena_user');
  return u ? JSON.parse(u) : null;
}

export function setSession(token: string, user: User) {
  localStorage.setItem('athena_token', token);
  localStorage.setItem('athena_user', JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem('athena_token');
  localStorage.removeItem('athena_user');
}

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'API request failed');
  }

  return res.json();
}

// API Endpoints
export const api = {
  login: async (email: string, password: string) => {
    return apiFetch<{ access_token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },
  getMe: async () => apiFetch<User>('/auth/me'),
  getAgents: async () => apiFetch<Agent[]>('/agents'),
  createAgent: async (agent: Partial<Agent>) =>
    apiFetch<{ id: string }>('/agents', {
      method: 'POST',
      body: JSON.stringify(agent),
    }),
  updateAgent: async (id: string, agent: Partial<Agent>) =>
    apiFetch<{ message: string }>(`/agents/${id}`, {
      method: 'PUT',
      body: JSON.stringify(agent),
    }),
  deleteAgent: async (id: string) =>
    apiFetch<{ message: string }>(`/agents/${id}`, { method: 'DELETE' }),
  getWorkflows: async () => apiFetch<Workflow[]>('/workflows'),
  getWorkflow: async (id: string) => apiFetch<Workflow>(`/workflows/${id}`),
  createWorkflow: async (goal: string) =>
    apiFetch<{ workflow_id: string; status: string; tasks_count: number }>('/workflows', {
      method: 'POST',
      body: JSON.stringify({ goal }),
    }),
  runWorkflow: async (id: string) =>
    apiFetch<{ message: string; status: string }>(`/workflows/${id}/run`, { method: 'POST' }),
  pauseWorkflow: async (id: string) =>
    apiFetch<{ message: string; status: string }>(`/workflows/${id}/pause`, { method: 'POST' }),
  retryTask: async (workflowId: string, taskId: string) =>
    apiFetch<{ message: string; status: string }>(`/workflows/${workflowId}/tasks/${taskId}/retry`, {
      method: 'POST',
    }),
  getReport: async (id: string) =>
    apiFetch<{ markdown: string; goal: string; status: string }>(`/workflows/${id}/report`),
  getApprovals: async () => apiFetch<ApprovalRequest[]>('/approvals'),
  decideApproval: async (id: string, action: 'approve' | 'reject' | 'edit', editedPayload?: string) =>
    apiFetch<{ message: string }>(`/approvals/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify({ action, edited_payload: editedPayload }),
    }),
};

export function connectWorkflowWs(workflowId: string, onEvent: (event: any) => void): WebSocket {
  const ws = new WebSocket(`ws://localhost:8000/ws/workflows/${workflowId}`);
  const timer = setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send('ping');
    }
  }, 15000);

  ws.onmessage = (msg) => {
    if (msg.data === 'pong') return;
    try {
      const parsed = JSON.parse(msg.data);
      onEvent(parsed);
    } catch {
      // ignore
    }
  };

  ws.onclose = () => clearInterval(timer);
  return ws;
}

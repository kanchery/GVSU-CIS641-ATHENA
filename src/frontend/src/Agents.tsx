import React, { useState, useEffect } from 'react';
import { api, Agent, getStoredUser } from './api';
import { Bot, Plus, Save, Trash2, Shield, Wrench, Sparkles } from 'lucide-react';

const AVAILABLE_TOOLS = ['web_search', 'read_file', 'write_file', 'send_email_mock'];

export const Agents: React.FC = () => {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<Partial<Agent>>({});
  const [message, setMessage] = useState<string | null>(null);
  const user = getStoredUser();

  const loadAgents = async () => {
    try {
      const list = await api.getAgents();
      setAgents(list);
      if (list.length > 0 && !selectedAgent) {
        setSelectedAgent(list[0]);
        setFormData(list[0]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadAgents();
  }, []);

  const handleSelectAgent = (agent: Agent) => {
    setSelectedAgent(agent);
    setFormData(agent);
    setIsEditing(false);
    setMessage(null);
  };

  const handleCreateNew = () => {
    const newAgent: Partial<Agent> = {
      name: 'Custom Agent',
      specialization: 'Custom Task Specialist',
      system_prompt: 'You are a specialized autonomous agent. Execute your assigned tasks with precision.',
      model: 'openai/gpt-oss-20b',
      temperature: 0.7,
      reasoning_effort: 'low',
      allowed_tools: ['read_file'],
      max_tokens: 2048,
    };
    setSelectedAgent(null);
    setFormData(newAgent);
    setIsEditing(true);
    setMessage(null);
  };

  const toggleTool = (tool: string) => {
    const current = formData.allowed_tools || [];
    if (current.includes(tool)) {
      setFormData({ ...formData, allowed_tools: current.filter((t) => t !== tool) });
    } else {
      setFormData({ ...formData, allowed_tools: [...current, tool] });
    }
  };

  const handleSave = async () => {
    try {
      if (selectedAgent?.id) {
        await api.updateAgent(selectedAgent.id, formData);
        setMessage('Agent successfully updated!');
      } else {
        const res = await api.createAgent(formData);
        setMessage('New agent created!');
      }
      await loadAgents();
      setIsEditing(false);
    } catch (err: any) {
      alert(`Save failed: ${err.message}`);
    }
  };

  const canEdit = user?.role === 'admin' || user?.role === 'designer';

  return (
    <div className="flex h-full bg-slate-950 text-slate-100 overflow-hidden">
      {/* Sidebar: Agents List */}
      <div className="w-80 border-r border-slate-800 bg-slate-900/40 flex flex-col">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Agents</h2>
          {canEdit && (
            <button
              onClick={handleCreateNew}
              className="flex items-center gap-1 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg transition"
            >
              <Plus className="w-3.5 h-3.5" /> New
            </button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {agents.map((a) => (
            <button
              key={a.id}
              onClick={() => handleSelectAgent(a)}
              className={`w-full text-left p-3 rounded-lg border transition ${
                selectedAgent?.id === a.id
                  ? 'bg-blue-950/40 border-blue-600/60 text-blue-200'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <Bot className="w-4 h-4 text-blue-400" />
                <span className="text-sm font-semibold text-white">{a.name}</span>
              </div>
              <p className="text-xs text-slate-400 line-clamp-1">{a.specialization}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Main Detail / Edit Panel */}
      <div className="flex-1 p-8 overflow-y-auto bg-slate-950">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h1 className="text-xl font-bold text-white">
                {selectedAgent ? selectedAgent.name : 'Create New Agent'}
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Configure LLM model parameters, system prompts, and tool permissions.
              </p>
            </div>
            {canEdit && (
              <button
                onClick={handleSave}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
              >
                <Save className="w-4 h-4" /> Save Configuration
              </button>
            )}
          </div>

          {message && (
            <div className="p-3 bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs rounded-lg">
              {message}
            </div>
          )}

          {/* Form Fields */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Agent Name
              </label>
              <input
                type="text"
                value={formData.name || ''}
                disabled={!canEdit}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Specialization / Role
              </label>
              <input
                type="text"
                value={formData.specialization || ''}
                disabled={!canEdit}
                onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                System Prompt
              </label>
              <textarea
                rows={4}
                value={formData.system_prompt || ''}
                disabled={!canEdit}
                onChange={(e) => setFormData({ ...formData, system_prompt: e.target.value })}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-xs font-mono text-slate-100 disabled:opacity-50"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Model
                </label>
                <input
                  type="text"
                  value={formData.model || 'openai/gpt-oss-20b'}
                  disabled={!canEdit}
                  onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 font-mono disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Reasoning Effort
                </label>
                <select
                  value={formData.reasoning_effort || 'low'}
                  disabled={!canEdit}
                  onChange={(e) => setFormData({ ...formData, reasoning_effort: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 disabled:opacity-50"
                >
                  <option value="low">Low (Default)</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Temperature: {formData.temperature ?? 0.7}
                </label>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={formData.temperature ?? 0.7}
                disabled={!canEdit}
                onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })}
                className="w-full accent-blue-500 disabled:opacity-50"
              />
            </div>

            {/* Allowed Tools Checkboxes */}
            <div className="pt-2">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Allowed MCP Tools (RBAC Enforcement)
              </label>
              <div className="grid grid-cols-2 gap-3">
                {AVAILABLE_TOOLS.map((t) => {
                  const checked = (formData.allowed_tools || []).includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => toggleTool(t)}
                      className={`flex items-center gap-2.5 p-3 rounded-lg border text-xs font-mono transition text-left ${
                        checked
                          ? 'bg-blue-950/40 border-blue-500 text-blue-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400 opacity-60'
                      }`}
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>{t}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


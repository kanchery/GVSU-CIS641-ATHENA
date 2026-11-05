import React, { useState, useEffect, useCallback } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  Connection,
  NodeChange,
  EdgeChange,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { api, Agent, Workflow } from './api';
import { Sparkles, Play, Plus, Trash2, CheckCircle2, ShieldAlert } from 'lucide-react';

interface DesignerProps {
  onNavigateToDashboard: (workflowId: string) => void;
}

export const Designer: React.FC<DesignerProps> = ({ onNavigateToDashboard }) => {
  const [goal, setGoal] = useState('Analyze AI Agent Workflow Orchestration and generate comprehensive report');
  const [agents, setAgents] = useState<Agent[]>([]);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [activeWorkflowId, setActiveWorkflowId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    api.getAgents().then(setAgents).catch(console.error);
  }, []);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const onConnect = useCallback(
    (connection: Connection) =>
      setEdges((eds) =>
        addEdge({ ...connection, animated: true, markerEnd: { type: MarkerType.ArrowClosed } }, eds)
      ),
    []
  );

  const handleGenerateFromGoal = async () => {
    if (!goal.trim()) return;
    setIsGenerating(true);
    try {
      const res = await api.createWorkflow(goal);
      setActiveWorkflowId(res.workflow_id);

      // Load created workflow DAG into nodes
      const wf = await api.getWorkflow(res.workflow_id);
      if (wf.tasks) {
        const layoutNodes: Node[] = wf.tasks.map((t, idx) => ({
          id: t.id,
          position: { x: 80 + (idx % 2) * 360, y: 60 + Math.floor(idx / 2) * 220 },
          data: {
            label: (
              <div className="p-4 bg-slate-900 border border-slate-700 rounded-xl shadow-lg w-72 text-left">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-900/60 text-blue-300 border border-blue-500/30">
                    {agents.find((a) => a.id === t.agent_id)?.name || 'Agent'}
                  </span>
                  {t.requires_approval && (
                    <span className="flex items-center gap-1 text-[10px] text-amber-400 bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-600/30">
                      <ShieldAlert className="w-3 h-3" /> Gate
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-200 font-medium line-clamp-3">{t.description}</p>
              </div>
            ),
          },
        }));

        const layoutEdges: Edge[] = [];
        wf.tasks.forEach((t) => {
          t.depends_on.forEach((depId) => {
            layoutEdges.push({
              id: `e-${depId}-${t.id}`,
              source: depId,
              target: t.id,
              animated: true,
              style: { stroke: '#3b82f6', strokeWidth: 2 },
              markerEnd: { type: MarkerType.ArrowClosed, color: '#3b82f6' },
            });
          });
        });

        setNodes(layoutNodes);
        setEdges(layoutEdges);
      }
    } catch (err: any) {
      alert(`Error generating workflow: ${err.message}`);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100">
      {/* Top action toolbar */}
      <div className="p-4 border-b border-slate-800 bg-slate-900/60 flex flex-wrap items-center justify-between gap-4">
        <div className="flex-1 min-w-[320px] flex items-center gap-3">
          <input
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Enter high-level orchestration goal..."
            className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={handleGenerateFromGoal}
            disabled={isGenerating}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
          >
            <Sparkles className="w-4 h-4" />
            {isGenerating ? 'Synthesizing DAG...' : 'AI Generate'}
          </button>
        </div>

        {activeWorkflowId && (
          <button
            onClick={() => onNavigateToDashboard(activeWorkflowId)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition shadow-lg shadow-emerald-950/40"
          >
            <Play className="w-4 h-4 fill-current" />
            Open Live Monitor
          </button>
        )}
      </div>

      {/* Canvas */}
      <div className="flex-1 relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          fitView
          className="bg-slate-950"
        >
          <Background color="#334155" gap={20} size={1} />
          <Controls className="bg-slate-900 border border-slate-700 text-slate-200 fill-slate-200" />
        </ReactFlow>

        {nodes.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-slate-500">
            <Sparkles className="w-12 h-12 mb-3 text-slate-600" />
            <p className="text-base font-medium">Type a high-level goal above and click "AI Generate"</p>
            <p className="text-xs text-slate-600 mt-1">Orchestrator will construct a validated multi-agent DAG pipeline</p>
          </div>
        )}
      </div>
    </div>
  );
};


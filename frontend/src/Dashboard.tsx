import React, { useState, useEffect, useMemo } from 'react';
import { api, Workflow, Task, ApprovalRequest, connectWorkflowWs, getStoredUser } from './api';
import { marked } from 'marked';
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle,
  Clock,
  AlertTriangle,
  FileText,
  Download,
  ShieldCheck,
  Cpu,
  Coins,
  Send,
  XCircle,
  Eye,
  Code,
  Copy,
  Check,
} from 'lucide-react';

interface DashboardProps {
  initialWorkflowId?: string | null;
}

// Markdown Compiler Component with GFM support
const MarkdownView: React.FC<{ content: string; className?: string }> = ({ content, className = '' }) => {
  const html = useMemo(() => {
    try {
      return marked.parse(content || '', { gfm: true, breaks: true });
    } catch {
      return content || '';
    }
  }, [content]);

  return (
    <div
      className={`markdown-body ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

export const Dashboard: React.FC<DashboardProps> = ({ initialWorkflowId }) => {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [selectedWfId, setSelectedWfId] = useState<string | null>(initialWorkflowId || null);
  const [currentWf, setCurrentWf] = useState<Workflow | null>(null);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [reportMarkdown, setReportMarkdown] = useState<string>('');
  const [viewMode, setViewMode] = useState<'compiled' | 'raw'>('compiled');
  const [copied, setCopied] = useState<boolean>(false);
  const user = getStoredUser();

  const loadWorkflows = async () => {
    try {
      const list = await api.getWorkflows();
      setWorkflows(list);
      if (!selectedWfId && list.length > 0) {
        setSelectedWfId(list[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadWorkflowDetails = async (id: string) => {
    try {
      const data = await api.getWorkflow(id);
      setCurrentWf(data);
    } catch (e) {
      console.error(e);
    }
  };

  const loadApprovals = async () => {
    try {
      const list = await api.getApprovals();
      setApprovals(list);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadWorkflows();
    loadApprovals();
    const interval = setInterval(() => {
      loadApprovals();
      if (selectedWfId) loadWorkflowDetails(selectedWfId);
    }, 3000);
    return () => clearInterval(interval);
  }, [selectedWfId]);

  useEffect(() => {
    if (initialWorkflowId) {
      setSelectedWfId(initialWorkflowId);
    }
  }, [initialWorkflowId]);

  useEffect(() => {
    if (!selectedWfId) return;
    loadWorkflowDetails(selectedWfId);

    const ws = connectWorkflowWs(selectedWfId, () => {
      loadWorkflowDetails(selectedWfId);
      loadApprovals();
    });

    return () => {
      ws.close();
    };
  }, [selectedWfId]);

  const handleRun = async () => {
    if (!selectedWfId) return;
    await api.runWorkflow(selectedWfId);
    loadWorkflowDetails(selectedWfId);
  };

  const handlePause = async () => {
    if (!selectedWfId) return;
    await api.pauseWorkflow(selectedWfId);
    loadWorkflowDetails(selectedWfId);
  };

  const handleRetryTask = async (taskId: string) => {
    if (!selectedWfId) return;
    await api.retryTask(selectedWfId, taskId);
    loadWorkflowDetails(selectedWfId);
  };

  const handleApprovalDecision = async (
    approvalId: string,
    action: 'approve' | 'reject' | 'edit',
    payload?: string
  ) => {
    try {
      await api.decideApproval(approvalId, action, payload);
      loadApprovals();
      if (selectedWfId) {
        await loadWorkflowDetails(selectedWfId);
        const res = await api.getReport(selectedWfId);
        setReportMarkdown(res.markdown);
        setShowReportModal(true);
      }
    } catch (err: any) {
      alert(`Approval decision error: ${err.message}`);
    }
  };

  const handleDownloadReport = async () => {
    if (!selectedWfId) return;
    const res = await api.getReport(selectedWfId);
    setReportMarkdown(res.markdown);
    setShowReportModal(true);
  };

  const downloadFile = () => {
    const blob = new Blob([reportMarkdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `athena_report_${selectedWfId?.slice(0, 8)}.md`;
    a.click();
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(reportMarkdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const totalTokens = currentWf?.tasks?.reduce((sum, t) => sum + (t.tokens_used || 0), 0) || 0;
  const completedTasks = currentWf?.tasks?.filter((t) => t.status === 'success').length || 0;
  const totalTasks = currentWf?.tasks?.length || 0;
  const pendingWorkflowApprovals = approvals.filter((a) => a.workflow_id === currentWf?.id);

  return (
    <div className="flex h-full bg-slate-950 text-slate-100 overflow-hidden">
      {/* Sidebar: Workflows list */}
      <div className="w-80 border-r border-slate-800 bg-slate-900/40 flex flex-col">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Workflows</h2>
          <button
            onClick={loadWorkflows}
            className="text-[11px] text-blue-400 hover:text-blue-300"
          >
            Refresh
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {workflows.map((w) => (
            <button
              key={w.id}
              onClick={() => setSelectedWfId(w.id)}
              className={`w-full text-left p-3 rounded-lg border transition ${
                selectedWfId === w.id
                  ? 'bg-blue-950/40 border-blue-600/60 text-blue-200'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    w.status === 'completed'
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                      : w.status === 'running'
                      ? 'bg-blue-950 text-blue-400 border border-blue-800 animate-pulse'
                      : w.status === 'paused'
                      ? 'bg-amber-950 text-amber-400 border border-amber-800'
                      : w.status === 'failed'
                      ? 'bg-rose-950 text-rose-400 border border-rose-800'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {w.status}
                </span>
                <span className="text-[10px] text-slate-500">{new Date(w.created_at).toLocaleTimeString()}</span>
              </div>
              <p className="text-xs font-medium line-clamp-2">{w.goal}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Main Execution View */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {currentWf ? (
          <>
            {/* Action Header */}
            <div className="p-4 border-b border-slate-800 bg-slate-900/60 flex items-center justify-between">
              <div>
                <h1 className="text-base font-semibold text-white">{currentWf.goal}</h1>
                <div className="flex items-center gap-4 mt-1 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Cpu className="w-3.5 h-3.5 text-blue-400" />
                    Tasks: {completedTasks}/{totalTasks}
                  </span>
                  <span className="flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5 text-amber-400" />
                    Tokens: {totalTokens.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {currentWf.status === 'paused' && pendingWorkflowApprovals.length === 0 && (
                  <button
                    onClick={handleRun}
                    className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> Resume
                  </button>
                )}
                {currentWf.status === 'running' && (
                  <button
                    onClick={handlePause}
                    className="flex items-center gap-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                  >
                    <Pause className="w-3.5 h-3.5 fill-current" /> Pause
                  </button>
                )}
                <button
                  onClick={handleDownloadReport}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-3.5 py-1.5 rounded-lg transition shadow-lg shadow-blue-950/40"
                >
                  <FileText className="w-3.5 h-3.5" /> View Compiled Report
                </button>
              </div>
            </div>

            {/* Approvals Banner if pending */}
            {pendingWorkflowApprovals.length > 0 && (
              <div className="bg-gradient-to-r from-amber-950/80 to-slate-900 border-b border-amber-600/50 p-4 shadow-xl">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
                    <ShieldCheck className="w-5 h-5 text-amber-400 animate-bounce" />
                    Human Approval Gate: Sign-off Required to Finalize Workflow
                  </div>
                  <span className="text-xs text-amber-400 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-600/40">
                    Awaiting Reviewer Sign-Off
                  </span>
                </div>
                {pendingWorkflowApprovals.map((appr) => (
                  <div key={appr.id} className="bg-slate-950/90 border border-amber-600/40 p-4 rounded-xl mt-2">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs text-slate-200 font-semibold">{appr.task_description}</p>
                      <span className="text-[10px] text-slate-400">Compiled Task Preview:</span>
                    </div>
                    <div className="bg-slate-900/90 p-4 rounded-lg border border-slate-800 max-h-56 overflow-y-auto mb-4">
                      <MarkdownView content={appr.task_output} />
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleApprovalDecision(appr.id, 'approve')}
                        className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-lg transition shadow-lg shadow-emerald-950/60"
                      >
                        <CheckCircle className="w-4 h-4" /> Approve & Finalize Report
                      </button>
                      <button
                        onClick={() => {
                          const edit = prompt('Edit report content before approval:', appr.task_output);
                          if (edit !== null) handleApprovalDecision(appr.id, 'edit', edit);
                        }}
                        className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-3 py-2 rounded-lg transition"
                      >
                        Edit & Approve
                      </button>
                      <button
                        onClick={() => handleApprovalDecision(appr.id, 'reject')}
                        className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold px-3 py-2 rounded-lg transition"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Split View: Tasks & Logs */}
            <div className="flex-1 flex overflow-hidden">
              {/* Task Cards Grid */}
              <div className="flex-1 p-6 overflow-y-auto space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Execution Pipeline</h3>
                  <span className="text-[11px] text-slate-500">Click any card to inspect full compiled output</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {currentWf.tasks?.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTask(t)}
                      className={`p-4 rounded-xl border cursor-pointer transition ${
                        t.status === 'running'
                          ? 'bg-blue-950/20 border-blue-500 shadow-lg shadow-blue-950/50'
                          : t.status === 'success'
                          ? 'bg-slate-900 border-emerald-900/60 hover:border-emerald-700'
                          : t.status === 'waiting_approval'
                          ? 'bg-amber-950/30 border-amber-500 shadow-lg shadow-amber-950/40'
                          : t.status === 'failed'
                          ? 'bg-rose-950/20 border-rose-600'
                          : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider bg-slate-800 text-slate-300">
                          {t.agent_id.replace('agent-', '')}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {t.status === 'running' && (
                            <span className="flex items-center gap-1 text-[10px] text-blue-400 animate-pulse font-semibold">
                              <Clock className="w-3 h-3" /> Running...
                            </span>
                          )}
                          {t.status === 'success' && (
                            <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold">
                              <CheckCircle className="w-3 h-3" /> Completed
                            </span>
                          )}
                          {t.status === 'waiting_approval' && (
                            <span className="flex items-center gap-1 text-[10px] text-amber-400 font-semibold">
                              <AlertTriangle className="w-3 h-3" /> Gate Pending
                            </span>
                          )}
                          {t.status === 'failed' && (
                            <span className="flex items-center gap-1 text-[10px] text-rose-400 font-semibold">
                              <XCircle className="w-3 h-3" /> Failed
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-slate-200 font-medium line-clamp-2">{t.description}</p>

                      {/* Compiled Preview Snippet */}
                      {t.output ? (
                        <div className="mt-2.5 p-2.5 bg-slate-950/80 rounded-lg border border-slate-800 text-xs overflow-hidden max-h-24">
                          <MarkdownView content={t.output} className="text-[11px] line-clamp-3" />
                        </div>
                      ) : t.status === 'running' ? (
                        <div className="mt-2.5 text-[11px] text-blue-400 animate-pulse">Generating with Groq API...</div>
                      ) : null}

                      {t.status === 'failed' && (
                        <div className="mt-3 flex items-center justify-between">
                          <span className="text-[10px] text-rose-400 truncate max-w-[200px]">{t.error}</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRetryTask(t.id);
                            }}
                            className="flex items-center gap-1 bg-rose-600/80 hover:bg-rose-500 text-white text-[10px] font-semibold px-2 py-1 rounded transition"
                          >
                            <RotateCcw className="w-3 h-3" /> Retry
                          </button>
                        </div>
                      )}

                      <div className="mt-3 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-500">
                        <span>Tokens: {t.tokens_used.toLocaleString()}</span>
                        {t.output && (
                          <span className="flex items-center gap-1 text-blue-400 hover:underline">
                            <Eye className="w-3 h-3" /> Open Visualizer
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Run Logs Pane */}
              <div className="w-96 border-l border-slate-800 bg-slate-950 flex flex-col">
                <div className="p-3 border-b border-slate-800 bg-slate-900/60">
                  <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Live Telemetry Logs</h3>
                </div>
                <div className="flex-1 overflow-y-auto p-3 font-mono text-[11px] space-y-2">
                  {currentWf.logs && currentWf.logs.length > 0 ? (
                    currentWf.logs.map((l) => (
                      <div key={l.id} className="leading-relaxed">
                        <span className="text-slate-500">{new Date(l.timestamp).toLocaleTimeString()} </span>
                        <span
                          className={`font-semibold ${
                            l.level === 'ERROR'
                              ? 'text-rose-400'
                              : l.level === 'WARNING'
                              ? 'text-amber-400'
                              : 'text-blue-400'
                          }`}
                        >
                          [{l.level}]
                        </span>{' '}
                        <span className="text-slate-300">{l.message}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-600 italic">No execution telemetry recorded yet.</p>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
            Select a workflow to monitor
          </div>
        )}
      </div>

      {/* Task Output Modal with Markdown Visualizer */}
      {selectedTask && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div>
                <h3 className="text-sm font-semibold text-white">Visual Task Output Inspector</h3>
                <p className="text-xs text-slate-400">{selectedTask.description}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center bg-slate-800 rounded-lg p-0.5 text-xs">
                  <button
                    onClick={() => setViewMode('compiled')}
                    className={`px-2.5 py-1 rounded-md transition ${
                      viewMode === 'compiled' ? 'bg-blue-600 text-white font-medium' : 'text-slate-400'
                    }`}
                  >
                    Compiled View
                  </button>
                  <button
                    onClick={() => setViewMode('raw')}
                    className={`px-2.5 py-1 rounded-md transition ${
                      viewMode === 'raw' ? 'bg-blue-600 text-white font-medium' : 'text-slate-400'
                    }`}
                  >
                    Raw Markdown
                  </button>
                </div>
                <button
                  onClick={() => setSelectedTask(null)}
                  className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="p-6 flex-1 overflow-y-auto bg-slate-950">
              {selectedTask.output ? (
                viewMode === 'compiled' ? (
                  <MarkdownView content={selectedTask.output} />
                ) : (
                  <pre className="text-xs font-mono text-slate-200 whitespace-pre-wrap">
                    {selectedTask.output}
                  </pre>
                )
              ) : (
                <p className="text-slate-500 text-xs italic">No output produced for this task.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Final Synthesized Report Modal with Markdown Compiler */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/85 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-400" />
                <h3 className="text-sm font-semibold text-white">Synthesized Executive Report</h3>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center bg-slate-800 rounded-lg p-0.5 text-xs">
                  <button
                    onClick={() => setViewMode('compiled')}
                    className={`px-2.5 py-1 rounded-md transition ${
                      viewMode === 'compiled' ? 'bg-blue-600 text-white font-medium' : 'text-slate-400'
                    }`}
                  >
                    Visual Report
                  </button>
                  <button
                    onClick={() => setViewMode('raw')}
                    className={`px-2.5 py-1 rounded-md transition ${
                      viewMode === 'raw' ? 'bg-blue-600 text-white font-medium' : 'text-slate-400'
                    }`}
                  >
                    Source Code
                  </button>
                </div>

                <button
                  onClick={copyToClipboard}
                  className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-3 py-1.5 rounded-lg transition"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>

                <button
                  onClick={downloadFile}
                  className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition"
                >
                  <Download className="w-3.5 h-3.5" /> Download .md
                </button>

                <button
                  onClick={() => setShowReportModal(false)}
                  className="text-slate-400 hover:text-white text-xs px-2 py-1"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="p-8 flex-1 overflow-y-auto bg-slate-950">
              {viewMode === 'compiled' ? (
                <MarkdownView content={reportMarkdown} />
              ) : (
                <pre className="text-xs font-mono text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {reportMarkdown}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

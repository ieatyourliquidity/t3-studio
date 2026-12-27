import { useEffect, useState } from "react";
import { Moon, RotateCcw, ShieldAlert, Sun } from "lucide-react";
import { AgentLanes } from "@/components/ui/knowns/agent-lanes/agent-lanes";
import { Button } from "@/components/ui/knowns/button";
import { useAgentRun, useAgentSnapshot } from "@/lib/knowns/run";
import type { Approval, ApprovalDecision, Task } from "@/lib/knowns/types";
import { handleDemoApproval, seedT3DemoRun, toKnownsEvents } from "@/lib/t3-adapter";

const WINDOWS = [
  { label: "2m", ms: 120_000 },
  { label: "5m", ms: 300_000 },
  { label: "10m", ms: 600_000 },
];

export default function App() {
  const run = useAgentRun();
  const snap = useAgentSnapshot(run);
  const [windowMs, setWindowMs] = useState(300_000);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [dark, setDark] = useState(true);

  useEffect(() => {
    seedT3DemoRun(run);
  }, [run]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const onDecision = (approval: Approval, decision: ApprovalDecision) => {
    handleDemoApproval(run, approval, decision);
  };

  const resetDemo = () => {
    setSelectedTask(null);
    seedT3DemoRun(run);
  };

  const triggerApproval = () => {
    const id = `appr-${Date.now()}`;
    const taskId = `t-live-${Date.now()}`;
    const now = Date.now();
    run.emit(
      [
        ...toKnownsEvents({
          kind: "task.begin",
          id: taskId,
          agentId: "codex-review",
          title: "Run test suite on PR branch",
          at: now - 4000,
        }),
        ...toKnownsEvents({
          kind: "approval.ask",
          id,
          agentId: "codex-review",
          taskId,
          title: "Allow network access for integration tests",
          detail: "deno test --allow-net --allow-read",
          at: now,
        }),
      ]
    );
  };

  const pendingApprovals = snap?.approvals.filter((a) => !a.decision).length ?? 0;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-8">
        {/* Top bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-semibold tracking-tight">
                T3 Code · Agent Lanes
              </h1>
              <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                Antigravity + Codex
              </span>
              {pendingApprovals > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {pendingApprovals} waiting approval
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Click the pulsing amber block on{" "}
              <span className="font-medium text-foreground">Codex Worker</span> to
              approve or deny inline and watch the hand-off to{" "}
              <span className="font-medium text-foreground">Codex Reviewer</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-border bg-muted/50 p-0.5">
              {WINDOWS.map((w) => (
                <button
                  key={w.label}
                  type="button"
                  onClick={() => setWindowMs(w.ms)}
                  className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    windowMs === w.ms
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>

            <Button variant="secondary" size="sm" onClick={triggerApproval}>
              <ShieldAlert className="h-3.5 w-3.5" />
              Trigger approval
            </Button>

            <Button variant="secondary" size="sm" onClick={resetDemo}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDark((d) => !d)}
              aria-label="Toggle theme"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </header>

        {/* Knowns UI Agent Lanes */}
        <AgentLanes
          run={run}
          window={windowMs}
          header="Workspace Agents (Live)"
          selectedTaskId={selectedTask?.id ?? null}
          onTaskSelect={setSelectedTask}
          onDecision={onDecision}
        />

        {/* Optional selected task inspector */}
        {selectedTask && (
          <section className="rounded-lg border border-border bg-card p-4 text-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="font-medium text-card-foreground">
                {selectedTask.title}
              </div>
              <span className="text-xs text-muted-foreground">
                Actor: {selectedTask.actor} · Status:{" "}
                {selectedTask.outcome ?? "running"}
              </span>
            </div>
            {selectedTask.summary && (
              <p className="mt-1.5 text-muted-foreground">{selectedTask.summary}</p>
            )}
            {selectedTask.handoffItems && selectedTask.handoffItems.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Hand-off context:</span>
                {selectedTask.handoffItems.map((item) => (
                  <span
                    key={item.id}
                    className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-xs"
                  >
                    {item.label}
                  </span>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

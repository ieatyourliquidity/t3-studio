import type { AgentRun } from "@/lib/knowns/run";
import type { AgentEvent, Approval, ApprovalDecision } from "@/lib/knowns/types";

/**
 * Minimal event shape you can emit from T3 Code orchestration hooks,
 * Antigravity tool streams, or Codex child threads into Knowns UI's AgentRun.
 */
export type T3WorkspaceEvent =
  | {
      kind: "agent.register";
      id: string;
      label: string;
      short?: string;
      provider: "antigravity" | "codex";
      model: string;
      description?: string;
      root?: boolean;
      color?: string;
    }
  | {
      kind: "tool.register";
      id: string;
      label: string;
    }
  | {
      kind: "task.begin";
      id: string;
      agentId: string;
      title: string;
      at?: number;
    }
  | {
      kind: "task.complete";
      id: string;
      outcome?: "success" | "failure";
      summary?: string;
      handoffTo?: string;
      handoffFiles?: string[];
      at?: number;
    }
  | {
      kind: "tool.call";
      id: string;
      agentId: string;
      toolId: string;
      summary?: string;
      startedAt: number;
      endedAt?: number;
      outcome?: "success" | "failure";
    }
  | {
      kind: "approval.ask";
      id: string;
      agentId: string;
      taskId: string;
      title: string;
      detail?: string;
      at?: number;
    }
  | {
      kind: "approval.answer";
      id: string;
      decision: ApprovalDecision;
      at?: number;
    };

/** Convert a T3 Code workspace event into Knowns UI AgentEvent(s). */
export function toKnownsEvents(ev: T3WorkspaceEvent): AgentEvent[] {
  switch (ev.kind) {
    case "agent.register":
      return [
        {
          type: "actor",
          actor: {
            id: ev.id,
            type: "agent",
            label: ev.label,
            short: ev.short,
            model: ev.model,
            description: ev.description,
            root: ev.root,
            color: ev.color,
          },
        },
      ];
    case "tool.register":
      return [
        {
          type: "actor",
          actor: {
            id: ev.id,
            type: "tool",
            label: ev.label,
          },
        },
      ];
    case "task.begin":
      return [
        {
          type: "task.start",
          id: ev.id,
          actor: ev.agentId,
          title: ev.title,
          at: ev.at,
        },
      ];
    case "task.complete":
      return [
        {
          type: "task.end",
          id: ev.id,
          outcome: ev.outcome ?? "success",
          summary: ev.summary,
          handoffTo: ev.handoffTo,
          handoffItems: ev.handoffFiles?.map((file, idx) => ({
            id: `${ev.id}-item-${idx}`,
            label: file,
            kind: "file" as const,
          })),
          at: ev.at,
        },
      ];
    case "tool.call": {
      const events: AgentEvent[] = [
        {
          type: "span.start",
          id: ev.id,
          from: ev.agentId,
          to: ev.toolId,
          summary: ev.summary,
          at: ev.startedAt,
        },
      ];
      if (ev.endedAt !== undefined) {
        events.push({
          type: "span.end",
          id: ev.id,
          outcome: ev.outcome ?? "success",
          summary: ev.summary,
          at: ev.endedAt,
        });
      }
      return events;
    }
    case "approval.ask":
      return [
        {
          type: "approval.request",
          id: ev.id,
          actor: ev.agentId,
          task: ev.taskId,
          title: ev.title,
          detail: ev.detail,
          at: ev.at,
        },
      ];
    case "approval.answer":
      return [
        {
          type: "approval.resolve",
          id: ev.id,
          decision: ev.decision,
          at: ev.at,
        },
      ];
  }
}

/** Seed a realistic T3 Code session with Antigravity (lead) + Codex (worktree delegates). */
export function seedT3DemoRun(run: AgentRun, now = Date.now()) {
  const sec = (s: number) => now - s * 1000;

  const events: T3WorkspaceEvent[] = [
    // Agents
    {
      kind: "agent.register",
      id: "antigravity-lead",
      label: "Antigravity Lead",
      short: "AGY Lead",
      provider: "antigravity",
      model: "Gemini 2.5 Pro",
      description: "Lead orchestrator in T3 Code coordinating delegates and reviews.",
      root: true,
      color: "#2563eb",
    },
    {
      kind: "agent.register",
      id: "antigravity-research",
      label: "Antigravity Research",
      short: "AGY Research",
      provider: "antigravity",
      model: "Gemini 2.5 Flash",
      description: "Read-only codebase exploration and API surface audit.",
      color: "#0ea5e9",
    },
    {
      kind: "agent.register",
      id: "codex-impl",
      label: "Codex Worker (worktree)",
      short: "Codex Impl",
      provider: "codex",
      model: "GPT-5 Codex",
      description: "Isolated git worktree implementing feature and tests.",
      color: "#10b981",
    },
    {
      kind: "agent.register",
      id: "codex-review",
      label: "Codex Reviewer",
      short: "Codex Review",
      provider: "codex",
      model: "GPT-5",
      description: "Independent diff review and edge-case verification.",
      color: "#8b5cf6",
    },

    // Tools
    { kind: "tool.register", id: "tool-grep", label: "ripgrep" },
    { kind: "tool.register", id: "tool-edit", label: "edit_file" },
    { kind: "tool.register", id: "tool-shell", label: "terminal" },
    { kind: "tool.register", id: "tool-git", label: "git" },

    // 1. Lead plans and delegates
    {
      kind: "task.begin",
      id: "t-plan",
      agentId: "antigravity-lead",
      title: "Inspect workspace & split plan",
      at: sec(155),
    },
    {
      kind: "tool.call",
      id: "sp-1",
      agentId: "antigravity-lead",
      toolId: "tool-grep",
      summary: "Scan orchestration hooks",
      startedAt: sec(150),
      endedAt: sec(138),
    },
    {
      kind: "task.complete",
      id: "t-plan",
      summary: "Split work into codebase audit (Antigravity) and worktree patch (Codex).",
      handoffTo: "codex-impl",
      handoffFiles: ["src/lib/t3-adapter.ts", "components.json"],
      at: sec(125),
    },

    // 2. Parallel Antigravity research subagent
    {
      kind: "task.begin",
      id: "t-research",
      agentId: "antigravity-research",
      title: "Audit event schema & registry deps",
      at: sec(132),
    },
    {
      kind: "tool.call",
      id: "sp-2",
      agentId: "antigravity-research",
      toolId: "tool-grep",
      summary: "Check AgentEvent & Approval types",
      startedAt: sec(128),
      endedAt: sec(102),
    },
    {
      kind: "task.complete",
      id: "t-research",
      summary: "Confirmed Knowns UI run store maps 1:1 to T3 delegate and approval events.",
      handoffTo: "antigravity-lead",
      handoffFiles: ["src/lib/knowns/types.ts"],
      at: sec(92),
    },

    // 3. Codex implementation in isolated worktree (currently waiting on approval)
    {
      kind: "task.begin",
      id: "t-codex-impl",
      agentId: "codex-impl",
      title: "Implement live swimlane adapter",
      at: sec(122),
    },
    {
      kind: "tool.call",
      id: "sp-3",
      agentId: "codex-impl",
      toolId: "tool-edit",
      summary: "Write event bridge & unit tests",
      startedAt: sec(116),
      endedAt: sec(65),
    },
    {
      kind: "tool.call",
      id: "sp-4",
      agentId: "codex-impl",
      toolId: "tool-shell",
      summary: "Run integration test suite",
      startedAt: sec(60),
      endedAt: sec(32),
    },
    {
      kind: "approval.ask",
      id: "appr-push-worktree",
      agentId: "codex-impl",
      taskId: "t-codex-impl",
      title: "Run git merge into workspace branch",
      detail: "git merge --ff-only worktree/codex-swimlane-adapter && deno task build",
      at: sec(22),
    },

    // 4. Antigravity lead monitoring & synthesizing live
    {
      kind: "task.begin",
      id: "t-lead-sync",
      agentId: "antigravity-lead",
      title: "Monitor Codex worktree & prepare hand-off",
      at: sec(88),
    },
    {
      kind: "tool.call",
      id: "sp-5",
      agentId: "antigravity-lead",
      toolId: "tool-git",
      summary: "Verify clean working tree",
      startedAt: sec(52),
      endedAt: sec(44),
    },
  ];

  run.emit({ type: "reset" });
  run.emit(events.flatMap(toKnownsEvents));
}

/** Handle an inline approval decision on the Codex task by completing & handing off to Codex Reviewer. */
export function handleDemoApproval(
  run: AgentRun,
  approval: Approval,
  decision: ApprovalDecision
) {
  if (approval.id !== "appr-push-worktree") return;
  const now = Date.now();
  if (decision === "approved") {
    run.emit(
      toKnownsEvents({
        kind: "task.complete",
        id: "t-codex-impl",
        outcome: "success",
        summary: "Merged worktree changes and verified production build.",
        handoffTo: "codex-review",
        handoffFiles: ["src/lib/t3-adapter.ts", "src/App.tsx"],
        at: now,
      })
    );
    run.emit(
      toKnownsEvents({
        kind: "task.begin",
        id: "t-codex-review",
        agentId: "codex-review",
        title: "Review merged diff & check edge cases",
        at: now + 50,
      })
    );
  } else {
    run.emit(
      toKnownsEvents({
        kind: "task.complete",
        id: "t-codex-impl",
        outcome: "failure",
        summary: "Merge denied by user — keeping changes isolated in worktree.",
        at: now,
      })
    );
  }
}

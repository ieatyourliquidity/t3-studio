import { useAtomValue } from "@effect/atom-react";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import { threadKey } from "@t3tools/client-runtime/state/entities";
import {
  deriveThreadSubagentsOverview,
  type ThreadSubagentOverviewRow,
} from "@t3tools/client-runtime/state/thread-subagents";
import { threadFamilyRead } from "@t3tools/client-runtime/state/threads";
import type { ThreadId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useNavigate } from "@tanstack/react-router";
import * as DateTime from "effect/DateTime";
import { useMessages } from "gt-react";
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { memo, useMemo, useState } from "react";

import { AgentLanes } from "~/components/ui/knowns/agent-lanes/agent-lanes";
import type { Actor, Approval, SpanOutcome, Task } from "~/lib/knowns/types";
import { openSideThread } from "~/lib/sideChatPane";
import { cn } from "~/lib/utils";
import {
  useDescendantSubagentShells,
  useHiddenThreadKeys,
  useQuietThreadProjection,
  useQuietThreadShell,
  useReopenedRemoteTasks,
  useServerConfigs,
} from "~/state/entities";
import { threadFamilies } from "~/state/threads";
import { buildThreadRouteParams } from "~/threadRoutes";
import { useOpenThreadFamily } from "../ThreadRouteView";

function toEpochMs(value: DateTime.Utc | null | undefined, fallback: number): number {
  if (!value) return fallback;
  try {
    return DateTime.toEpochMillis(value);
  } catch {
    return fallback;
  }
}

function mapStatusToOutcome(status: string, active: boolean): SpanOutcome | undefined {
  if (active) return undefined;
  if (status === "failed" || status === "error" || status === "cancelled" || status === "canceled") {
    return "failure";
  }
  return "success";
}

function rowLabel(row: ThreadSubagentOverviewRow): string {
  const title =
    row.childShell?.title?.trim() ||
    row.subagent?.title?.trim() ||
    row.rawSubagent?.title?.trim() ||
    row.subagent?.prompt?.trim().split("\n")[0]?.slice(0, 48);
  return title && title.length > 0 ? title : "Subagent";
}

function rowModel(row: ThreadSubagentOverviewRow): string | undefined {
  return (
    row.subagent?.executedModel ??
    row.childShell?.modelSelection?.model ??
    row.subagent?.modelSelection?.model ??
    row.subagent?.model ??
    row.rawSubagent?.executedModel ??
    row.rawSubagent?.modelSelection?.model ??
    row.rawSubagent?.model ??
    undefined
  );
}

export const ThreadAgentLanesCard = memo(function ThreadAgentLanesCard({
  threadRef,
}: {
  readonly threadRef: ScopedThreadRef;
}) {
  const configs = useServerConfigs();
  if (configs.get(threadRef.environmentId) === undefined) return null;
  return (
    <EnabledThreadAgentLanesCard
      key={`${threadRef.environmentId}:${threadRef.threadId}`}
      threadRef={threadRef}
    />
  );
});

function EnabledThreadAgentLanesCard({
  threadRef,
}: {
  readonly threadRef: ScopedThreadRef;
}) {
  const m = useMessages();
  const navigate = useNavigate();
  const { environmentId, threadId } = threadRef;
  const [collapsed, setCollapsed] = useState(false);

  useOpenThreadFamily(threadRef, true);
  const familyReadState = threadFamilyRead(
    useAtomValue(threadFamilies.familyAtom(environmentId, threadId)),
  );
  const projection = useQuietThreadProjection(threadRef)?.projection ?? null;
  const currentShell = useQuietThreadShell(threadRef);
  const descendantShells = useDescendantSubagentShells(threadRef);
  const hiddenKeys = useHiddenThreadKeys();
  const reopenedRemoteTasks = useReopenedRemoteTasks(threadRef);

  const currentThread = projection?.thread ?? currentShell?.source ?? null;

  const overview = useMemo(
    () =>
      deriveThreadSubagentsOverview({
        currentThreadId: threadId,
        projection,
        shells: descendantShells,
        reopenedRemoteTaskIds: reopenedRemoteTasks,
        isThreadHidden: (targetId) =>
          hiddenKeys.has(threadKey({ environmentId, threadId: targetId })),
        childShellsComplete: familyReadState === "settled",
        resolve: m,
      }),
    [
      threadId,
      projection,
      descendantShells,
      reopenedRemoteTasks,
      hiddenKeys,
      environmentId,
      familyReadState,
      m,
    ],
  );

  const { actors, tasks, approvals, taskThreadById } = useMemo(() => {
    const now = Date.now();
    const actorsList: Actor[] = [];
    const tasksList: Task[] = [];
    const approvalsList: Approval[] = [];
    const threadByTaskId = new Map<string, ThreadId>();

    const rootTitle = currentThread?.title?.trim() || "Lead agent";
    const rootModel = currentThread?.modelSelection?.model ?? undefined;
    const rootRunning = Boolean(currentShell?.source.activeRunId);
    const rootStartedAt = toEpochMs(
      currentShell?.source.activityRunStartedAt ?? currentThread?.createdAt,
      now - 60_000,
    );

    actorsList.push({
      id: threadId,
      type: "agent",
      label: rootTitle,
      short: rootTitle.slice(0, 18),
      ...(rootModel ? { model: rootModel } : {}),
      root: true,
      state: currentShell?.source.pendingRuntimeRequest
        ? "blocked"
        : rootRunning
          ? "busy"
          : "idle",
    });

    const rootTaskId = `root:${threadId}`;
    if (rootRunning || overview.rows.length > 0) {
      tasksList.push({
        id: rootTaskId,
        actor: threadId,
        title: rootTitle,
        startedAt: rootStartedAt,
        ...(rootRunning
          ? {}
          : { endedAt: toEpochMs(currentShell?.source.latestRunCompletedAt ?? currentShell?.source.updatedAt, now), outcome: "success" }),
      });
    }

    if (currentShell?.source.pendingRuntimeRequest) {
      const req = currentShell.source.pendingRuntimeRequest;
      approvalsList.push({
        id: req.id,
        actor: threadId,
        task: rootTaskId,
        title: req.kind === "user_input" ? "Waiting for input" : "Waiting for approval",
        requestedAt: toEpochMs(req.createdAt, now),
      });
    }

    const seenActors = new Set<string>([threadId]);

    for (const row of overview.rows) {
      const actorId = row.childThreadId ?? row.key;
      const label = rowLabel(row);
      const model = rowModel(row);
      const outcome = mapStatusToOutcome(row.status, row.active);
      const hasPendingReq = Boolean(row.childShell?.pendingRuntimeRequest);

      if (!seenActors.has(actorId)) {
        seenActors.add(actorId);
        actorsList.push({
          id: actorId,
          type: "agent",
          label,
          short: label.slice(0, 18),
          ...(model ? { model } : {}),
          state: hasPendingReq
            ? "blocked"
            : row.active
              ? "busy"
              : outcome === "failure"
                ? "failed"
                : "finished",
        });
      }

      const startedAt = toEpochMs(row.startedAt, row.sortTimeMs || now - 15_000);
      const endedAt = row.active
        ? undefined
        : toEpochMs(row.completedAt ?? row.updatedAt, Math.max(startedAt + 1000, now));

      const taskId = `row:${row.key}`;
      tasksList.push({
        id: taskId,
        actor: actorId,
        title: label,
        startedAt,
        ...(endedAt !== undefined ? { endedAt } : {}),
        ...(outcome !== undefined ? { outcome } : {}),
        ...(row.subagent?.progress ? { summary: row.subagent.progress } : {}),
      });

      if (row.childShell?.pendingRuntimeRequest) {
        const req = row.childShell.pendingRuntimeRequest;
        approvalsList.push({
          id: req.id,
          actor: actorId,
          task: taskId,
          title: req.kind === "user_input" ? "Waiting for input" : "Waiting for approval",
          requestedAt: toEpochMs(req.createdAt, now),
        });
      }

      if (row.childThreadId) {
        threadByTaskId.set(taskId, row.childThreadId);
      }
    }

    return {
      actors: actorsList,
      tasks: tasksList,
      approvals: approvalsList,
      taskThreadById: threadByTaskId,
    };
  }, [currentThread, currentShell, threadId, overview.rows]);

  const handleTaskSelect = (task: Task) => {
    const targetThreadId = taskThreadById.get(task.id);
    if (!targetThreadId || targetThreadId === threadId) return;
    openSideThread({
      threadRef: scopeThreadRef(environmentId, targetThreadId),
      panelRef: threadRef,
      intent: "primary",
      navigate: (ref) =>
        void navigate({
          to: "/$environmentId/$threadId",
          params: buildThreadRouteParams(ref),
        }),
    });
  };

  return (
    <div
      data-thread-agent-lanes-card
      className="dropdown-glass isolate flex min-h-10 max-h-[min(42dvh,22rem)] flex-col contain-paint overflow-hidden rounded-2xl"
    >
      <button
        type="button"
        aria-expanded={!collapsed}
        onClick={() => setCollapsed((c) => !c)}
        className={cn(
          "flex w-full shrink-0 items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-muted-foreground transition-colors hover:text-foreground",
          !collapsed && "border-b border-border/50",
        )}
      >
        <span className="flex items-center gap-1.5">
          {collapsed ? (
            <ChevronRightIcon className="size-3.5" aria-hidden />
          ) : (
            <ChevronDownIcon className="size-3.5" aria-hidden />
          )}
          <span>Agent Lanes</span>
        </span>
        <span className="tabular-nums text-2xs text-muted-foreground/80">
          {overview.liveCount > 0
            ? `${overview.liveCount} live`
            : `${actors.length} ${actors.length === 1 ? "agent" : "agents"}`}
        </span>
      </button>

      {!collapsed ? (
        <div className="min-h-0 overflow-auto overscroll-contain p-2">
          <AgentLanes
            actors={actors}
            tasks={tasks}
            approvals={approvals}
            window={300_000}
            header={false}
            onTaskSelect={handleTaskSelect}
            className="border-0 bg-transparent shadow-none"
          />
        </div>
      ) : null}
    </div>
  );
}

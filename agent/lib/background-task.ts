import { call, type CallStarted, type SessionView } from "eve/events";

/**
 * Returns the background task ID when a tool call starts background work.
 * The model refers to that task by this ID in later replies.
 */
export function startedBackgroundTaskId(event: CallStarted, view: SessionView) {
  const { callId, taskId } = event.data;
  if (!taskId) return undefined;
  const started = call(view, callId);
  return started?.kind === "tool" ? taskId : undefined;
}

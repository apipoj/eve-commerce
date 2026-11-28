import { defineHook } from "eve/hooks";
import { registerBackgroundReplyTarget } from "@/agent/lib/reply-targets";
import { startedBackgroundTaskId } from "@/agent/lib/background-task";

export default defineHook({
  events: {
    "call.started"(event, context) {
      const taskId = startedBackgroundTaskId(event, context.view);
      if (!taskId) return;
      registerBackgroundReplyTarget(taskId, context.session.auth);
    },
  },
});

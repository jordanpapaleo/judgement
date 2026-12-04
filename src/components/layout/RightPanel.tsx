// The right side panel: a Voltron Dock. Judgement's tools come from Voltron
// (Chat, engine: tauri-plugin-voltron-chat; Terminal, engine:
// tauri-plugin-voltron-terminal); the config says which tools may go in which
// region.
import { Dock, type ToolConfig, type ToolDefinition, toolsFor } from "@jordanpapaleo/voltron-ui";
import { chatTool } from "@jordanpapaleo/voltron-ui/chat";
import { terminalTool } from "@jordanpapaleo/voltron-ui/terminal";
import { homeDir } from "@tauri-apps/api/path";
import { useEffect, useMemo, useState } from "react";
import { chatBackend, chatStore } from "../../lib/chat";
import { terminalBackend } from "../../lib/terminal";
import { reportPanelError } from "../../store/errors";
import { judgementRightDock, LEFT_TOOLS } from "../../store/layout";
import { useUIStore } from "../../store/ui";

/** Which tools may go in which region, in "+" order. */
export const JUDGEMENT_TOOL_CONFIG: ToolConfig = {
  left: LEFT_TOOLS.map((t) => t.id),
  right: ["chat", "terminal"],
};

// The home folder, looked up once. A failure is reported once and leaves new
// chats with no primary folder.
let homeLookup: Promise<string | undefined> | null = null;
function lookUpHome(): Promise<string | undefined> {
  homeLookup ??= homeDir().catch((e) => {
    reportPanelError("Couldn't find your home folder, so new chats start without one", e);
    return undefined;
  });
  return homeLookup;
}

/** Tests: forget the cached lookup. */
export function resetHomeLookup() {
  homeLookup = null;
}

/** Judgement's tools; Chat starts new chats in the home folder. */
export function useJudgementTools(): ToolDefinition[] {
  // `null` until the lookup settles, so Chat never starts before it has a folder.
  const [home, setHome] = useState<string | undefined | null>(null);
  useEffect(() => {
    let live = true;
    lookUpHome().then((h) => live && setHome(h));
    return () => {
      live = false;
    };
  }, []);
  return useMemo(() => {
    const terminal = terminalTool({ backend: terminalBackend, scope: "judgement" });
    if (home === null) return [terminal];
    const chat = chatTool({
      backend: chatBackend(),
      store: chatStore(),
      scope: "judgement",
      defaultFolder: home,
      appName: "Judgement",
      onError: reportPanelError,
      onSignIn: () => useUIStore.getState().openSettings("models"),
    });
    return [chat, terminal];
  }, [home]);
}

export function RightPanel() {
  const tools = useJudgementTools();
  return (
    <aside aria-label="Side panel" className="flex h-full min-h-0 flex-col p-1">
      <Dock
        dock={judgementRightDock}
        tools={toolsFor("right", tools, JUDGEMENT_TOOL_CONFIG)}
        emptyState="Nothing here yet"
      />
    </aside>
  );
}

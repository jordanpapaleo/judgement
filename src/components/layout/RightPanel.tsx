// The right side panel: a Voltron Dock. Judgement's tools come from Voltron
// (Terminal, engine: tauri-plugin-voltron-terminal); the config says which
// tools may go in which region.
import { Dock, type ToolConfig, type ToolDefinition, toolsFor } from "@jordanpapaleo/voltron-ui";
import { terminalTool } from "@jordanpapaleo/voltron-ui/terminal";
import { tauriTerminalBackend } from "@jordanpapaleo/voltron-ui/terminal/tauri";
import { judgementRightDock } from "../../store/layout";

export const JUDGEMENT_TOOLS: ToolDefinition[] = [
  terminalTool({ backend: tauriTerminalBackend(), scope: "judgement" }),
];

/** Which tools may go in which region, in "+" order. */
export const JUDGEMENT_TOOL_CONFIG: ToolConfig = {
  right: ["terminal"],
};

export function RightPanel() {
  return (
    <aside aria-label="Side panel" className="flex h-full min-h-0 flex-col p-1">
      <Dock
        dock={judgementRightDock}
        tools={toolsFor("right", JUDGEMENT_TOOLS, JUDGEMENT_TOOL_CONFIG)}
        emptyState="Nothing here yet"
      />
    </aside>
  );
}

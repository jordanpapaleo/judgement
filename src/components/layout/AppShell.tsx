// Workspace frame, composed from Voltron UI: toolbar on top, a resizable left
// column (or its icon rail when closed), the main panel and a right panel.
import { AppFrame, isTyping, Main, SidePanel, usePanelLayout } from "@jordanpapaleo/voltron-ui";
import { type ReactNode, useEffect } from "react";
import { judgementLayout } from "../../store/layout";
import { useUIStore } from "../../store/ui";
import { SettingsModal } from "../settings/SettingsModal";
import { AppToolbar } from "./AppToolbar";
import { IconRail, LeftColumn } from "./LeftColumn";
import { RightPanel } from "./RightPanel";

/** Below this window width both side panels hide (Voltron's shared rule). */
export const NARROW_WIDTH = 900;

export function AppShell({ paused, children }: { paused: boolean | null; children: ReactNode }) {
  const layout = usePanelLayout(judgementLayout);
  const { goBack, goForward, settingsTab, closeSettings } = useUIStore();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!e.metaKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      if (isTyping(e.target)) return;
      e.preventDefault();
      if (e.key === "ArrowLeft") goBack();
      else goForward();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [goBack, goForward]);

  return (
    <AppFrame collapseBelow={NARROW_WIDTH}>
      <AppToolbar paused={paused} />
      <AppFrame.Body>
        <SidePanel {...layout.panel("left")} collapsed={<IconRail />}>
          <LeftColumn />
        </SidePanel>
        <Main overflow="auto" className="px-8 py-6">
          {children}
        </Main>
        <SidePanel {...layout.panel("right")}>
          <RightPanel />
        </SidePanel>
      </AppFrame.Body>
      {settingsTab && <SettingsModal tab={settingsTab} onClose={closeSettings} />}
    </AppFrame>
  );
}

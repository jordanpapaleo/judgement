// Workspace frame, composed from Voltron UI: toolbar on top, a resizable left
// column (or its icon rail when closed), the main panel and a right panel.
import {
  AppFrame,
  isTyping,
  Main,
  Pane,
  PaneWorkspace,
  SidePanel,
  usePanelLayout,
} from "@jordanpapaleo/voltron-ui";
import { type ReactNode, useEffect } from "react";
import { judgementLayout, judgementPanes } from "../../store/layout";
import { type Screen, useUIStore } from "../../store/ui";
import { PanelErrorBanner } from "../PanelErrorBanner";
import { SettingsModal } from "../settings/SettingsModal";
import { AppToolbar } from "./AppToolbar";
import { IconRail, LeftColumn, SettingsButton } from "./LeftColumn";
import { RightPanel } from "./RightPanel";

const SCREEN_TITLES: Record<Screen["name"], string> = {
  learnings: "Learnings",
  knowledge: "Knowledge",
  edit: "Edit",
  combine: "Combine",
  help: "Help",
};

export function AppShell({ paused, children }: { paused: boolean | null; children: ReactNode }) {
  const layout = usePanelLayout(judgementLayout);
  const { goBack, goForward, settingsTab, closeSettings, screen } = useUIStore();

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
    <AppFrame>
      <AppToolbar paused={paused} />
      <AppFrame.Body>
        <SidePanel {...layout.panel("left")} collapsed={<IconRail />} footer={<SettingsButton />}>
          <aside aria-label="Left panel" className="flex h-full min-h-0 flex-col p-1">
            <LeftColumn />
          </aside>
        </SidePanel>
        <Main className="p-1">
          <PaneWorkspace layout={judgementPanes}>
            {() => (
              <Pane title={SCREEN_TITLES[screen.name] ?? "Judgement"}>
                <div className="min-h-0 flex-1 overflow-y-auto px-8 py-6">{children}</div>
              </Pane>
            )}
          </PaneWorkspace>
        </Main>
        <SidePanel {...layout.panel("right")}>
          <RightPanel />
        </SidePanel>
      </AppFrame.Body>
      <PanelErrorBanner />
      {settingsTab && <SettingsModal tab={settingsTab} onClose={closeSettings} />}
    </AppFrame>
  );
}

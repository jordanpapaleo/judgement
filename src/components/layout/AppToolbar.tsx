// Title-bar strip (Voltron Toolbar): panel toggles, Back/Forward, and the participation switch.
import {
  HistoryButtons,
  PanelToggle,
  StatusPill,
  Toolbar,
  usePanelLayout,
} from "@jordanpapaleo/voltron-ui";
import { api } from "../../lib/api";
import { useStoreMutation } from "../../lib/queries";
import { judgementLayout } from "../../store/layout";
import { nav } from "../../store/ui";

export function AppToolbar({ paused }: { paused: boolean | null }) {
  const layout = usePanelLayout(judgementLayout);
  const toggle = useStoreMutation(() => api.setParticipation(paused ? "active" : "paused"));
  return (
    <Toolbar>
      <PanelToggle {...layout.toggle("left")} className="mr-2" />
      <HistoryButtons history={nav} />
      <Toolbar.DragRegion />
      {paused !== null && (
        <StatusPill
          tone={paused ? "warning" : "ok"}
          label={paused ? "Paused" : "Active"}
          ariaLabel={paused ? "Resume Judgement" : "Pause Judgement"}
          title={paused ? "Resume Judgement" : "Pause Judgement"}
          onClick={() => toggle.mutate(undefined)}
          disabled={toggle.isPending}
        />
      )}
      <PanelToggle {...layout.toggle("right")} />
    </Toolbar>
  );
}

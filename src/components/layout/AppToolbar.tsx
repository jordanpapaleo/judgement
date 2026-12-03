// Title-bar strip (Voltron Toolbar): panel toggles, Back/Forward, and the participation switch.
import { Icon } from "@iconify/react";
import {
  IconButton,
  PanelToggle,
  StatusPill,
  Toolbar,
  usePanelLayout,
} from "@jordanpapaleo/voltron-ui";
import { api } from "../../lib/api";
import { useStoreMutation } from "../../lib/queries";
import { judgementLayout } from "../../store/layout";
import { useUIStore } from "../../store/ui";

export function AppToolbar({ paused }: { paused: boolean | null }) {
  const { goBack, goForward, index, history } = useUIStore();
  const layout = usePanelLayout(judgementLayout);
  const toggle = useStoreMutation(() => api.setParticipation(paused ? "active" : "paused"));
  return (
    <Toolbar>
      <PanelToggle {...layout.toggle("left")} className="mr-2" />
      <IconButton label="Back" title="Back (⌘←)" disabled={index <= 0} onClick={goBack}>
        <Icon icon="uil:arrow-left" width={24} height={24} aria-hidden="true" />
      </IconButton>
      <IconButton
        label="Forward"
        title="Forward (⌘→)"
        disabled={index >= history.length - 1}
        onClick={goForward}
      >
        <Icon icon="uil:arrow-right" width={24} height={24} aria-hidden="true" />
      </IconButton>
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

// Title-bar strip (Voltron Toolbar): panel toggles, Back/Forward, and the participation switch.
import { Icon } from "@iconify/react";
import { IconButton, PanelToggle, Toolbar, usePanelLayout } from "@jordanpapaleo/voltron-ui";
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
        <button
          type="button"
          title={paused ? "Resume Judgement" : "Pause Judgement"}
          aria-label={paused ? "Resume Judgement" : "Pause Judgement"}
          onClick={() => toggle.mutate(undefined)}
          disabled={toggle.isPending}
          className="flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-semibold hover:bg-base-200"
        >
          {paused ? (
            <Icon icon="uil:pause" className="h-4 w-4 text-warning" aria-hidden="true" />
          ) : (
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-success" />
          )}
          {paused ? "Paused" : "Active"}
        </button>
      )}
      <PanelToggle {...layout.toggle("right")} />
    </Toolbar>
  );
}

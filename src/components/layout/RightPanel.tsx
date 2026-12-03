// The right side panel: a Voltron Dock. Judgement has no tools for it yet,
// so "+" is empty and the dock says so.
import { Dock } from "@jordanpapaleo/voltron-ui";
import { judgementRightDock } from "../../store/layout";

export function RightPanel() {
  return (
    <aside aria-label="Side panel" className="flex h-full min-h-0 flex-col p-1">
      <Dock dock={judgementRightDock} tools={[]} emptyState="Nothing here yet">
        {() => <Dock.Tab title="Tool">{null}</Dock.Tab>}
      </Dock>
    </aside>
  );
}

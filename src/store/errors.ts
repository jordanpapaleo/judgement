// Errors from the right panel's tools (Chat), shown as a dismissible notice
// above the dock. Judgement has no toasts; its errors are inline notices.
import { create } from "zustand";
import { errorMessage } from "../lib/api";

interface PanelErrors {
  message: string | null;
  dismiss: () => void;
}

export const usePanelErrors = create<PanelErrors>((set) => ({
  message: null,
  dismiss: () => set({ message: null }),
}));

/** Show `what` (and the reason, when there is one) in the right panel. */
export function reportPanelError(what: string, error?: unknown) {
  const message = error === undefined ? what : `${what}: ${errorMessage(error)}`;
  usePanelErrors.setState({ message });
}

import { applyTerminalSettings } from "@jordanpapaleo/voltron-ui/terminal";
import { QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./lib/icons";
import { makeQueryClient } from "./lib/queries";
import { applyJudgementTypography } from "./lib/typography";
import "./styles.css";

applyTerminalSettings();

applyJudgementTypography();

const client = makeQueryClient();

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
);

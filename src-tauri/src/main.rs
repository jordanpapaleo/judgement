// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    // MCP mode serves stdio and returns before any plugin (single-instance,
    // autostart) or window is set up.
    if tauri_plugin_voltron_chat::mcp::maybe_run() {
        return;
    }
    judgement_app_lib::run()
}

// Desktop shell: one window that shows the built web app (dist/). No extra powers.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("error while running Jodtang");
}

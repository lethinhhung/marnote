use tauri::{
    menu::{MenuBuilder, SubmenuBuilder},
    Emitter,
};

pub fn install(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let app_menu = SubmenuBuilder::new(app, "Marnote")
        .text("check_for_updates", "Check for Updates…")
        .build()?;
    let menu = MenuBuilder::new(app).item(&app_menu).build()?;
    app.set_menu(menu)?;
    app.on_menu_event(|app, event| {
        if event.id() == "check_for_updates" {
            let _ = app.emit("marnote://check-for-updates", ());
        }
    });
    Ok(())
}

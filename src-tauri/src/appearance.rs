//! Light / dark / follow Windows (PLAN 3A). The pages pick their colors from
//! `data-theme` on their root (see `src/shared/appearance.ts`); Rust sets the
//! native side (title bars) and gives each new page its theme before it
//! paints, so nothing flashes in the wrong colors.

use serde::{Deserialize, Serialize};
use specta::Type;
use tauri::{AppHandle, Manager, Theme, WebviewWindowBuilder, Wry};
use tauri_specta::Event;
use windows::Foundation::TypedEventHandler;
use windows::Win32::System::Com::{CoInitializeEx, COINIT_MULTITHREADED};
use windows::UI::ViewManagement::{UIColorType, UISettings};

use crate::i18n;
use crate::settings::ThemeMode;
use crate::state::AppState;

/// The native theme for `mode`; `None` follows Windows.
fn native(mode: ThemeMode) -> Option<Theme> {
    match mode {
        ThemeMode::System => None,
        ThemeMode::Light => Some(Theme::Light),
        ThemeMode::Dark => Some(Theme::Dark),
    }
}

fn attribute(mode: ThemeMode) -> &'static str {
    match mode {
        ThemeMode::System => "system",
        ThemeMode::Light => "light",
        ThemeMode::Dark => "dark",
    }
}

/// A new window starts in the current theme: native title bar, and the page's
/// `data-theme` set before its stylesheet applies.
pub fn themed<'a>(
    app: &AppHandle,
    builder: WebviewWindowBuilder<'a, Wry, AppHandle>,
) -> WebviewWindowBuilder<'a, Wry, AppHandle> {
    let (mode, language) = {
        let state = app.state::<AppState>();
        let settings = state.settings.read().unwrap();
        (settings.appearance.theme, settings.appearance.language)
    };
    // The globals are available even when the initial document has no <html>
    // yet. All three values come from closed enums, never from user input.
    builder.theme(native(mode)).initialization_script(format!(
        "window.__VANDAL_SYSTEM_LANGUAGE__ = {:?};
         window.__VANDAL_LANGUAGE__ = {:?};
         if (document.documentElement) {{
             document.documentElement.lang = window.__VANDAL_LANGUAGE__;
             document.documentElement.dataset.theme = {:?};
         }}",
        i18n::system().tag(),
        language.resolve().tag(),
        attribute(mode)
    ))
}

/// The setting changed: every open window's title bar follows (the pages
/// follow `SettingsChanged` themselves).
pub fn apply(app: &AppHandle, mode: ThemeMode) {
    for window in app.webview_windows().values() {
        if let Err(e) = window.set_theme(native(mode)) {
            logln!("[appearance] {}: {e}", window.label());
        }
    }
}

/// Refresh native titles as well as the pages that follow SettingsChanged.
pub fn refresh_titles(app: &AppHandle) {
    for (label, window) in app.webview_windows() {
        let title = if label == crate::settings_window::LABEL {
            crate::settings_window::title(app)
        } else if crate::overlay::is_overlay(&label) {
            i18n::tr!("window.overlay").to_owned()
        } else if crate::editor::id_from_label(&label)
            .is_some_and(|id| crate::editor::has_clipboard_title(app, id))
        {
            crate::editor::clipboard_title(app)
        } else {
            continue;
        };
        if let Err(e) = window.set_title(&title) {
            logln!("[appearance] {label}: {e}");
        }
    }
}

/// The Windows accent color as Windows 11 apps use it: a darker shade on
/// light backgrounds, a lighter one on dark (WinUI's AccentDark1 and
/// AccentLight2), as `#rrggbb`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Type)]
#[serde(rename_all = "camelCase")]
pub struct WindowsAccent {
    pub light: String,
    pub dark: String,
}

/// Rust → pages: the Windows accent changed (None: not available).
#[derive(Debug, Clone, Serialize, Deserialize, Type, Event)]
pub struct WindowsAccentChanged(pub Option<WindowsAccent>);

/// The current Windows accent, if Windows provides one.
pub fn windows_accent() -> Option<WindowsAccent> {
    // SAFETY: plain COM initialization; fine if the thread already has COM.
    unsafe {
        let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
    }
    accent_of(&UISettings::new().ok()?)
}

fn accent_of(ui: &UISettings) -> Option<WindowsAccent> {
    let hex = |t: UIColorType| {
        ui.GetColorValue(t)
            .ok()
            .map(|c| format!("#{:02x}{:02x}{:02x}", c.R, c.G, c.B))
    };
    Some(WindowsAccent {
        light: hex(UIColorType::AccentDark1)?,
        dark: hex(UIColorType::AccentLight2)?,
    })
}

/// Tell the pages whenever the Windows accent changes (Settings ›
/// Personalization › Colors), for the app's lifetime.
pub fn watch_windows_accent(app: &AppHandle) {
    let app = app.clone();
    std::thread::spawn(move || {
        // SAFETY: plain COM initialization for this thread.
        unsafe {
            let _ = CoInitializeEx(None, COINIT_MULTITHREADED);
        }
        let Ok(ui) = UISettings::new() else {
            logln!("[appearance] no UISettings: the Windows accent won't update live");
            return;
        };
        let last = std::sync::Mutex::new(accent_of(&ui));
        let handler = TypedEventHandler::new(move |sender: windows::core::Ref<UISettings>, _| {
            if let Some(ui) = sender.as_ref() {
                let now = accent_of(ui);
                // Also fires for light/dark switches: only report real changes.
                let mut last = last.lock().unwrap();
                if now != *last {
                    last.clone_from(&now);
                    let _ = WindowsAccentChanged(now).emit(&app);
                }
            }
            Ok(())
        });
        if let Err(e) = ui.ColorValuesChanged(&handler) {
            logln!("[appearance] can't watch the Windows accent: {e}");
            return;
        }
        // The subscription lives as long as `ui`: keep it for the app's lifetime.
        std::mem::forget(ui);
    });
}

//! The markup's customizable shortcuts (PLAN 3F): a key for each tool and for
//! swapping colors, used by quick edit and the editor. Unlike the capture
//! hotkeys they aren't global, so Windows never sees them.
//!
//! A shortcut is a letter, alone or with Ctrl, Alt and Shift (`"V"`,
//! `"Ctrl+Shift+L"`). Never Win (global shortcuts), never digits (they pick
//! sizes, colors and fonts), never Ctrl+Alt (AltGr, which types characters),
//! and never one of the markup's fixed shortcuts ([`FIXED`]).

use crate::i18n::tr;
use serde::{Deserialize, Serialize};
use specta::Type;

/// Human-readable, e.g. `"V"` or `"Ctrl+L"`. `None` = no shortcut.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Type)]
#[serde(default, rename_all = "camelCase")]
pub struct Shortcuts {
    pub select: Option<String>,
    pub pen: Option<String>,
    pub highlighter: Option<String>,
    pub line: Option<String>,
    pub arrow: Option<String>,
    pub rect: Option<String>,
    pub ellipse: Option<String>,
    pub text: Option<String>,
    pub callout: Option<String>,
    pub redact: Option<String>,
    pub spotlight: Option<String>,
    pub step: Option<String>,
    /// The editor's crop.
    pub crop: Option<String>,
    /// Swap the two colors (PLAN 3D.15).
    pub swap_colors: Option<String>,
    /// The eyedropper: pick either chip color from the screen (PLAN 3Y.3).
    pub eyedropper: Option<String>,
    /// The editor's resize mode (PLAN 3Z), as Figma's Scale tool.
    pub resize: Option<String>,
}

impl Default for Shortcuts {
    fn default() -> Self {
        let key = |k: &str| Some(k.to_string());
        Self {
            select: key("V"),
            pen: key("P"),
            highlighter: key("H"),
            line: key("L"),
            arrow: key("A"),
            rect: key("R"),
            ellipse: key("E"),
            text: key("T"),
            // C is the editor's crop: "call-O-ut".
            callout: key("O"),
            redact: key("B"),
            spotlight: key("S"),
            step: key("N"),
            crop: key("C"),
            swap_colors: key("X"),
            eyedropper: key("I"),
            resize: key("K"),
        }
    }
}

/// The markup's fixed shortcuts with letters, which no customizable one may
/// take. Kept in step with `useMarkupKeys.ts`, `EditorApp.tsx` and
/// `OverlayApp.tsx`.
pub const FIXED: &[(&str, &str)] = &[
    ("Ctrl+Z", "action.undo"),
    ("Ctrl+Shift+Z", "action.redo"),
    ("Ctrl+Y", "action.redo"),
    ("Ctrl+R", "action.redo"),
    ("Ctrl+A", "action.selectAll"),
    ("Ctrl+D", "action.duplicate"),
    ("Ctrl+B", "action.bold"),
    ("Ctrl+I", "action.italic"),
    ("Ctrl+C", "action.copy"),
    ("Ctrl+Shift+C", "action.copyMarks"),
    ("Ctrl+V", "action.paste"),
    ("Ctrl+S", "action.save"),
    ("Ctrl+Shift+S", "action.saveAs"),
    ("Ctrl+E", "action.openEditor"),
    ("Ctrl+W", "action.closeEditor"),
    ("Ctrl+N", "action.newCapture"),
    ("Ctrl+O", "action.openImage"),
];

impl Shortcuts {
    /// Each shortcut with what it does, for messages.
    fn entries_mut(&mut self) -> [(&'static str, &mut Option<String>); 16] {
        [
            ("tool.select", &mut self.select),
            ("tool.pen", &mut self.pen),
            ("tool.highlighter", &mut self.highlighter),
            ("tool.line", &mut self.line),
            ("tool.arrow", &mut self.arrow),
            ("tool.rectangle", &mut self.rect),
            ("tool.ellipse", &mut self.ellipse),
            ("tool.text", &mut self.text),
            ("tool.callout", &mut self.callout),
            ("tool.redact", &mut self.redact),
            ("tool.spotlight", &mut self.spotlight),
            ("tool.step", &mut self.step),
            ("tool.crop", &mut self.crop),
            ("tool.swapColors", &mut self.swap_colors),
            ("tool.eyedropper", &mut self.eyedropper),
            ("tool.resize", &mut self.resize),
        ]
    }

    /// Spelled the one way (`Ctrl+Alt+Shift+K`), or why one can't work.
    pub fn checked(mut self) -> Result<Self, String> {
        let mut seen: Vec<(String, &'static str)> = Vec::new();
        for (name, value) in self.entries_mut() {
            let Some(raw) = value.as_deref() else {
                continue;
            };
            if raw.trim().is_empty() {
                *value = None;
                continue;
            }
            let combo = check_one(raw)
                .map_err(|e| tr!("shortcut.invalidTool", tool = tr!(name), error = e))?;
            if let Some((_, other)) = seen.iter().find(|(c, _)| *c == combo) {
                return Err(tr!(
                    "shortcut.conflict",
                    shortcut = combo,
                    first = tr!(other),
                    second = tr!(name)
                ));
            }
            seen.push((combo.clone(), name));
            *value = Some(combo);
        }
        Ok(self)
    }
}

/// One shortcut spelled the one way, or why it can't be one (not counting
/// other tools using it).
pub fn check_one(raw: &str) -> Result<String, String> {
    let combo = normalize(raw)?;
    match FIXED.iter().find(|(f, _)| *f == combo) {
        Some((_, what)) => Err(tr!(
            "shortcut.reserved",
            shortcut = combo,
            action = tr!(what)
        )),
        None => Ok(combo),
    }
}

/// `"shift + ctrl + l"` → `"Ctrl+Shift+L"`.
fn normalize(raw: &str) -> Result<String, String> {
    let parts: Vec<&str> = raw.split('+').map(str::trim).collect();
    let (key, mods) = parts.split_last().expect("split yields one part");
    let (mut ctrl, mut alt, mut shift) = (false, false, false);
    for m in mods {
        match m.to_ascii_lowercase().as_str() {
            "ctrl" | "control" => ctrl = true,
            "alt" => alt = true,
            "shift" => shift = true,
            "win" | "windows" | "super" | "meta" => return Err(tr!("shortcut.win").into()),
            _ => return Err(tr!("shortcut.invalid", shortcut = raw)),
        }
    }
    if ctrl && alt {
        return Err(tr!("shortcut.altGr").into());
    }
    let mut chars = key.chars();
    let letter = match (chars.next(), chars.next()) {
        (Some(c), None) if c.is_ascii_alphabetic() => c.to_ascii_uppercase(),
        (Some(c), None) if c.is_ascii_digit() => return Err(tr!("shortcut.numbers").into()),
        _ => return Err(tr!("shortcut.letter").into()),
    };
    let mut out = String::new();
    for (held, name) in [(ctrl, "Ctrl+"), (alt, "Alt+"), (shift, "Shift+")] {
        if held {
            out.push_str(name);
        }
    }
    out.push(letter);
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defaults_are_valid() {
        assert_eq!(Shortcuts::default().checked(), Ok(Shortcuts::default()));
    }

    #[test]
    fn spells_one_way() {
        assert_eq!(normalize("shift + ctrl + l").unwrap(), "Ctrl+Shift+L");
        assert_eq!(normalize("alt+x").unwrap(), "Alt+X");
        assert_eq!(normalize("v").unwrap(), "V");
    }

    #[test]
    fn refuses_what_cant_work() {
        assert!(normalize("Win+L").is_err());
        assert!(normalize("Ctrl+Alt+L").is_err());
        assert!(normalize("Ctrl+1").is_err());
        assert!(normalize("F5").is_err());
        assert!(normalize("Hyper+L").is_err());
        assert!(normalize("").is_err());
    }

    #[test]
    fn refuses_fixed_and_repeated() {
        let s = Shortcuts {
            pen: Some("ctrl+z".into()),
            ..Shortcuts::default()
        };
        assert!(s.checked().unwrap_err().contains("Undo"));
        let s = Shortcuts {
            pen: Some("L".into()),
            ..Shortcuts::default()
        };
        assert!(s.checked().unwrap_err().contains("Line"));
    }

    #[test]
    fn clears_blanks() {
        let s = Shortcuts {
            pen: Some(" ".into()),
            ..Shortcuts::default()
        };
        assert_eq!(s.checked().unwrap().pen, None);
    }
}

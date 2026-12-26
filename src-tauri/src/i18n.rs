//! The stored language preference and the locale used by both Rust and the
//! webviews. Follow the Windows display language, not the regional format.

use std::collections::BTreeMap;
use std::fmt::{Display, Write};
use std::sync::{LazyLock, RwLock};

use serde::{Deserialize, Deserializer, Serialize};
use specta::Type;

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Type)]
pub enum Language {
    #[default]
    #[serde(rename = "system")]
    System,
    #[serde(rename = "en")]
    English,
}

// A missing field gets System via Appearance's default. An unsupported value
// (e.g. a language added by a newer build) must not reset unrelated settings.
impl<'de> Deserialize<'de> for Language {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let value = serde_json::Value::deserialize(deserializer)?;
        Ok(match value.as_str() {
            Some("system") => Self::System,
            _ => Self::English,
        })
    }
}

impl Language {
    pub fn resolve(self) -> Locale {
        match self {
            Self::System => system(),
            Self::English => Locale::English,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Locale {
    English,
}

impl Locale {
    pub fn tag(self) -> &'static str {
        match self {
            Self::English => "en",
        }
    }
}

pub fn system() -> Locale {
    Locale::English
}

// Codecs and validators can produce user-facing errors without an AppHandle.
// Cache only the resolved locale here. The preference lives in settings.
// A dialog can keep this copy even if the user switches while it's open.
static CURRENT: RwLock<Locale> = RwLock::new(Locale::English);

pub fn set(language: Language) {
    *CURRENT.write().unwrap() = language.resolve();
}

pub fn current() -> Locale {
    *CURRENT.read().unwrap()
}

type Catalog = BTreeMap<&'static str, String>;

static ENGLISH: LazyLock<Catalog> =
    LazyLock::new(|| serde_json::from_str(include_str!("../locales/en.json")).unwrap());

impl Locale {
    pub fn text(self, key: &'static str) -> &'static str {
        let messages = match self {
            Self::English => &ENGLISH,
        };
        let message = messages.get(key);
        debug_assert!(message.is_some(), "Missing translation: {key}");
        message.map_or(key, String::as_str)
    }
}

// Substitute in one pass: braces in a file name or an OS error are data.
pub fn interpolate(mut text: &str, fields: &[(&str, &dyn Display)]) -> String {
    let mut out = String::with_capacity(text.len());
    while let Some((before, rest)) = text.split_once('{') {
        let Some((name, after)) = rest.split_once('}') else {
            break;
        };
        out.push_str(before);
        if let Some((_, value)) = fields.iter().find(|(k, _)| *k == name) {
            write!(out, "{value}").unwrap();
        } else {
            debug_assert!(false, "Missing argument: {name}");
            write!(out, "{{{name}}}").unwrap();
        }
        text = after;
    }
    out.push_str(text);
    out
}

/// A plain label borrows from the catalog. Messages with named arguments
/// allocate just the result and let each language choose the word order.
macro_rules! tr {
    ($key:expr) => {
        $crate::i18n::current().text($key)
    };
    ($key:expr, $($name:ident = $value:expr),+ $(,)?) => {
        $crate::i18n::interpolate(
            $crate::i18n::current().text($key),
            &[$((stringify!($name), &$value)),+],
        )
    };
}

pub(crate) use tr;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn arguments_can_move_and_repeat_but_are_never_reparsed() {
        assert_eq!(
            interpolate("{b} {a} {b}", &[("a", &"shot {b}.png"), ("b", &42)]),
            "42 shot {b}.png 42"
        );
    }

    #[test]
    fn preferences_round_trip_and_override_the_display_language() {
        for (preference, name) in [(Language::System, "system"), (Language::English, "en")] {
            let stored = serde_json::to_value(preference).unwrap();
            assert_eq!(stored, name);
            assert_eq!(
                serde_json::from_value::<Language>(stored).unwrap(),
                preference
            );
        }
        assert_eq!(Language::English.resolve(), Locale::English);
    }
}

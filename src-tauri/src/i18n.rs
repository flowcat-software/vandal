//! The stored language preference and the locale used by both Rust and the
//! webviews. Follow the Windows display language, not the regional format.

use std::collections::BTreeMap;
use std::fmt::{Display, Write};
use std::sync::{LazyLock, RwLock};

use serde::{Deserialize, Deserializer, Serialize};
use specta::Type;
use windows::core::PWSTR;
use windows::Win32::Globalization::{GetUserPreferredUILanguages, MUI_LANGUAGE_NAME};

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Type)]
pub enum Language {
    #[default]
    #[serde(rename = "system")]
    System,
    #[serde(rename = "en")]
    English,
    #[serde(rename = "zh-CN")]
    SimplifiedChinese,
}

// A missing field gets System via Appearance's default. An unsupported value
// (e.g. a language added by a newer build) must not reset unrelated settings.
impl<'de> Deserialize<'de> for Language {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let value = serde_json::Value::deserialize(deserializer)?;
        Ok(match value.as_str() {
            Some("system") => Self::System,
            Some("zh-CN") => Self::SimplifiedChinese,
            _ => Self::English,
        })
    }
}

impl Language {
    pub fn resolve(self) -> Locale {
        match self {
            Self::System => system(),
            Self::English => Locale::English,
            Self::SimplifiedChinese => Locale::SimplifiedChinese,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Locale {
    English,
    SimplifiedChinese,
}

impl Locale {
    pub fn tag(self) -> &'static str {
        match self {
            Self::English => "en",
            Self::SimplifiedChinese => "zh-CN",
        }
    }

    fn from_tag(tag: &str) -> Self {
        let mut parts = tag.split('-');
        let language = parts.next().unwrap_or_default();
        let script_or_region = parts.next().unwrap_or_default();
        if language.eq_ignore_ascii_case("zh")
            && ["Hans", "CN", "SG"]
                .iter()
                .any(|s| script_or_region.eq_ignore_ascii_case(s))
        {
            Self::SimplifiedChinese
        } else {
            Self::English
        }
    }
}

/// Windows applies display language changes at sign-in.
pub fn system() -> Locale {
    static SYSTEM: LazyLock<Locale> =
        LazyLock::new(|| display_language().map_or(Locale::English, |tag| Locale::from_tag(&tag)));
    *SYSTEM
}

fn display_language() -> Option<String> {
    let (mut count, mut len) = (0, 0);
    // SAFETY: query the required UTF-16 buffer length first, then pass an
    // initialized buffer of that many elements. The list is NUL-separated.
    unsafe {
        GetUserPreferredUILanguages(MUI_LANGUAGE_NAME, &mut count, None, &mut len).ok()?;
        if len == 0 {
            return None;
        }
        let mut buffer = vec![0; len as usize];
        GetUserPreferredUILanguages(
            MUI_LANGUAGE_NAME,
            &mut count,
            Some(PWSTR(buffer.as_mut_ptr())),
            &mut len,
        )
        .ok()?;
        let first = buffer.split(|&c| c == 0).next()?;
        String::from_utf16(first).ok()
    }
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
static CHINESE: LazyLock<Catalog> =
    LazyLock::new(|| serde_json::from_str(include_str!("../locales/zh-CN.json")).unwrap());

impl Locale {
    pub fn text(self, key: &'static str) -> &'static str {
        let messages = match self {
            Self::English => &ENGLISH,
            Self::SimplifiedChinese => &CHINESE,
        };
        let message = messages
            .get(key)
            .filter(|s| !s.is_empty())
            .or_else(|| ENGLISH.get(key));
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

    fn placeholders(text: &str) -> Vec<&str> {
        let mut names = Vec::new();
        let mut parts = text.split('{');
        assert!(!parts.next().unwrap().contains('}'), "{text}");
        for part in parts {
            let (name, rest) = part.split_once('}').expect("unclosed placeholder");
            assert!(!name.is_empty() && !rest.contains('}'), "{text}");
            assert!(
                name.chars().all(|c| c.is_ascii_alphanumeric() || c == '_'),
                "{text}"
            );
            names.push(name);
        }
        names.sort_unstable();
        names
    }

    #[test]
    fn native_messages_have_the_same_keys_and_arguments() {
        for key in CHINESE.keys() {
            assert!(ENGLISH.contains_key(key), "Unexpected key: {key}");
        }
        for (&key, english) in ENGLISH.iter() {
            let chinese = CHINESE
                .get(key)
                .unwrap_or_else(|| panic!("Missing key: {key}"));
            assert!(
                !english.trim().is_empty() && !chinese.trim().is_empty(),
                "{key}"
            );
            assert_eq!(placeholders(english), placeholders(chinese), "{key}");
        }
    }

    #[test]
    fn arguments_can_move_and_repeat_but_are_never_reparsed() {
        assert_eq!(
            interpolate("{b} {a} {b}", &[("a", &"截图 {b}.png"), ("b", &42)]),
            "42 截图 {b}.png 42"
        );
    }

    #[test]
    fn preferences_round_trip_and_override_the_display_language() {
        for (preference, name) in [
            (Language::System, "system"),
            (Language::English, "en"),
            (Language::SimplifiedChinese, "zh-CN"),
        ] {
            let stored = serde_json::to_value(preference).unwrap();
            assert_eq!(stored, name);
            assert_eq!(
                serde_json::from_value::<Language>(stored).unwrap(),
                preference
            );
        }
        assert_eq!(Language::English.resolve(), Locale::English);
        assert_eq!(
            Language::SimplifiedChinese.resolve(),
            Locale::SimplifiedChinese
        );
    }

    #[test]
    fn display_language_distinguishes_chinese_scripts() {
        for tag in ["zh-CN", "zh-SG", "zh-Hans", "zh-Hans-CN", "ZH-hans-sg"] {
            assert_eq!(Locale::from_tag(tag).tag(), "zh-CN", "{tag}");
        }
        for tag in [
            "zh",
            "zh-TW",
            "zh-HK",
            "zh-MO",
            "zh-Hant-CN",
            "en-US",
            "ja",
            "",
        ] {
            assert_eq!(Locale::from_tag(tag).tag(), "en", "{tag}");
        }
    }
}

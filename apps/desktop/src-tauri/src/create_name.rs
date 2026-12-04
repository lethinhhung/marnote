pub(crate) fn with_suffix(path: &str, suffix: u32, markdown: bool) -> String {
    let (parent, name) = path.rsplit_once('/').unwrap_or(("", path));
    let (stem, extension) = if markdown {
        let len = name.len();
        if len >= 3 && name[len - 3..].to_lowercase() == ".md" {
            (name[..len - 3].to_string(), &name[len - 3..])
        } else {
            (name.to_string(), "")
        }
    } else {
        (name.to_string(), "")
    };
    let filename = format!("{stem}-{suffix}{extension}");
    if parent.is_empty() {
        filename
    } else {
        format!("{parent}/{filename}")
    }
}

#[cfg(test)]
#[path = "create_name_tests.rs"]
mod tests;

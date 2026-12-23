fn main() {
    println!("cargo:rerun-if-changed=.env.local");
    println!("cargo:rerun-if-changed=ui");
    if let Ok(config) = std::fs::read_to_string(".env.local") {
        for line in config.lines() {
            if let Some((name, value)) = line.split_once('=') {
                if matches!(name, "SUPABASE_URL" | "SUPABASE_PUBLISHABLE_KEY")
                    && std::env::var_os(name).is_none()
                {
                    println!("cargo:rustc-env={name}={}", value.trim());
                }
            }
        }
    }
    tauri_build::build()
}

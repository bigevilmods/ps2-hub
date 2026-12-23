# PS2 HUB

PS2 HUB is a free Windows app for the PlayStation 2 modding community. Find, share and download mods, recomps, textures, tools and tutorials in one place.

![PS2 HUB home screen](docs/screenshot.jpg)

## Features

- **Browse and search** mods, recomps, textures, tools, code, models, audio and tutorials.
- **Publish your work** by uploading a file of up to 50 MB or by connecting your GitHub account and picking a repository.
- **Stay in sync with GitHub:** projects linked to a repository show its latest release.
- **Join the community** with ratings, comments, general chat, friends and private messages.
- **Automatic updates:** the app installs new versions from this repository.
- **Five languages:** English, Portuguese, Spanish, French and Arabic.

## Download

1. Get `PS2-HUB.exe` from the [latest release](https://github.com/bigevilmods/ps2-hub/releases/latest).
2. Save it in a folder you can write to, such as Documents, and open it.

It requires Windows with [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/). The app is not digitally signed, so Windows may show a SmartScreen warning.

You can browse and download without an account. Create one to publish, comment and chat.

> Files are published by users and are not scanned for malware. Only download from authors you trust.

## Build from source

You need stable Rust with the MSVC build tools. Copy `.env.example` to `.env.local`, fill in your own Supabase project, then run:

```
cargo run
```

Built with [Tauri](https://tauri.app), Rust, JavaScript and [Supabase](https://supabase.com). The full guide is in [docs/GUIDE.pt-BR.md](docs/GUIDE.pt-BR.md) (Portuguese).

---

PS2 HUB is a community project and is not affiliated with Sony Interactive Entertainment. Game names and images belong to their respective owners.

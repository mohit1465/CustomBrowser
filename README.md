# CustomBrowser

A custom Chromium-based desktop web browser built with Electron, featuring a clean white top toolbar, centered pill URL bar, rounded pill tabs with a glowing active tab highlight, Windows-style caption controls, a collapsible sidebar (Bookmarks, History, Downloads), Find-in-Page (`Ctrl+F`), and a Settings panel.

## Run in Development

```powershell
cd c:\Users\My\Desktop\Videos\CustomBrowser
electron .
```

(Or `npm start` if `electron` is installed in local `node_modules`.)

## Built Windows Executable (`.exe`)

Run the offline portable packager script:

```powershell
powershell -ExecutionPolicy Bypass -File .\build-exe.ps1
```

This builds `dist\CustomBrowser-win32-x64\CustomBrowser.exe` with all required runtime libraries bundled alongside `resources\app\`. Keep `CustomBrowser.exe` inside the `CustomBrowser-win32-x64` folder (or create a Windows desktop shortcut to `CustomBrowser.exe`).

If you want a single-file installer/portable `.exe` using `electron-builder`:

```powershell
npm install
npm run build:installer
```

package main

import (
	"embed"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	goruntime "runtime"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/mac"
	"github.com/wailsapp/wails/v2/pkg/options/windows"

	"ninedeck/internal/appinfo"
	"ninedeck/internal/logging"
	"ninedeck/internal/startup"
	"ninedeck/internal/storage"
)

//go:embed all:frontend/dist
var assets embed.FS

// dataDirectory returns the settings folder, and the one used under the app's old name.
func dataDirectory() (dir, old string) {
	// Development and testing can point NineDeck at a scratch directory.
	if d := os.Getenv("NINEDECK_DATA_DIR"); d != "" {
		return d, ""
	}
	if goruntime.GOOS == "windows" {
		if d := os.Getenv("LOCALAPPDATA"); d != "" {
			return filepath.Join(d, appinfo.Name), filepath.Join(d, appinfo.OldName)
		}
	}
	d, err := os.UserConfigDir()
	if err != nil {
		d = os.TempDir()
	}
	return filepath.Join(d, appinfo.Name), filepath.Join(d, appinfo.OldName)
}

func main() {
	minimized := flag.Bool("minimized", false, "start in the system tray")
	debug := flag.Bool("debug", false, "verbose logging")
	flag.Parse()

	dataDir, oldDir := dataDirectory()
	log, logPath, closer := logging.Setup(filepath.Join(dataDir, "logs"), *debug)
	defer closer.Close()
	log.Info("starting", "version", appinfo.Version, "os", goruntime.GOOS, "arch", goruntime.GOARCH)

	if oldDir != "" {
		adopted, err := storage.Adopt(oldDir, dataDir)
		if err != nil {
			log.Error("carrying over old settings", "err", err)
		}
		if adopted {
			log.Info("carried over settings", "from", appinfo.OldName)
			// The setting itself came along, so NineDeck adds its own entry.
			if err := startup.RemoveOld(); err != nil {
				log.Warn("removing the old startup entry", "err", err)
			}
		}
	}

	app, err := NewApp(dataDir, log, logPath)
	if err != nil {
		log.Error("init failed", "err", err)
		fmt.Fprintln(os.Stderr, "NineDeck could not start:", err)
		os.Exit(1)
	}
	cfg := app.cur.Load()
	startHidden := (*minimized || cfg.Settings.StartMinimized) && cfg.Onboarded && (goruntime.GOOS == "windows" || goruntime.GOOS == "darwin")
	app.windowVisible = !startHidden

	err = wails.Run(&options.App{
		Title:       appinfo.Name,
		Width:       1200,
		Height:      780,
		MinWidth:    980,
		MinHeight:   660,
		StartHidden: startHidden,
		// macOS: the close button hides NineDeck (it keeps running in the menu
		// bar); ⌘Q and "Quit NineDeck" quit. Windows handles close in OnBeforeClose.
		HideWindowOnClose: goruntime.GOOS == "darwin",
		BackgroundColour:  &options.RGBA{R: 11, G: 11, B: 14, A: 255},
		AssetServer:       &assetserver.Options{Assets: assets},
		OnStartup:         app.startup,
		OnDomReady:        app.domReady,
		OnBeforeClose:     app.beforeClose,
		OnShutdown:        app.shutdown,
		Bind:              []interface{}{app},
		SingleInstanceLock: &options.SingleInstanceLock{
			UniqueId:               appinfo.SingleInstanceID,
			OnSecondInstanceLaunch: func(options.SecondInstanceData) { app.showWindow() },
		},
		Mac: &mac.Options{
			TitleBar:   mac.TitleBarDefault(),
			Appearance: mac.DefaultAppearance,
			About:      &mac.AboutInfo{Title: appinfo.Name + " " + appinfo.Version, Message: "Turn your numeric keypad into a command deck."},
		},
		Windows: &windows.Options{
			Theme:               windows.Dark,
			WindowClassName:     appinfo.MainWindowClass,
			WebviewUserDataPath: filepath.Join(dataDir, "WebView2"),
			DisablePinchZoom:    true,
		},
	})
	if err != nil {
		log.Error("wails", "err", err)
		fmt.Fprintln(os.Stderr, "NineDeck error:", err)
		os.Exit(1)
	}
}

//go:build !windows && !darwin

package overlay

import (
	"log/slog"

	"ninedeck/internal/platform/win32"
	"ninedeck/internal/storage"
)

// Overlay is a no-op off Windows and macOS.
type Overlay struct{}

// New returns a no-op overlay.
func New(loop *win32.Loop, log *slog.Logger) *Overlay { return &Overlay{} }

func (o *Overlay) SetHandlers(Handlers)              {}
func (o *Overlay) Configure(storage.OverlaySettings) {}
func (o *Overlay) Show(State)                        {}
func (o *Overlay) Toggle(State)                      {}
func (o *Overlay) Update(State)                      {}
func (o *Overlay) Highlight(int, bool)               {}
func (o *Overlay) Hide()                             {}
func (o *Overlay) SetWindowVisible(bool)             {}

// Monitors returns nothing here.
func Monitors() []MonitorInfo { return nil }

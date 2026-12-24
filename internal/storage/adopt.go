package storage

import (
	"errors"
	"os"
	"path/filepath"
)

// Adopt copies the config and its backup from oldDir when newDir has none yet.
// It carries profiles over from an earlier app name (NineDeck was NumDeck
// before 1.1). The old folder is left as it was. It reports whether anything
// was copied.
func Adopt(oldDir, newDir string) (bool, error) {
	for _, f := range []string{configFile, backupFile} {
		if _, err := os.Stat(filepath.Join(newDir, f)); err == nil {
			return false, nil
		} else if !errors.Is(err, os.ErrNotExist) {
			return false, err
		}
	}
	if err := os.MkdirAll(newDir, 0o700); err != nil {
		return false, err
	}
	copied := false
	// The backup goes first, so an interrupted copy can still be loaded.
	for _, f := range []string{backupFile, configFile} {
		data, err := os.ReadFile(filepath.Join(oldDir, f))
		if errors.Is(err, os.ErrNotExist) {
			continue
		}
		if err != nil {
			return copied, err
		}
		if err := WriteFileAtomic(filepath.Join(newDir, f), data); err != nil {
			return copied, err
		}
		copied = true
	}
	return copied, nil
}

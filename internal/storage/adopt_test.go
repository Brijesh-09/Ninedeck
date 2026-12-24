package storage

import (
	"os"
	"path/filepath"
	"testing"
)

func TestAdopt(t *testing.T) {
	write := func(dir, name, text string) {
		t.Helper()
		if err := os.WriteFile(filepath.Join(dir, name), []byte(text), 0o600); err != nil {
			t.Fatal(err)
		}
	}
	read := func(dir, name string) string {
		b, _ := os.ReadFile(filepath.Join(dir, name))
		return string(b)
	}

	old, fresh := t.TempDir(), filepath.Join(t.TempDir(), "NineDeck")
	write(old, configFile, "config")
	write(old, backupFile, "backup")
	if ok, err := Adopt(old, fresh); !ok || err != nil {
		t.Fatalf("Adopt = %v, %v", ok, err)
	}
	if read(fresh, configFile) != "config" || read(fresh, backupFile) != "backup" {
		t.Fatal("settings were not copied")
	}
	if read(old, configFile) != "config" {
		t.Fatal("the old settings were changed")
	}

	// Later starts must not overwrite newer settings.
	write(fresh, configFile, "newer")
	if ok, err := Adopt(old, fresh); ok || err != nil || read(fresh, configFile) != "newer" {
		t.Fatalf("second Adopt = %v, %v, config %q", ok, err, read(fresh, configFile))
	}
	// Not even when only the backup is left.
	os.Remove(filepath.Join(fresh, configFile))
	if ok, _ := Adopt(old, fresh); ok {
		t.Fatal("replaced settings that still have a backup")
	}

	if ok, err := Adopt(filepath.Join(old, "missing"), t.TempDir()); ok || err != nil {
		t.Fatalf("no old settings: %v, %v", ok, err)
	}
}

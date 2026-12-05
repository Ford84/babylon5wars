# Starship Designer changelog

## 1.10.0
- Relocate designer-specific implementation into optional module; retain compatibility entry points.
- Server-controlled master, experimental battle and balance switches; preserve existing drafts and battles.
- Independent regression commands and branch/PR checks.
- Ordinary battle deletion no longer explicitly queries the optional pin table; existing foreign-key cascade removes only the deleted game's pinned hull.
- Designer render/load failures are isolated from the core lobby by a module error boundary.

## 1.9.0
Integrated Centauri designer and release verification (PR #85). See docs/ship-valuation.md for historical work.

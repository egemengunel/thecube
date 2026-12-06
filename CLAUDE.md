# CLAUDE.md

Küp Testi web app. Read the design first: [docs/superpowers/specs/2026-12-06-kup-testi-design.md](docs/superpowers/specs/2026-12-06-kup-testi-design.md), then [docs/WORKPLAN.md](docs/WORKPLAN.md) and your own checklist in `docs/workflows/`.

- All user-facing copy is **Turkish** and comes from [docs/content/kup-testi-oturum-gecmisi.md](docs/content/kup-testi-oturum-gecmisi.md). Don't invent interpretations; if copy is missing, flag it for the therapist.
- Always frame the experience as a self-reflection game, never a scientific/diagnostic test. Keep the closing "talk to a professional" note.
- 3 developers work in parallel on a ~6h MVP: each works only on their branch (`a/play-flow`, `b/results`, `c/generate-api`) and only in the files they own. Nobody works on `main`; everything is merged into `main` at the end.
- Superpowers skills live in `.claude/skills/` — use brainstorming before new features and writing-plans before multi-step work.

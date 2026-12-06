# CLAUDE.md

Küp Testi web app. Read [docs/BRIEF.md](docs/BRIEF.md) first.

- All user-facing copy is **Turkish** and comes from [docs/content/kup-testi-oturum-gecmisi.md](docs/content/kup-testi-oturum-gecmisi.md). Don't invent interpretations; if copy is missing, flag it for the therapist.
- Always frame the experience as a self-reflection game, never a scientific/diagnostic test. Keep the closing "talk to a professional" note.
- 3 developers work in parallel on a ~6h MVP: keep PRs small, work on feature branches off `main`, don't push directly to `main`.
- Superpowers skills live in `.claude/skills/` — use brainstorming before new features and writing-plans before multi-step work.

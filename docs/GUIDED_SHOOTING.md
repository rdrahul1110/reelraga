# Guided shooting (P0)

Approved feature: a manual, one-shot-at-a-time filming checklist inside the existing shot list.

- Start, resume, previous, skip, mark ready, retake and review.
- Use the supplied filming order, while retaining the original Reel shot number.
- Display available setup, framing, lines, action, text, duration estimate and checks.
- Use the creator's normal camera; text cards are prepared rather than recorded.
- Missing optional information is omitted or labelled; an invalid or unusable shot list cannot start.
- Skipped or incomplete shots do not count as finished.
- Device-local progress is separate for each draft and normalized shot-list version. A changed board invalidates old completion marks. No cross-device synchronization or recording verification.
- The existing script-generation inputs, outputs, prompts and writer are unchanged. Do not modify them as part of guided shooting. Existing voice practice remains explicitly opt-in.
- Context continuity and format-adaptive creation remain separate, deferred work. Personalized editing guide is a separate future feature.

Implementation: `src/components/script/GuidedShooting.tsx`, `ShotList.tsx`, `src/lib/guidedShoot.ts`, and a separate local progress store. Focused regression coverage in `src/test/guidedShoot.test.ts` and `src/test/shotList.test.tsx`.

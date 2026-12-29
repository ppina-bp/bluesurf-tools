---
title: Surf Phase 3 slice commits
---

Cursor's built-in agent harness also injects git guidance ("only create commits when requested"). That harness text is not editable in Customize → User Rules.

When you are executing **bluesurf-ticket** Phase 3 per `bluesurf-tools` **phase-3-implement.md**, treat slice commits as part of the workflow:

- Create **one git commit per tdd vertical slice** (and post-review fixups) without waiting for a separate "please commit" each time, once `plan.md` is signed off and you are on the ticket's feature branch.
- Use conventional commit subjects ending with `({CODE})` and cite plan **Requirement** IDs in the body.
- This does **not** allow push, force-push, or PR flows that push — still follow **No push until I say so**.

For all other work (generic **implement**, one-off fixes, unrelated repos), commit only when I explicitly ask, unless another skill or my message in this chat says otherwise.
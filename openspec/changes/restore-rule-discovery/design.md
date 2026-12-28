## Selection and verification

The router uses literal trigger phrases for these rules. Eleven specific requests missed their intended targets in the baseline evaluation. Preserve multi-rule matches and test actual selection under the existing budget. No change to ranking or provider access is needed.

### evals/router-routing-cases.json

- Lines 296–363. Exercise user intent in eleven positive cases and a shared negative control. Verify trigger reasons twice offline. [Skill discovery](https://agentskills.io/home).

### rules/distrokid-release-automation.md

- Lines 1–15. Route upload, songwriter and submission requests to the release workflow. [Upload form](https://support.distrokid.com/hc/en-us/articles/4407879306643-Understanding-the-Upload-Form).
- Lines 16–22. Confirm rights and store requirements for AI content. [DistroKid guidance](https://support.distrokid.com/hc/en-us/articles/41182362733715-Can-I-Upload-Music-Made-With-AI-Tools-to-DistroKid).
- Lines 24–29. Use real songwriter names for each recording. [DistroKid guidance](https://support.distrokid.com/hc/en-us/articles/360013545554-Why-Does-DistroKid-Ask-For-Songwriters-Real-Names).
- Lines 26–27. Choose a supported audio format. [DistroKid guidance](https://support.distrokid.com/hc/en-us/articles/360013647753-What-Audio-File-Formats-Can-I-Upload).
- Lines 28–31. Verify credits and track-level disclosures on the current form. [DistroKid guidance](https://support.distrokid.com/hc/en-us/articles/4407879306643-Understanding-the-Upload-Form).
- Lines 32–33. Read back controlled fields after the form updates. [React inputs](https://react.dev/reference/react-dom/components/input).
- Lines 35–41. Reconcile uncertain submissions with the release dashboard. [DistroKid guidance](https://support.distrokid.com/hc/en-us/articles/52509477541779-Where-is-the-DistroKid-Dashboard).
- Lines 43–49. Treat the 14-track example as a historical account and recheck the current form. [DistroKid guidance](https://support.distrokid.com/hc/en-us/articles/4407879306643-Understanding-the-Upload-Form).

### rules/goal-hook-unsatisfiable-terminus.md

- Lines 1–9. Recognize repeated goal hook and credential blocker prompts without changing stop behavior. [Claude hooks](https://code.claude.com/docs/en/hooks).

### rules/portfolio-controller-default.md

- Lines 1–9. Route existing company lookup requests. Local assignments remain owner decisions. [Stripe Dashboard search](https://docs.stripe.com/dashboard/search).

### rules/theme-tools-consumer-shell-and-json-render.md

- Lines 1–9. Separate shell composition from package maintenance. [Catalog registry](https://json-render.dev/docs/registry).

### rules/theme-tools-first-storage.md

- Lines 1–9. Target dependency updates and shared ownership requests. [Distribution tags](https://docs.npmjs.com/cli/dist-tag/).
- Lines 28–31. Compare the installed version to the registry tag. Check the range, lockfile and affected consumers on upgrade. [npm tags](https://docs.npmjs.com/cli/dist-tag/).

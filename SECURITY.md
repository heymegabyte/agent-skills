# Security policy

## Report a vulnerability privately

Email **hey@megabyte.space** with the subject **claude-skills security**. Keep vulnerability details out of public issues, pull requests and discussions. We will respond within 48 hours and coordinate disclosure with you.

Include only what a maintainer needs to understand the report.

- Identify the affected package or file, release or commit, client version and operating system.
- Explain the expected behavior, what happened and who could be affected.
- If available, give minimal steps using synthetic data in an environment you control.

Remove credentials, private prompts, personal data and internal URLs. Omit raw logs, session transcripts and configuration dumps. If a credential was exposed, revoke or rotate it through its provider. Do not send the credential to us.

## Scope

Report concerns about the repository's instructions, executable code and distributed packages, including the following cases.

- A skill or agent instruction that discloses private information or bypasses an approval.
- A convention file, template or generated mirror that introduces unexpected instructions.
- Installation scripts, command-line tools or hooks that execute unintended commands or modify unrelated files.
- An MCP server or integration that exposes data or uses permissions outside the requested task.
- Unexpected files, dependencies or changes in an npm or JSR package.

## Supported versions

| Version | Supported |
|---------|-----------|
| 7.x     | Yes       |
| < 7.0   | No        |

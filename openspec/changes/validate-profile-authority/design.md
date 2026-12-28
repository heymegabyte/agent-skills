## Decisions

- Extend the existing safe YAML projection. Only pass typed values needed by validation. Keep rejected values out of diagnostics.
- Check both filename and declared role. Preserve required restrictions under sibling aliases and reject malformed or ambiguous lists.
- Preserve the existing repository policy against bypass mode. A clean report checks declarations only. [Claude subagent fields](https://code.claude.com/docs/en/sub-agents) vary by installation scope.
- Treat denials, missing client support and temporary failures separately. Verify consequential operations at the service boundary under [MCP security guidance](https://modelcontextprotocol.io/specification/latest/basic/security_best_practices).

## Verification

Run isolated negative controls, validate the checked-in catalog and exercise the packed validator. Recheck routing, profile mapping, manifest recovery and the complete catalog.

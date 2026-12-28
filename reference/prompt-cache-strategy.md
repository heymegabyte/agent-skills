# Prompt Cache Strategy — implementation reference

Use these offline examples alongside [the Claude API strategy](../rules/prompt-cache-strategy.md). They illustrate different questions about placement and cost.

## Worked request

This compact payload demonstrates two explicit boundaries. Its short sample text falls below the model minimum. It establishes no actual hit.

```json
{
  "model": "claude-sonnet-4-6",
  "max_tokens": 256,
  "system": [
    {
      "type": "text",
      "text": "Summarize release evidence. Distinguish observed checks from missing evidence.",
      "cache_control": { "type": "ephemeral", "ttl": "1h" }
    }
  ],
  "messages": [
    {
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": "Release report. The build passed. Browser checks are pending.",
          "cache_control": { "type": "ephemeral", "ttl": "5m" }
        },
        { "type": "text", "text": "Which checks remain open?" }
      ]
    }
  ]
}
```

- The system block is the first boundary. The report extends that prefix for a shorter duration. The final question can vary.
- A tool definition before these blocks contributes to the prefix. Its presence alone does not create another explicit breakpoint.
- In a real product, supply only necessary context. For short inputs, accept uncached execution. Never pad requests to force a write.

## Cost fixture

These independent scenarios compare the same 8,000-token prefix and 2,000 ordinary tokens per request. Each starts cold and has one write.
Rates are illustrative multiples of the ordinary input rate. The fixture excludes pre-warming, output, tool charges and pricing modifiers.

```json
{
  "prefix": 8000,
  "ordinary": 2000,
  "readRate": 0.1,
  "scenarios": [
    { "writeRate": 1.25, "reads": 1, "savedPercent": 26 },
    { "writeRate": 2, "reads": 2, "savedPercent": 21.33 }
  ]
}
```

- Five minutes, one read. The write costs 10,000 input units and the read costs 800. Add 4,000 ordinary units for 14,800 against 20,000.
- One hour, two reads. The write costs 16,000 input units and the reads cost 1,600. Add 6,000 ordinary units for 23,600 against 30,000.
- A read at 0.1 costs 90% less for those tokens alone. Include writes and uncached tokens before reporting workload savings.

## Placement by workload

- For a coordinator, retain stable tool definitions and selected instructions. Keep changing job identifiers and evidence later.
- For a short worker task, skip speculative warm-up. Check whether any later call will reuse that exact prefix.
- For a chat endpoint, keep each conversation isolated. Compare automatic placement against an explicit stable prefix using measured usage.

Run `node --test tests/context-guidance.test.mjs` in the source checkout to verify the examples without sending a request.

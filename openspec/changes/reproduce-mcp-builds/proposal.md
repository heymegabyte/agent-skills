# Reproduce builds from checked-in dependency trees

At `22b63504^`, 14 generated MCP packages had no lockfile. Their dependency declarations matched the two locked generated servers. Verify all 16 from the shared dependency set, compare both existing graphs and check each custom server against its own lock. Keep temporary build output outside the checkout. Preserve the independent package layouts.

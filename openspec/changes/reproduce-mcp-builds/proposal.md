# Reproduce builds from checked-in dependency trees

Fourteen generated MCP packages have no lockfile. Their dependency declarations match the two locked generated servers. Verify all 16 from the shared dependency set, compare both existing graphs and check each custom server against its own lock. Keep temporary build output outside the checkout. Preserve the independent package layouts.

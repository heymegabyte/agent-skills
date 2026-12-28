# Pin Node in the isolated lint hook fixture

An isolated home can change which runtime a version manager selects. A previous test launch recursed through a Node shim. The lint hook fixture passes the developer PATH into a different HOME, then asks Bash to run node. Prevent that lookup from reaching the developer's shims and preserve the operating procedure for future test authors.

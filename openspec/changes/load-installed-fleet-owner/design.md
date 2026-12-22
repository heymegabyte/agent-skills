# Scope the loader to two modules

Use the existing plugin loader for the policy helper and its entrypoint check only in installed paths. Deregister on success or failure. Keep checkout loading native and owner execution behind the existing CLI guard.

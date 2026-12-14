# Installed entry point

- [Node TypeScript handling](https://nodejs.org/api/typescript.html) excludes dependency paths. Use a JavaScript launcher with [synchronous module hooks](https://nodejs.org/api/module.html) limited to the packaged hydration modules. Strip erasable syntax in memory. Keep ordinary JavaScript and external paths with the default loader.
- Call the CLI explicitly from the launcher so the [npm executable link](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) cannot produce empty output. Preserve direct TypeScript invocation in checkouts.
- [Install the tarball](https://docs.npmjs.com/cli/v11/commands/npm-install/) offline in a temporary consumer with spaces in its path. Verify CLI help, stdin JSON, hook output and wrapper output, then remove the fixture. Use an explicit runtime path and bounded [subprocesses](https://nodejs.org/api/child_process.html).
- Run without lifecycle scripts, model credentials or provider writes. Exercise the installed application with a temporary home and retain Python user package discovery for PyYAML.

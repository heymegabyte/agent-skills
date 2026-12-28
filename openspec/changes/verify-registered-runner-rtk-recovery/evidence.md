The macOS fixture used the doctor-verified RTK OSS 1.2.1 executable and ran the qualified search once. RTK reduced 16,016 bytes to 692 bytes in 20 ms. The original Unicode diagnostic was absent from the preview, and recovery matched independent command stdout byte for byte. A degraded edition receipt stopped the fixture at `rtk-provenance` with exit 1. Actionlint and strict OpenSpec validation passed.

## Registered Ubuntu Proxmox runners

Three authenticated Actions jobs used published shared revision `b2bc64cd3aa9555cde9c18feeeff600ae2f65aca`. The fixture steps overlapped for 15 seconds. Each downloaded receipt verified Codebase Memory 0.12.1 `search_graph`, Context Mode 2.2.4 `ctx_stats`, and RTK OSS 1.2.1 with byte-identical recovery. The provider steps were skipped and no repository turn report was produced.

| Registered runner | Raw bytes | Presented bytes | Filter and recovery check | Evidence |
| --- | ---: | ---: | ---: | --- |
| Ubuntu Proxmox 01 | 16,016 | 692 | 6 ms | [Actions job](https://github.com/heymegabyte/projectsites.dev/actions/runs/46908880535/job/143558554867) |
| Ubuntu Proxmox 02 | 16,016 | 692 | 7 ms | [Actions job](https://github.com/heymegabyte/projectsites.dev/actions/runs/46908880355/job/143558553550) |
| Ubuntu Proxmox 03 | 16,016 | 692 | 7 ms | [Actions job](https://github.com/heymegabyte/projectsites.dev/actions/runs/46908880577/job/143558553309) |

A matrix attempt was cancelled before using its shared artifact name. Separate dispatches provided independent artifact names. An earlier round landed twice on runner 02 while runner 03 was executing an unrelated job. The recorded three jobs ran on distinct registered runners. The temporary caller branch and detached worktree were removed after downloading their receipts. Provider-backed execution of the combined workflow under each registered runner remains open.

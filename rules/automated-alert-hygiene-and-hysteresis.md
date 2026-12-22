---
last_reviewed: 2026-11-09
superseded_by: null
name: "automated-alert-hygiene-and-hysteresis"
priority: 2
pack: "core"
triggers:
  - "netdata"
  - "alarm"
  - "alert"
  - "pager"
  - "hysteresis"
  - "false positive"
  - "alert flood"
  - "monitoring threshold"
  - "promql"
  - "grafana alert"
  - "pulse"
  - "status page"
  - "smartd"
  - "smartctl"
  - "apfs"
  - "macos memory"
  - "unified memory"
  - "postfix"
  - "smbios"
  - "proxmox"
  - "qemu balloon"
paths:
  - "**/netdata/**"
  - "**/health.d/**"
  - "**/netdata.conf"
  - "**/smartd.conf"
  - "**/postfix/**"
  - "**/main.cf"
  - "**/alerts/**"
  - "**/*alert*.yml"
  - "**/*alert*.yaml"
  - "**/*.promql"
  - "**/*rules*.yml"
  - "scripts/**"
---

# Automated Alert Hygiene & Hysteresis

Page on actionable symptoms. Confirm which metric, host and mount actually support the workload before changing a threshold.

## 1. macOS memory

- Use Apple’s [Memory Pressure](https://support.apple.com/guide/activity-monitor/view-memory-usage-actmntr1004/mac), swap activity and sustained workload impact. Exclude reclaimable cache from naive utilization alarms.
- Track active + wired + compressor pages as a local trend proxy only. Convert pages using the reported page size. The ratio to physical memory cannot reproduce OS pressure.

## 2. macOS disk

- Monitor writable capacity on `/System/Volumes/Data` and any separate workload volume. Avoid double-counting shared APFS capacity or aggregating unrelated images.
- Track available bytes and time to exhaustion alongside percentages. Escalate actual write failures promptly.

- Verify the actual Netdata chart and Prometheus labels. Select the exact Data mount, check the matched series count and alert separately on absence. Avoid unsupported regex lookahead.

## 3. Virtualized QEMU and Proxmox guests

- Confirm virtualization and correlate SMBIOS changes with an approved resize or ballooning event. Check host hardware health separately.
- Suppress a confirmed false positive only for the specific guest and signal, with an owner and expiry. Keep host ECC, actual memory loss and guest pressure coverage intact.

## 4. Helium HDDs and historical temperature faults

- Compare current values, thresholds, trends, self-tests and device-specific documentation with the historical `In_the_past` marker. Investigate active failures immediately.
- In [smartd.conf](https://manpages.debian.org/bookworm/smartmontools/smartd.conf.5.en.html), `-I 190` excludes change tracking. Lowercase `-i 190` affects usage-attribute failure checks. Never suppress a current fault to silence history.
- Review `-W 4,55,60` only for devices where those temperature thresholds are appropriate. Keep self-tests, pending sectors, reallocation and error alerts active.

## 5. Postfix delivery

- Check queue age, DNS, relay reachability and supported address families. Use `inet_protocols = ipv4` only for confirmed IPv4-only operation. Follow Postfix restart requirements.

- Use the authorized authenticated SES relay. Match STARTTLS on port 587 or implicit TLS on 465 to the client configuration. Require certificate validation and protect credentials.
- Verify root and admin aliases reach a monitored mailbox with an authorized synthetic notification. Observe queue drain, delivery and recovery notifications.

## 6. Threshold hysteresis and hold windows

- Define separate fire and clear conditions, pending and recovery durations, deduplication key and missing-data behavior.
- Example CPU policy fires above 90% for five minutes and clears below 75% for five minutes. Test exact threshold equality and a sustained middle-band value.
- Prometheus `for` waits before firing. `keep_firing_for` delays resolution. A distinct recovery threshold requires explicit state or a supported recovery expression.
- Tune holds to the service objective. Test a 60-second utilization spike and a planned container restart. Do not mask sustained outages or imminent exhaustion.

## Definition of done

- Validate syntax and simulate healthy, transient, sustained, missing and recovered inputs in isolation. Check the expected page count and resolution.
- Confirm effective deployed scope and an end-to-end test destination before enabling live paging. Report gaps and preserve the previous configuration.

Cross-links: [[production-observability-default-on]] · [[observability-ops-supervisor]] · [[principle-stability-monitoring]] · [[machine-recovery-repo]] · [[verification-loop]].

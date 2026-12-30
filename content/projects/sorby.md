---
title: SORBY
summary: container runtime from scratch
order: 4
---
*Rust, Linux. 2026.*

SORBY Operates Rust Binary Yards. It talks to the Linux kernel directly instead of wrapping an existing daemon.

- **isolation:** PID, mount, UTS and IPC namespaces
- **limits:** cgroups v2 for memory, CPU and process count
- **filesystem:** `pivot_root` into a private rootfs
- **source:** [github.com/SunOrangeBurger/SORBY](https://github.com/SunOrangeBurger/SORBY)

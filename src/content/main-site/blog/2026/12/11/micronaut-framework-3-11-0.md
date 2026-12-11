---
slug: 2026/12/11/micronaut-framework-3-11-0
title: Micronaut Framework 3.11.0 Released!
description: Micronaut Framework 3.11.0 moves Micronaut Framework 3 from Netty 4.1 to Netty 4.2. It updates managed Netty to 4.2.22.Final, a Netty security release.
date: "2026-12-11T13:40:46"
modified: "2026-12-11T13:40:46"
category: release-announcements
categories:
  - release-announcements
  - security-announcements
tags:
  - release
  - security
href: /2026/12/11/micronaut-framework-3-11-0/
---

We have released [Micronaut Core 3.11.0](https://github.com/micronaut-projects/micronaut-core/releases/tag/v3.11.0).

**Micronaut Framework 3.11.0 moves Micronaut Framework 3 from Netty 4.1 to Netty 4.2.** It updates managed [Netty](https://netty.io/) from `4.1.140.Final` to [`4.2.22.Final`](https://netty.io/news/2026/12/07/4-2-22-Final.html). That Netty release addresses 20 GitHub Security Advisories. **We strongly recommend that all Micronaut Framework 3 users update to Micronaut Framework 3.11.0.**

If you are using Micronaut Framework 4, update to [Micronaut Framework 4.10.26](/2026/12/11/micronaut-framework-4-10-26/). If you are using Micronaut Framework 5, update to [Micronaut Framework 5.2.10](/2026/12/09/micronaut-framework-5-2-10/). Both include the same Netty update.

## Why Netty 4.2

[Netty 4.1](https://netty.io/news/2026/09/09/4-1-EOL-announcement.html) reaches end of life on July 1, 2027. Micronaut Framework 4 and Micronaut Framework 5 already use Netty 4.2. With this release, Micronaut Framework 3 uses it too, so the three lines receive the same Netty fixes.

Netty 4.2 keeps Java 8 bytecode compatibility, so the Java baseline of Micronaut Framework 3 does not change.

## What changed in Micronaut Core

- Request cancellation and WebSocket close handling are adapted to the reference counting of Netty 4.2.
- When a startup listener fails, the server waits for its parent event loop group to terminate. Netty 4.2 keeps a closed NIO server socket listening until its event loop selects again or terminates.
- A partly received form value is released once when a form request is cancelled. With `disk` or `mixed` storage it could be released twice, which caused `IllegalReferenceCountException` errors.
- GraalVM Native Image support for Netty uses pinned GraalVM reachability metadata and reflection metadata shipped with the artifacts. They replace the previous native image hooks.

## Before you update

This is a minor release because Netty 4.2 is a new minor version of Netty. Applications that only use Micronaut APIs should not need changes. If your application or one of its libraries uses Netty APIs directly, read the [Netty 4.2 migration guide](https://netty.io/wiki/netty-4.2-migration-guide.html) and test before you deploy.

## Micronaut Framework 5

If you haven't yet updated to [Micronaut Framework 5](/2026/05/20/micronaut-framework-5-0-0-released/), this is an excellent opportunity to do so!

Please feel free to [reach out to us](/support/) if you need any assistance.

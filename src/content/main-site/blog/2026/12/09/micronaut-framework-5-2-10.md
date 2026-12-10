---
slug: 2026/12/09/micronaut-framework-5-2-10
title: Micronaut Framework 5.2.10 Released!
description: Micronaut Framework 5.2.10 is a security release that updates to Micronaut Core 5.2.30, which updates Netty to 4.2.22.Final.
date: "2026-12-09T14:15:08"
modified: "2026-12-09T14:15:08"
category: release-announcements
categories:
  - release-announcements
  - security-announcements
tags:
  - release
  - security
href: /2026/12/09/micronaut-framework-5-2-10/
---

We have released [Micronaut Framework 5.2.10](https://github.com/micronaut-projects/micronaut-platform/releases/tag/v5.2.10), a security release. It updates to [Micronaut Core 5.2.30](https://github.com/micronaut-projects/micronaut-core/releases/tag/v5.2.30), which updates [Netty to 4.2.22.Final](https://netty.io/news/2026/12/07/4-2-22-Final.html). That Netty release addresses 20 GitHub Security Advisories. **We strongly recommend that all users update to Micronaut Framework 5.2.10.**

## Netty

Micronaut Core 5.2.30 updates the following managed dependencies:

- Netty `4.2.21.Final` → `4.2.22.Final`
- netty-tcnative `2.0.85.Final` → `2.0.87.Final`
- netty-contrib-multipart `1.0.0.Final` → `1.0.1.Final`

[Netty 4.2.22.Final](https://github.com/netty/netty/releases/tag/netty-4.2.22.Final) fixes advisories in the HTTP, HTTP/2, and HTTP/3 codecs, in TLS and certificate handling, in the buffer allocator, and in the kqueue transport.

## Micronaut Core

Micronaut Framework 5.2.10 also includes the changes of [Micronaut Core 5.2.28](https://github.com/micronaut-projects/micronaut-core/releases/tag/v5.2.28) and [Micronaut Core 5.2.29](https://github.com/micronaut-projects/micronaut-core/releases/tag/v5.2.29):

- Form input that arrives after the form has ended is released.
- The HTTP/2 request body fails when it cannot be decompressed.
- HTTP/1 connections are cleaned up when the event loop rejects a response write.
- Discovered property source loaders can be filtered.

## Micronaut Framework 4

If you haven't yet updated to [Micronaut Framework 5](/2026/05/20/micronaut-framework-5-0-0-released/), this is an excellent opportunity to do so!

Please feel free to [reach out to us](/support/) if you need any assistance.

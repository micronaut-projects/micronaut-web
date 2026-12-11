---
slug: 2026/12/11/micronaut-framework-4-10-26
title: Micronaut Framework 4.10.26 Released!
description: Micronaut Framework 4.10.26 is a security release that updates to Micronaut Core 4.10.38, which updates Netty to 4.2.22.Final.
date: "2026-12-11T10:13:43"
modified: "2026-12-11T10:13:43"
category: release-announcements
categories:
  - release-announcements
  - security-announcements
tags:
  - release
  - security
href: /2026/12/11/micronaut-framework-4-10-26/
---

We have released [Micronaut Framework 4.10.26](https://github.com/micronaut-projects/micronaut-platform/releases/tag/v4.10.26), a security release. It updates to [Micronaut Core 4.10.38](https://github.com/micronaut-projects/micronaut-core/releases/tag/v4.10.38), which updates [Netty to 4.2.22.Final](https://netty.io/news/2026/12/07/4-2-22-Final.html). That Netty release addresses 20 GitHub Security Advisories. **We strongly recommend that all Micronaut Framework 4 users update to Micronaut Framework 4.10.26.**

If you are using Micronaut Framework 5, update to [Micronaut Framework 5.2.10](/2026/12/09/micronaut-framework-5-2-10/), which includes the same Netty update.

## Netty

Micronaut Core 4.10.38 updates the following managed dependencies:

- Netty `4.2.20.Final` → `4.2.22.Final`
- netty-tcnative `2.0.85.Final` → `2.0.87.Final`
- netty-contrib-multipart `1.0.0.Final` → `1.0.1.Final`

[Netty 4.2.22.Final](https://github.com/netty/netty/releases/tag/netty-4.2.22.Final) fixes advisories in the HTTP, HTTP/2, and HTTP/3 codecs, in TLS and certificate handling, in the buffer allocator, and in the kqueue transport.

## Micronaut Core

[Micronaut Core 4.10.38](https://github.com/micronaut-projects/micronaut-core/releases/tag/v4.10.38) also includes the following changes:

- Form decoding works with the decoders of Netty 4.2.22 and netty-contrib-multipart 1.0.1. Unfinished form data is no longer released twice.
- The HTTP client sends `/` as the request path when the request URI has an empty path. A declarative client whose URL has no path previously wrote a request line such as `GET ?q=x HTTP/1.1`, which the server rejects as a malformed URI.

## Micronaut Framework 5

If you haven't yet updated to [Micronaut Framework 5](/2026/05/20/micronaut-framework-5-0-0-released/), this is an excellent opportunity to do so!

Please feel free to [reach out to us](/support/) if you need any assistance.

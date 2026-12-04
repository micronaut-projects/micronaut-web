---
slug: 2026/12/04/micronaut-framework-5-2-9
title: Micronaut Framework 5.2.9 Released!
description: Micronaut Framework 5.2.9 is a security release with two @RunAs fixes in Micronaut Security 5.4.4, and it updates to Micronaut Core 5.2.27.
date: "2026-12-04T16:45:48"
modified: "2026-12-04T16:45:48"
category: release-announcements
categories:
  - release-announcements
  - security-announcements
tags:
  - release
  - security
href: /2026/12/04/micronaut-framework-5-2-9/
---

We have released [Micronaut Framework 5.2.9](https://github.com/micronaut-projects/micronaut-platform/releases/tag/v5.2.9), a security release. It updates to [Micronaut Security 5.4.4](https://github.com/micronaut-projects/micronaut-security/releases/tag/v5.4.4), which addresses two GitHub Security Advisories about `@RunAs`, and to [Micronaut Core 5.2.27](https://github.com/micronaut-projects/micronaut-core/releases/tag/v5.2.27). **If your application uses `@RunAs`, we strongly recommend that you update to Micronaut Framework 5.2.9.**

## Micronaut Security

[Micronaut Security 5.4.4](https://github.com/micronaut-projects/micronaut-security/releases/tag/v5.4.4) fixes the following advisories:

- [GHSA-v76c-39fq-2w52](https://github.com/micronaut-projects/micronaut-security/security/advisories/GHSA-v76c-39fq-2w52)
- [GHSA-rr9h-cwqv-vqv6](https://github.com/micronaut-projects/micronaut-security/security/advisories/GHSA-rr9h-cwqv-vqv6)

## Micronaut Core

Micronaut Framework 5.2.9 updates to [Micronaut Core 5.2.27](https://github.com/micronaut-projects/micronaut-core/releases/tag/v5.2.27), which includes the changes of [Micronaut Core 5.2.26](https://github.com/micronaut-projects/micronaut-core/releases/tag/v5.2.26):

- Expressions in the annotation metadata of intercepted methods that also have placeholders are evaluated.
- The HTTP client sends `/` as the request path when a client request URI has an empty path.
- Several fixes and improvements for [Pyronaut](https://pyronaut.io/docs/), Micronaut's Python support, such as running a handwritten `__init__` when Java constructs an introspected Python class, and accepting empty and docstring-only package `__init__.py` files.

## Micronaut Framework 4

The `@RunAs` advisories affect Micronaut Security 5.1.0 and later, so Micronaut Framework 4 is not affected. If you haven't yet updated to [Micronaut Framework 5](/2026/05/20/micronaut-framework-5-0-0-released/), this is an excellent opportunity to do so!

Please feel free to [reach out to us](/support/) if you need any assistance.

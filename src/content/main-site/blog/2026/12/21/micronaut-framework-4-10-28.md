---
slug: 2026/12/21/micronaut-framework-4-10-28
title: Micronaut Framework 4.10.28 Released!
description: Micronaut Framework 4.10.28 is a security release that updates to Micronaut AWS 4.11.1, which fixes a critical authentication bypass in AWS Lambda functions that use Micronaut Security. It replaces 4.10.27, which should not be used.
date: "2026-12-21T18:21:39"
modified: "2026-12-21T18:21:39"
category: release-announcements
categories:
  - release-announcements
  - security-announcements
tags:
  - release
  - security
href: /2026/12/21/micronaut-framework-4-10-28/
---

We have released [Micronaut Framework 4.10.28](https://github.com/micronaut-projects/micronaut-platform/releases/tag/v4.10.28), a security release. It updates to [Micronaut AWS 4.11.1](https://github.com/micronaut-projects/micronaut-aws/releases/tag/v4.11.1), which addresses a critical GitHub Security Advisory. **If you use Micronaut Security in an AWS Lambda function behind API Gateway, a Lambda function URL, or an Application Load Balancer, update to Micronaut Framework 4.10.28 as soon as possible.**

If you are using Micronaut Framework 5, update to [Micronaut Framework 5.2.11](/2026/12/21/micronaut-framework-5-2-11/), which includes the same fix.

## Micronaut AWS

[Micronaut AWS 4.11.1](https://github.com/micronaut-projects/micronaut-aws/releases/tag/v4.11.1) fixes the following advisory:

- **Critical**, [GHSA-xhx9-jxgp-93w5](https://github.com/micronaut-projects/micronaut-aws/security/advisories/GHSA-xhx9-jxgp-93w5): `MicronautLambdaAuthenticationFetcher`, in `micronaut-function-aws-api-proxy`, trusted the `x-amzn-oidc-identity` request header when a request had no authorizer claims, so a client could authenticate as any user by sending the header.

### Behaviour change to check when you update

API Gateway requests are now authenticated only with the claims of their authorizer. By default, Application Load Balancer requests are no longer authenticated with the `x-amzn-oidc-identity` header either.

If you rely on the header behind an Application Load Balancer, set `aws.lambda.alb.trust-oidc-identity-header` to `true`. Do so only if every load balancer that invokes your function has an `authenticate-oidc` action.

## Micronaut Framework 5

If you haven't yet updated to [Micronaut Framework 5](/2026/05/20/micronaut-framework-5-0-0-released/), this is an excellent opportunity to do so!

Please feel free to [reach out to us](/support/) if you need any assistance.

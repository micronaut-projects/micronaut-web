---
slug: 2026/12/21/micronaut-framework-5-2-11
title: Micronaut Framework 5.2.11 Released!
description: Micronaut Framework 5.2.11 is a security release that updates to Micronaut AWS 5.1.2, which fixes a critical authentication bypass in AWS Lambda functions that use Micronaut Security.
date: "2026-12-21T13:00:13"
modified: "2026-12-21T13:00:13"
category: release-announcements
categories:
  - release-announcements
  - security-announcements
tags:
  - release
  - security
href: /2026/12/21/micronaut-framework-5-2-11/
---

We have released [Micronaut Framework 5.2.11](https://github.com/micronaut-projects/micronaut-platform/releases/tag/v5.2.11), a security release. It updates to [Micronaut AWS 5.1.2](https://github.com/micronaut-projects/micronaut-aws/releases/tag/v5.1.2), which addresses a critical GitHub Security Advisory. **If you use Micronaut Security in an AWS Lambda function behind API Gateway, a Lambda function URL, or an Application Load Balancer, update to Micronaut Framework 5.2.11 as soon as possible.**

The release also includes:

- [Micronaut OpenAPI 7.3.3](https://github.com/micronaut-projects/micronaut-openapi/releases/tag/v7.3.3)
- [Micronaut Servlet 6.2.4](https://github.com/micronaut-projects/micronaut-servlet/releases/tag/v6.2.4)

## Micronaut AWS

[Micronaut AWS 5.1.2](https://github.com/micronaut-projects/micronaut-aws/releases/tag/v5.1.2) fixes the following advisory:

- **Critical**, [GHSA-xhx9-jxgp-93w5](https://github.com/micronaut-projects/micronaut-aws/security/advisories/GHSA-xhx9-jxgp-93w5): `MicronautLambdaAuthenticationFetcher`, in `micronaut-function-aws-api-proxy`, trusted the `x-amzn-oidc-identity` request header when a request had no authorizer claims, so a client could authenticate as any user by sending the header.

### Behaviour change to check when you update

API Gateway requests are now authenticated only with the claims of their authorizer. By default, Application Load Balancer requests are no longer authenticated with the `x-amzn-oidc-identity` header either.

If you rely on the header behind an Application Load Balancer, set `aws.lambda.alb.trust-oidc-identity-header` to `true`. Do so only if every load balancer that invokes your function has an `authenticate-oidc` action.

### Other changes

- The default Apache HTTP client of the AWS SDK v2 is no longer created when you select an HTTP implementation with the AWS SDK system property.
- The AWS SDK for Java v2 is updated to 2.54.6.
- The `jackson-core` constraint of the Alexa and AWS SDK v1 modules is raised to 2.22.3.

## Micronaut Servlet

[Micronaut Servlet 6.2.4](https://github.com/micronaut-projects/micronaut-servlet/releases/tag/v6.2.4) fixes a regression in 6.2.3, which shipped with Micronaut Framework 5.2.8: POJA applications that inherit a Unix-domain socket exited at startup.

## Micronaut OpenAPI

[Micronaut OpenAPI 7.3.3](https://github.com/micronaut-projects/micronaut-openapi/releases/tag/v7.3.3) skips configuration loaders registered by dependencies during compilation. The Oracle Cloud configuration loader, for example, could fail with a `No http provider available` error. YAML and `.properties` files are still read.

## Micronaut Framework 4

The advisory also affects Micronaut AWS 4.11.0 and earlier. If you are using Micronaut Framework 4, update to [Micronaut Framework 4.10.28](/2026/12/21/micronaut-framework-4-10-28/), which includes the fix in [Micronaut AWS 4.11.1](https://github.com/micronaut-projects/micronaut-aws/releases/tag/v4.11.1).

If you haven't yet updated to [Micronaut Framework 5](/2026/05/20/micronaut-framework-5-0-0-released/), this is an excellent opportunity to do so!

Please feel free to [reach out to us](/support/) if you need any assistance.

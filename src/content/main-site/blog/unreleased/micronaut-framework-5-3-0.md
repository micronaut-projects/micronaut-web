---
slug: unreleased/micronaut-framework-5-3-0
title: Micronaut Framework 5.3.0 Released!
description: Micronaut Framework 5.3.0 adds a development mode with live reload and continuous testing, HTTP/3 on the HTTPS port, PROXY protocol support, and updates across the Micronaut ecosystem.
category: release-announcements
categories:
  - release-announcements
tags:
  - release
href: /unreleased/micronaut-framework-5-3-0/
---

We are excited to announce the release of Micronaut Framework 5.3.0!

It includes releases of [Micronaut Core 5.3.3](https://github.com/micronaut-projects/micronaut-core/releases/tag/v5.3.3), [Micronaut LangChain4j 2.4.0](https://github.com/micronaut-projects/micronaut-langchain4j/releases/tag/v2.4.0), [Micronaut MCP 2.2.0](https://github.com/micronaut-projects/micronaut-mcp/releases/tag/v2.2.0), [Micronaut JSON Schema 2.5.0](https://github.com/micronaut-projects/micronaut-json-schema/releases/tag/v2.5.0), [Micronaut Security 5.5.4](https://github.com/micronaut-projects/micronaut-security/releases/tag/v5.5.4), [Micronaut Discovery Client 5.3.0](https://github.com/micronaut-projects/micronaut-discovery-client/releases/tag/v5.3.0), [Micronaut Oracle Cloud 6.2.5](https://github.com/micronaut-projects/micronaut-oracle-cloud/releases/tag/v6.2.5), [Micronaut Micrometer 6.2.0](https://github.com/micronaut-projects/micronaut-micrometer/releases/tag/v6.2.0), [Micronaut Tracing 8.4.0](https://github.com/micronaut-projects/micronaut-tracing/releases/tag/v8.4.0), [Micronaut Kafka 6.3.2](https://github.com/micronaut-projects/micronaut-kafka/releases/tag/v6.3.2), [Micronaut JMS 5.2.0](https://github.com/micronaut-projects/micronaut-jms/releases/tag/v5.2.0), [Micronaut Cache 6.2.0](https://github.com/micronaut-projects/micronaut-cache/releases/tag/v6.2.0), [Micronaut Coherence 7.1.0](https://github.com/micronaut-projects/micronaut-coherence/releases/tag/v7.1.0), [Micronaut OpenSearch 2.2.3](https://github.com/micronaut-projects/micronaut-opensearch/releases/tag/v2.2.3), and [Micronaut Problem JSON 5.2.0](https://github.com/micronaut-projects/micronaut-problem-json/releases/tag/v5.2.0).

## What's new in Micronaut Framework 5.3.0

### Development mode

Micronaut Framework 5.3 adds [development mode](https://docs.micronaut.io/5.3.x/core/#core-devMode): your application keeps running while you edit it. Changes are compiled inside the running JVM. Edits to method bodies, configuration, templates, and static files can usually be applied in place. Other source changes restart the application context on a new class loader, while the JVM, the compilers, and retained resources such as connection pools stay up. Requests made during a reload wait for it instead of failing.

The same runtime can [run your tests continuously](https://docs.micronaut.io/5.3.x/core/#core-devModeTest). Each change runs the tests it can affect, and a live HTML report shows the results.

With Gradle:

```bash
./gradlew mnDev
./gradlew mnTest
```

With Maven:

```bash
mvn mn:dev
mvn mn:test
```

Python projects can use `pyronaut dev` and `pyronaut test -t`. Development mode needs the Micronaut Gradle and Maven plugin releases that accompany Micronaut Framework 5.3. It supports Java and Groovy with both build tools, and Kotlin with Gradle. See [Supported Builds and Limitations](https://docs.micronaut.io/5.3.x/core/#core-devModeLimits) for the details.

### HTTP server

The Netty HTTP server can now serve [HTTP/3 on the HTTPS port](https://docs.micronaut.io/5.3.x/http/#http-http3Server), next to HTTP/1.1 and HTTP/2, without configuring listeners. Add the `io.micronaut:micronaut-http-netty-http3` dependency and enable the setting below. Responses over HTTP/1.1 and HTTP/2 then carry an `Alt-Svc` header so that clients can discover HTTP/3.

```yaml
micronaut:
  server:
    ssl:
      enabled: true
    netty:
      http3:
        enabled: true
```

[PROXY protocol support](https://docs.micronaut.io/5.3.x/http/#http-proxyProtocol) lets a service behind a TCP load balancer, such as an AWS Network Load Balancer or HAProxy, see the real client address. Enable it with `micronaut.server.netty.proxy-protocol` or per listener, and only on listeners that nothing but the trusted load balancer can reach.

[Static resources](https://docs.micronaut.io/5.3.x/http/#http-staticResources) can be served from pre-compressed Brotli, Zstandard, and gzip files, such as `app.js.br`, negotiated with the `Accept-Encoding` header of the request. Small resources can also be cached in memory:

```yaml
micronaut:
  router:
    static-resources:
      default:
        paths: classpath:public
        mapping: /**
        pre-compressed: true
        cache-max-entries: 256
```

### HTTP client

HTTP clients can [limit the requests they have in flight](https://docs.micronaut.io/5.3.x/http/#http-clientConcurrencyLimit) across all their connections and HTTP/2 streams with `max-concurrent-requests`, for all clients or per service. A request over the limit fails at once, before it is sent. The limit is off by default and requires Micronaut Core 5.3.4 or later.

The Netty HTTP client can also [follow `Alt-Svc` to HTTP/3](https://docs.micronaut.io/5.3.x/http/#http-clientHttp3AltSvc), falling back to TCP if the QUIC connection fails, and [connect to a forward proxy over TLS](https://docs.micronaut.io/5.3.x/http/#http-clientForwardProxy). [Active health checks](https://docs.micronaut.io/5.3.x/core/#core-clientSideLoadBalancing) now also cover the instances found through service discovery.

### AI

[Micronaut LangChain4j 2.4.0](https://github.com/micronaut-projects/micronaut-langchain4j/releases/tag/v2.4.0) updates LangChain4j to `1.22.0`. It adds modules for Google Gen AI, Cohere, Jina, and Voyage AI, embedding stores for Milvus and Weaviate, JDBC and MongoDB chat memory stores, and a test module with a scripted chat model.

[Micronaut MCP 2.2.0](https://github.com/micronaut-projects/micronaut-mcp/releases/tag/v2.2.0) updates the MCP Java SDK to `2.2.0`. Servers can report progress and log messages while a request runs, and the HTTP endpoint validates the `Origin` and `MCP-Protocol-Version` headers. [Micronaut JSON Schema 2.5.0](https://github.com/micronaut-projects/micronaut-json-schema/releases/tag/v2.5.0) adds a built-in validator without third-party dependencies.

### Security, cloud, and discovery

[Micronaut Security 5.5.4](https://github.com/micronaut-projects/micronaut-security/releases/tag/v5.5.4) adds Argon2id password encoding and hardens the OAuth 2.0, OpenID Connect, LDAP, JWT, and CSRF support.

[Micronaut Discovery Client 5.3.0](https://github.com/micronaut-projects/micronaut-discovery-client/releases/tag/v5.3.0) adds AppRole and Kubernetes authentication and Enterprise namespaces for Vault, health indicators for Vault and Spring Cloud Config, and an opt-in watch and cache for Consul service instances. [Micronaut Oracle Cloud 6.2.5](https://github.com/micronaut-projects/micronaut-oracle-cloud/releases/tag/v6.2.5) updates the OCI SDK to `3.101.0` and can delegate OCI request signing to a forward proxy.

### Observability

[Micronaut Micrometer 6.2.0](https://github.com/micronaut-projects/micronaut-micrometer/releases/tag/v6.2.0) updates Micrometer to `1.18.0`. It adds observations for gRPC and Kafka listeners, HTTP client pool metrics, certificate expiry and startup time metrics, and a test module.

[Micronaut Tracing 8.4.0](https://github.com/micronaut-projects/micronaut-tracing/releases/tag/v8.4.0) updates OpenTelemetry to `1.68.0`. It adds OpenTelemetry tracing for RabbitMQ, JMS, Redis, MongoDB, `@Scheduled` jobs, and WebSocket handlers, along with Micrometer Tracing bridge modules. The OpenTracing and Jaeger modules are now deprecated.

### Messaging, caching, and data

[Micronaut Kafka 6.3.2](https://github.com/micronaut-projects/micronaut-kafka/releases/tag/v6.3.2) updates the Kafka clients to `4.4.0` and stops consumers before beans are destroyed on shutdown. [Micronaut JMS 5.2.0](https://github.com/micronaut-projects/micronaut-jms/releases/tag/v5.2.0) adds durable and shared topic subscriptions, a health indicator, and listener and producer metrics.

[Micronaut Cache 6.2.0](https://github.com/micronaut-projects/micronaut-cache/releases/tag/v6.2.0) adds a cache backed by Oracle Database. [Micronaut OpenSearch 2.2.3](https://github.com/micronaut-projects/micronaut-opensearch/releases/tag/v2.2.3) updates the OpenSearch Java client to `3.11.0`. [Micronaut Coherence 7.1.0](https://github.com/micronaut-projects/micronaut-coherence/releases/tag/v7.1.0) updates its Micronaut alignment, and [Micronaut Problem JSON 5.2.0](https://github.com/micronaut-projects/micronaut-problem-json/releases/tag/v5.2.0) adds settings for how constraint violations are reported.

### Dependency updates

Micronaut Core updates Jackson to `3.3.1`, Kotlin to `2.4.21`, Groovy to `5.1.4`, and GraalVM to `25.6.5.1`.

## Before you upgrade

Some defaults are stricter in Micronaut Framework 5.3. Review the [breaking changes](https://docs.micronaut.io/5.3.x/core/#core-breaks) before you upgrade, in particular these:

- **Forwarded headers are opt-in.** [Host resolution](https://docs.micronaut.io/5.3.x/http/#http-hostResolution) now ignores `Forwarded` and `X-Forwarded-*` headers by default, which can change the host in generated URLs and HTTP-to-HTTPS redirects behind a reverse proxy. If a trusted proxy overwrites or removes these headers on incoming requests, set `micronaut.server.host-resolution.allow-forwarded` or `micronaut.server.host-resolution.allow-xforwarded` to `true`, depending on which family it uses.
- **Requests from other origins are rejected on sensitive routes.** A request whose `Origin` is not allowed by name gets `403 Forbidden` on management endpoints and on servers bound to a loopback address. This includes a front-end development server on another local port. Loopback servers check every route. On other servers, a management endpoint is checked only if its module was compiled against Micronaut Framework 5.3. List the origin in a CORS configuration, or see [Requests from Other Origins](https://docs.micronaut.io/5.3.x/http/#http-corsOriginCheck) for the `micronaut.server.cors.origin-check` setting.
- **Loopback listeners check the `Host` header.** A server bound to `localhost` or `127.0.0.1` answers requests for other host names with `421 Misdirected Request`. List additional names in [`micronaut.server.allowed-hosts-on-loopback`](https://docs.micronaut.io/5.3.x/http/#http-loopbackHostCheck).
- **Upload limits apply to streamed uploads.** `micronaut.server.multipart.max-file-size`, 1MB by default, now also limits `StreamingFileUpload` and other streamed parts.
- **Path variables keep a plus sign.** `/items/a+b` now gives `a+b` instead of `a b`. Set `micronaut.router.path-variable-plus-as-space` to `true` to keep the previous decoding.
- **WebSockets follow the context path.** `@ServerWebSocket` URIs are now under `micronaut.server.context-path` when it is set.
- **LangChain4j default models changed.** Several providers default to newer models, including the OpenAI embedding model. Stored embeddings are not compatible between models, so set `model-name` explicitly or re-embed your content.

If you haven’t yet updated to [Micronaut Framework 5](/2026/05/20/micronaut-framework-5-0-0-released/), this is an excellent opportunity to do so!

Please feel free to [reach out to us](https://micronaut.io/support/) if you need any assistance.

---
slug: 2027/01/02/this-week-in-micronaut
title: "This Week in Micronaut: Parquet in Five Languages, Pkl 1.0, and a Big Week for Scala"
description: Micronaut Hardwood reads and writes Parquet from Java, Kotlin, Groovy, Python, and Scala, Micronaut Pkl reaches 1.0, Scala gets an sbt plugin, and TypeScript support takes shape.
date: "2027-01-02T09:00:00"
modified: "2027-01-02T09:00:00"
category: this-week-in-micronaut
categories:
  - this-week-in-micronaut
tags:
  - this-week-in-micronaut
  - java
  - kotlin
  - groovy
  - python
  - scala
href: /2027/01/02/this-week-in-micronaut/
---

![This Week in Micronaut, 26 December 2026 to 1 January 2027: Java, Kotlin, Groovy, Python, Scala, and experimental TypeScript](/micronaut-assets/main-site/this-week-in-micronaut/2027-01-02/header.webp)

Welcome to the first This Week in Micronaut, a weekly look at what shipped, what was merged, and what is worth trying, in every language you can write a Micronaut application in.

You might expect the last week of December to be quiet. Instead, 410 pull requests were merged across the project between 26 December and 1 January. Here are the ones to know about.

## One type, five languages, one Parquet file

[Micronaut Hardwood 1.0.0-M1](https://github.com/micronaut-projects/micronaut-hardwood/releases/tag/v1.0.0-M1) is the first milestone of a new module for [Apache Parquet](https://parquet.apache.org), built on the [Hardwood](https://hardwood.dev) library. Annotate a type and its Parquet schema is generated at compile time, so the schema can't drift from your code and nothing needs reflection at runtime.

It works the same way whichever language you prefer. Here is a type in Kotlin:

```kotlin
@Serdeable
@ParquetSchema("person")
data class Person(
    val id: Long,
    val name: String,
    val hired: LocalDate?,
    val phones: List<String>?
)
```

In Python:

```python
@Serdeable
@ParquetSchema("person")
@dataclass
class Person:
    id: Long
    name: str
    hired: date | None = None
    phones: list[str] | None = None
```

And in Scala:

```scala
@Serdeable
@ParquetSchema("person")
case class Person(
  id: Long,
  name: String,
  hired: Option[LocalDate],
  phones: Option[List[String]]
)
```

In Java and Groovy, it is a record. Inject a `ParquetMapper` and write a file, here in Java:

```java
try (ParquetRecordWriter<Person> people = parquet.writer(OutputFile.of(path), Person.class)) {
    people.write(new Person(1, "Ada", LocalDate.of(2026, 1, 5), List.of("555-0100", "555-0101")));
    people.write(new Person(2, "Grace", null, null));
}
```

Python and Groovy need Micronaut 5.3 or later. This is a milestone, so now is a good time to try it and [tell us what is missing](https://github.com/micronaut-projects/micronaut-hardwood/issues).

## Micronaut Pkl 1.0: configuration that checks itself

[Micronaut Pkl 1.0.0](https://github.com/micronaut-projects/micronaut-pkl/releases/tag/v1.0.0) lets you write `application.pkl` instead of `application.yml`. [Pkl](https://pkl-lang.org) is Apple's open source configuration language, with real durations, data sizes, and expressions:

```pkl
micronaut {
  application {
    name = "example"
  }
  server {
    port = 8080
    readTimeout = 30.s
    maxRequestSize = 10.mib
  }
}
```

The module can also generate a typed Pkl schema from the configuration metadata of the libraries on your classpath. Derive your configuration from it, and a misspelled property or a value of the wrong type fails with the file, line, and column.

## Scala moves in

![25 Micronaut modules whose guides gained Scala examples this week, from ACME, AOT, and Azure to Test Resources, TOML, and Validation](/micronaut-assets/main-site/this-week-in-micronaut/2027-01-02/scala-guides.webp)

Scala had the biggest week of any language. Scala examples were merged into the guides of 25 modules, including [309 snippets for Micronaut Data](https://github.com/micronaut-projects/micronaut-data/pull/4361) alone, each compiled and tested. Readers will see them as each module publishes its next guide.

[Micronaut Scala 1.0.0-M7](https://github.com/micronaut-projects/micronaut-scala/releases/tag/v1.0.0-M7) adds [an sbt plugin](https://github.com/micronaut-projects/micronaut-scala/pull/105), which brings configuration validation, development mode, native executables, container images, and Test Resources to sbt builds. It needs sbt 2.1 and Micronaut Framework 5.3.0, which is not released yet, so treat it as a preview.

Already merged for the next version: [controllers, filters, and declarative clients can return a `scala.concurrent.Future`](https://github.com/micronaut-projects/micronaut-scala/pull/109).

```scala
@Controller("/forecasts")
class ForecastController(station: WeatherStation)(using ExecutionContext):

  @Get("/{city}")
  def forecast(@PathVariable city: String): Future[Forecast] =
    station.measure(city).map(degrees => Forecast(city, degrees))
```

The provided `ExecutionContext` runs on virtual threads and carries the current request and tracing span along with it.

## Micronaut Core 5.3.4

[Micronaut Core 5.3.4](https://github.com/micronaut-projects/micronaut-core/releases/tag/v5.3.4) was released on New Year's Day. It belongs to the 5.3 line; the current Micronaut Framework release is still [5.2.11](/2026/12/21/micronaut-framework-5-2-11/).

### Java

HTTP clients can now [fail fast](https://github.com/micronaut-projects/micronaut-core/pull/14547) instead of piling requests onto a slow service. A request over the limit is rejected before it is sent:

```yaml
micronaut:
  http:
    services:
      inventory:
        url: https://inventory.example.com
        max-concurrent-requests: 50
```

If you fetch URLs that your users supply, the experimental [`HttpClientAddressPolicy.publicAddresses()`](https://github.com/micronaut-projects/micronaut-core/pull/14777) refuses connections to private, loopback, and link-local addresses, and checks the address that is actually dialed.

One default changed: the Netty client now [closes pooled connections after 60 idle seconds](https://github.com/micronaut-projects/micronaut-core/pull/14807). Set `micronaut.http.client.connection-pool-idle-timeout` to `0s` to restore the old behavior.

### Kotlin

With KSP, a Kotlin `object` can now [be a bean](https://github.com/micronaut-projects/micronaut-core/pull/14946). Micronaut uses the instance that Kotlin creates:

```kotlin
@Singleton
object Greeter {
    @Inject
    lateinit var messages: MessageSource
}
```

Annotations on property accessors, such as `@get:Executable` and `@get:Scheduled`, [now take effect](https://github.com/micronaut-projects/micronaut-core/pull/12502) too.

### Groovy

Misspell an annotation member in Groovy and the compiler used to stop with an internal `BUG!` message. Now [it tells you what is wrong, and where](https://github.com/micronaut-projects/micronaut-core/pull/14923):

```text
'nme' is not part of the annotation Named in @jakarta.inject.Named @ line 19, column 12
```

### Python

Incremental builds that mix Python and Java [no longer hang](https://github.com/micronaut-projects/micronaut-core/pull/14863) when a Java source declares an anonymous class. In Pyronaut, [changes to nested requirements and constraints files are now detected](https://github.com/micronaut-projects/pyronaut/pull/578) on install and on development reloads, thanks to [@vinit-s-shinde](https://github.com/vinit-s-shinde). That fix is merged and not yet released. New to Micronaut in Python? Start at [pyronaut.io](https://pyronaut.io).

## Coming next: TypeScript

A sixth language is on the way. [TypeScript support](https://github.com/micronaut-projects/micronaut-core/pull/14637) is an open draft pull request, aimed at Micronaut Core 5.4 as an experimental feature. TypeScript is compiled ahead of time and runs on GraalJS inside the JVM, without a Node.js process:

```typescript
import { Controller, Get } from "java:io.micronaut.http.annotation";

@Controller("/example/hello")
export class HelloController {
    @Get("/{name}")
    hello(name: string): string {
        return `Hello ${name} from TypeScript`;
    }
}
```

This week the draft gained [a guide page on npm libraries](https://github.com/micronaut-projects/micronaut-core/pull/14932), with tested examples for Effect and Zod. The details can still change before release.

## Also in the works

- **CSV:** Micronaut Serialization is [gaining CSV support](https://github.com/micronaut-projects/micronaut-serialization/pull/1488), with a choice of Apache Commons CSV or Jackson underneath, contributed by [@myshkouski](https://github.com/myshkouski).
- **Camel:** every sample in the guide of the upcoming Micronaut Camel module now exists in [Java, Kotlin, Groovy, and Python](https://github.com/micronaut-projects/micronaut-camel/pull/99).
- **GraphQL:** [@donbeave](https://github.com/donbeave) had more than 20 pull requests merged, among them [extended scalars](https://github.com/micronaut-projects/micronaut-graphql/pull/906) and [clients that return a Kotlin `Flow`](https://github.com/micronaut-projects/micronaut-graphql/pull/905).

## Security: have you updated?

If you use Micronaut Security in an AWS Lambda function behind API Gateway, a Lambda function URL, or an Application Load Balancer, check your version today. The critical advisory [GHSA-xhx9-jxgp-93w5](https://github.com/micronaut-projects/micronaut-aws/security/advisories/GHSA-xhx9-jxgp-93w5), published just before the holidays, is fixed in [Micronaut Framework 5.2.11](/2026/12/21/micronaut-framework-5-2-11/) and [4.10.28](/2026/12/21/micronaut-framework-4-10-28/).

## Guides to try

No new guides were published this week, so here are some December arrivals you may have missed:

- [Build a business UI with Mateu and Oracle Redwood](https://guides.micronaut.io/latest/micronaut-mateu.html): a complete CRUD screen in plain Java, with no frontend code.
- [Store files in Azure Blob Storage](https://guides.micronaut.io/latest/micronaut-object-storage-azure.html) with the Micronaut Object Storage API.
- 18 short testing recipes, each in Java, Groovy, Kotlin, and Python. Start with [testing that a controller returns HTML](https://guides.micronaut.io/latest/micronaut-testing-controller-html.html).

## Thank you

Welcome to [@AleksaMCode](https://github.com/AleksaMCode), [@MohanedElDeebGitHub](https://github.com/MohanedElDeebGitHub), and [@mohit32886](https://github.com/mohit32886), whose first contributions to Micronaut Core shipped in 5.3.4, and thank you to everyone who opened an issue, reviewed a change, or sent a fix.

See you next week!

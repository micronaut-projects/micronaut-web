---
id: data
order: 30
label: Micronaut Data
title: A repository with queries computed at build time
description: Declare an interface and Micronaut Data generates the SQL during compilation.
---

```java
import io.micronaut.data.annotation.*;
import io.micronaut.data.jdbc.annotation.JdbcRepository;
import io.micronaut.data.model.query.builder.sql.Dialect;
import io.micronaut.data.repository.CrudRepository;

import java.util.List;

@MappedEntity
record Book(@Id @GeneratedValue Long id, String title, int pages) {
}

@JdbcRepository(dialect = Dialect.MYSQL)
interface BookRepository extends CrudRepository<Book, Long> {

    List<Book> findByPagesGreaterThan(int pages);
}
```

```kotlin
import io.micronaut.data.annotation.*
import io.micronaut.data.jdbc.annotation.JdbcRepository
import io.micronaut.data.model.query.builder.sql.Dialect
import io.micronaut.data.repository.CrudRepository

@MappedEntity
data class Book(
    @field:Id @field:GeneratedValue val id: Long?,
    val title: String,
    val pages: Int,
)

@JdbcRepository(dialect = Dialect.MYSQL)
interface BookRepository : CrudRepository<Book, Long> {

    fun findByPagesGreaterThan(pages: Int): List<Book>
}
```

```groovy
import io.micronaut.data.annotation.*
import io.micronaut.data.jdbc.annotation.JdbcRepository
import io.micronaut.data.model.query.builder.sql.Dialect
import io.micronaut.data.repository.CrudRepository

@MappedEntity
class Book {
    @Id
    @GeneratedValue
    Long id
    String title
    int pages
}

@JdbcRepository(dialect = Dialect.MYSQL)
interface BookRepository extends CrudRepository<Book, Long> {

    List<Book> findByPagesGreaterThan(int pages)
}
```

```scala
import io.micronaut.data.annotation.*
import io.micronaut.data.jdbc.annotation.JdbcRepository
import io.micronaut.data.model.query.builder.sql.Dialect
import io.micronaut.data.repository.CrudRepository

@MappedEntity
case class Book(@Id @GeneratedValue id: Long, title: String, pages: Int)

@JdbcRepository(dialect = Dialect.MYSQL)
trait BookRepository extends CrudRepository[Book, Long]:

  def findByPagesGreaterThan(pages: Int): List[Book]
```

```python
from dataclasses import dataclass
from typing import Annotated, Protocol

from micronaut.data.annotation import GeneratedValue, Id, MappedEntity
from micronaut.data.jdbc.annotation import JdbcRepository
from micronaut.data.model.query.builder.sql import Dialect
from micronaut.data.repository import CrudRepository


@MappedEntity
@dataclass
class Book:
    id: Annotated[int | None, Id, GeneratedValue] = None
    title: str = ""
    pages: int = 0


@JdbcRepository(dialect=Dialect.MYSQL)
class BookRepository(CrudRepository[Book, int], Protocol):

    def findByPagesGreaterThan(self, pages: int) -> list[Book]: ...
```

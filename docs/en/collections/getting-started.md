# Getting started

This page adds Diwan Collections to your project.

## Install

=== "Gradle (Kotlin)"

    ```kotlin
    dependencies {
        implementation("org.aristonis:diwan-collections:0.1.0")
    }
    ```

=== "Gradle (Groovy)"

    ```groovy
    dependencies {
        implementation 'org.aristonis:diwan-collections:0.1.0'
    }
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-collections</artifactId>
      <version>0.1.0</version>
    </dependency>
    ```

**Not published yet:** until 0.1.0 is on Maven Central, run `./gradlew publishToMavenLocal` in the
[diwan-collections](https://github.com/diwan-dev/diwan-collections) repository, add `mavenLocal()`
to your repositories and depend on `0.1.0-SNAPSHOT`.

The package has no runtime dependency. Diwan Database brings it along, so you add it yourself only
when your own code uses it without Diwan Database.

## Modules

On the module path, the module is `org.aristonis.diwan.collection`. Require it in your
`module-info.java`:

```java
module com.example.app {
    requires org.aristonis.diwan.collection;
}
```

The module exports one package, `org.aristonis.diwan.collection`. On the class path nothing else is
needed.

## Requirements

- Java 17 or later at run time. The JAR is plain Java 17 bytecode.
- Desktop and server applications on Java 17 or later, including Spring applications.
- Android 9 (API 28) or later.
- Kotlin code can call every type and method.

## Next steps

- [Lists](lists.md): create a read-only list, convert it and find items in it.

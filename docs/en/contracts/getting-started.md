# Getting started

This page adds Diwan Contracts to your project.

## Install

=== "Gradle (Kotlin)"

    ```kotlin
    dependencies {
        implementation("org.aristonis:diwan-contracts:0.2.0")
    }
    ```

=== "Gradle (Groovy)"

    ```groovy
    dependencies {
        implementation 'org.aristonis:diwan-contracts:0.2.0'
    }
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-contracts</artifactId>
      <version>0.2.0</version>
    </dependency>
    ```

The package has no runtime dependency. You add it yourself only when your own code implements or
reads a contract; a Diwan library that uses it brings it along.

## Modules

On the module path, the module is `org.aristonis.diwan.contracts`. Require it in your
`module-info.java`:

```java
module com.example.app {
    requires org.aristonis.diwan.contracts;
}
```

On the class path nothing else is needed.

## Requirements

- Java 17 or later at run time. The JAR is plain Java 17 bytecode.
- Desktop and server applications on Java 17 or later, including Spring applications.
- Android 9 (API 28) or later.
- Kotlin code can implement and call every contract.

## Config

The `org.aristonis.diwan.contracts.config` package holds `ConfigSource`, `ConfigRepository` and
`ConfigValues`. Your code uses the first two when it reads configuration or implements a source;
`ConfigValues` serves the author of a repository. See [Config](config.md).

The test kit is a separate artifact, `org.aristonis:diwan-contracts-testing`, with the package
`org.aristonis.diwan.contracts.testing`. Add it to the test classpath of your project:

```kotlin
testImplementation("org.aristonis:diwan-contracts-testing:<version>")
```

## Next steps

- [Arrayable](arrayable.md): turn your own objects into plain key and value data.
- [Config](config.md): read configuration values and implement a source.

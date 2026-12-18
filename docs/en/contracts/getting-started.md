# Getting started

This page adds Diwan Contracts to your project.

## Install

=== "Gradle (Kotlin)"

    ```kotlin
    dependencies {
        implementation("org.aristonis:diwan-contracts:0.4.0")
    }
    ```

=== "Gradle (Groovy)"

    ```groovy
    dependencies {
        implementation 'org.aristonis:diwan-contracts:0.4.0'
    }
    ```

=== "Maven"

    ```xml
    <dependency>
      <groupId>org.aristonis</groupId>
      <artifactId>diwan-contracts</artifactId>
      <version>0.4.0</version>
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

The test kit is a separate artifact, `org.aristonis:diwan-contracts-testing`, with the root package
`org.aristonis.diwan.contracts.testing` (`ContractCheck`) and one package per group (`config`,
`console`, `error`, `support`, `validation`). Add it to the test classpath of your project:

```kotlin
testImplementation("org.aristonis:diwan-contracts-testing:0.4.0")
```

## Validation

The `org.aristonis.diwan.contracts.validation` package holds `ValidationRule`, `Failures`,
`Validator`, `Factory`, `ValidationErrors` and `DiwanContractsValidationException`. Your code uses them when it
writes a rule or runs a validator over input data. The `org.aristonis.diwan.contracts.support`
package holds `MessageBag`, which collects messages under keys. See [Validation](validation.md)
and [Message bag](message-bag.md).

The same test artifact has a kit for your own bag, `new MessageBagContract(MyBag::new).verifyAll()`,
and a kit for your own leaked-password verifier,
`new UncompromisedVerifierContract(source -> new MyVerifier(source)).verifyAll()`. A kit for your own validator is `new ValidatorContract(MyFactory::new).verifyAll()`, and a kit for your own kernel is `new KernelContract(factory).verifyAll()`, see [Console](console.md#test-your-own-kernel).

## Next steps

- [Arrayable](arrayable.md): turn your own objects into plain key and value data.
- [Config](config.md): read configuration values and implement a source.
- [Validation](validation.md): write a rule and read the errors of a validator.
- [Message bag](message-bag.md): collect messages under keys.

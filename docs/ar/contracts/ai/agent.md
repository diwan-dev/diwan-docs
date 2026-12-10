# ملف قواعد الـ agent

يقرأ الـ agent (الوكيل البرمجي) في مشروعك ملف قواعد واحدًا عند بدء الجلسة: `AGENTS.md` لمعظم الوكلاء، و`CLAUDE.md` لـ Claude Code. أضف الكتلة التالية إليه. هي نسخة من `ai/AGENTS.md` في مستودع الكود، فخذ أحدث نسخة منه عند ترقية Diwan Contracts.

## كيف تضمّنها { #include-it }

الصق الكتلة في الملف تحت عنوان خاص بها. أو احتفظ بنسخة من `ai/AGENTS.md` في مستودعك وأشر إليها من ملفك. يقرأ Claude Code ملفًا آخر إذا احتوى `CLAUDE.md` على السطر `@ai/AGENTS.md`.

## الكتلة { #the-block }

````markdown
# Diwan Contracts rules

Diwan Contracts (`org.aristonis:diwan-contracts`) is a set of shared Java interfaces that the Diwan
libraries implement and accept. It has no runtime dependency. It runs on Java 17 or later and on
Android 9 (API 28) or later. Version 0.1.0 has one contract, `Arrayable<K, V>`. Version 0.2.0 adds
the error package.

## Entry point

`org.aristonis.diwan.contracts.support.Arrayable<K, V>` has one method, `Map<K, V> toMap()`. A
class implements it to give its data as keys and values. Code that accepts an `Arrayable` calls
`toMap()` and converts nested values itself. On the module path, add
`requires org.aristonis.diwan.contracts;` to `module-info.java`.

## Rules

Always:

- Return a non-null map from `toMap()`. An object with no data returns an empty map.
- Keep every key non-null. Values may be `null`.
- Document whether the returned map is a fresh copy or a read-only view of the object's state.
- Return a nested `Arrayable` value as it is. The caller converts it.
- Build the map with a `LinkedHashMap` (wrapped read-only if needed) when a value can be `null`.
  `Map.of` and `Map.copyOf` reject `null` values.

Never:

- Modify a map you got from `toMap()`.
- Return `null` from `toMap()`.
- Implement `Arrayable` on a list-shaped type. A `java.util.List` is already plain list data.
- Call or expect `toArray()` or `toList()` on an `Arrayable`. The contract has only `toMap()`;
  "Array" in the name means plain data, not a Java array.

## Docs

- Guides: `docs/en/contracts/` in https://github.com/diwan-dev/diwan-docs (getting started and
  `arrayable.md`).
- Source and issues: https://github.com/diwan-dev/diwan-contracts (public).
- Skills: the `skills/` folder next to this file.
````

## أبقِها قصيرة { #keep-it-short }

الكتلة قواعد فقط. خطوات المهام في [المهارات](skills.md) وتُحمَّل عند الحاجة. لا تلصق الأدلة في ملف القواعد.

لكل قاعدة سبب وصفحة دليل في [القواعد](rules.md).

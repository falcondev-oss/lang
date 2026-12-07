---
title: Errors
description: 'Every runtime error lang throws, what causes it and how to fix it.'
---

Most mistakes are type errors first. These are the messages you see at runtime when types were bypassed or a value comes from outside.

| Message                                              | Cause                                                        |
| ---------------------------------------------------- | ------------------------------------------------------------ |
| `Unsupported language: 'fr'`                         | `pickLang` got a language not in `languages`.                |
| `Nested object in group() must have exactly one key` | An object passed to `group()` has zero or several keys.      |
| `Duplicate key in group(): Save`                     | Two items in one `group()` have the same key.                |
| `The key object of t() must have exactly one key`    | `t({ a: '…', b: '…' }, …)`: the key object has several keys. |
| `Parameter names must not contain : { }`             | `p('a:b')`: the name would break the placeholder.            |
| `Missing translation for lang 'de' at 'key'`         | A text lacks a language (only possible by bypassing types).  |
| `Invalid translation object at key 'x'`              | A leaf in the tree is not a `t()` result.                    |
| `Unknown parameter type 'time' in '{{d:time}}'`      | A placeholder uses a type that `parameter` does not define.  |
| `Missing parameter 'amount' for '...'`               | A text function was called without one of its parameters.    |
| `useLang() must be used inside <LangProvider>`       | React: `useLang()` was called outside of a provider.         |

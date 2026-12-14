---
'@layered-loader/sqs': minor
---

`@lokalise/node-core` is no longer a peer dependency, so installing `@layered-loader/sqs` no longer pulls it in. Pass any logger that matches the `@message-queue-toolkit` logger type, such as `globalLogger` from `@lokalise/observability` on `@message-queue-toolkit` 28 or later.

`SnsTopicInvalidationTrigger` supports the `locateOnly` subscription config of `@message-queue-toolkit/sns` 29. The trigger drops the handler-derived filter policy from it, as it does for subscriptions it creates, and doesn't add `updateAttributesIfExists`.

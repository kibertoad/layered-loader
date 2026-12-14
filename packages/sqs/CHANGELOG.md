# @layered-loader/sqs

## 3.0.0

### Major Changes

- [#437](https://github.com/kibertoad/layered-loader/pull/437) [`d9e371b`](https://github.com/kibertoad/layered-loader/commit/d9e371b0ea2fa7ce9c7f8f10cf43acf2fb37a972) Thanks [@kibertoad](https://github.com/kibertoad)! - Require Node.js 24 or later. Node.js 22 is no longer supported.

### Minor Changes

- [#437](https://github.com/kibertoad/layered-loader/pull/437) [`d9e371b`](https://github.com/kibertoad/layered-loader/commit/d9e371b0ea2fa7ce9c7f8f10cf43acf2fb37a972) Thanks [@kibertoad](https://github.com/kibertoad)! - `@lokalise/node-core` is no longer a peer dependency, so installing `@layered-loader/sqs` no longer pulls it in. Pass any logger that matches the `@message-queue-toolkit` logger type, such as `globalLogger` from `@lokalise/observability` on `@message-queue-toolkit` 28 or later.
  
  `SnsTopicInvalidationTrigger` supports the `locateOnly` subscription config of `@message-queue-toolkit/sns` 29. The trigger drops the handler-derived filter policy from it, as it does for subscriptions it creates, and doesn't add `updateAttributesIfExists`.

### Patch Changes

- Updated dependencies [[`d9e371b`](https://github.com/kibertoad/layered-loader/commit/d9e371b0ea2fa7ce9c7f8f10cf43acf2fb37a972)]:
  - layered-loader@18.0.0

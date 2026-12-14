# Changelog

## 18.0.0

### Major Changes

- [#437](https://github.com/kibertoad/layered-loader/pull/437) [`d9e371b`](https://github.com/kibertoad/layered-loader/commit/d9e371b0ea2fa7ce9c7f8f10cf43acf2fb37a972) Thanks [@kibertoad](https://github.com/kibertoad)! - Require Node.js 24 or later. Node.js 22 is no longer supported.

## 17.0.0

### Breaking

- **Batch reads are now typed as nullable.** `GetManyResult<T>.resolvedValues` is `(T | null)[]`
  instead of `T[]`, and `Loader.getMany` / `GroupLoader.getMany` return `Promise<(T | null)[]>`.

  This is a type fix, not a behaviour change: `null` has always meant "resolved to an empty value,
  cache it", and the in-memory tier has always returned cached nulls from batch reads — the
  nullability was only missing from the return type declarations.

  **If you call `getMany`**, narrow before using the values:

  ```ts
  const values = await loader.getMany(keys)
  const present = values.filter((value) => value !== null)
  ```

  Nothing else needs changing:

  - **Custom caches** (`Cache`, `SynchronousCache`, `GroupCache`, `SynchronousGroupCache`) keep
    compiling as they are: a `resolvedValues` you build as `T[]` still satisfies `(T | null)[]`.
  - **Custom data sources** keep their current signatures. `DataSource.getMany` and
    `GroupDataSource.getManyFromGroup` still return `T[]`, and must go on leaving nulls out: the
    loader keys each loaded value with `cacheKeyFromValueResolver`, which cannot key a `null`.

- **`RedisCache.get` is now typed `Promise<T | null | undefined>`** (was `Promise<T | undefined>`),
  matching the `Cache` interface it implements and the fact that a cached `null` now round-trips.
  Source-breaking if you use `RedisCache` directly rather than through a `Loader`:
  `const value: T | undefined = await redisCache.get(key)` no longer compiles.
  `RedisGroupCache.getFromGroup` was already nullable and is unchanged.

- **`CacheEntry.value` is now `LoadedValue | null`**, mirroring `set`, so `setMany` /
  `setManyForGroup` can carry an explicitly cached `null`. A custom cache keeps compiling, but
  typed caller code can now hand it a `null` `value` — handle that at runtime if you implement
  either method. The loaders themselves only ever pass values loaded from a data source, which are
  never null.

- **`RedisCache` / `RedisGroupCache` no longer mangle an explicitly cached `null`.** `internalSet`
  guarded serialisation on truthiness, so a `null` skipped `JSON.stringify`, reached `redis.set`
  as a non-string, and was coerced to an empty string — it then read back as `''`, never as
  `null`. With `json: true` a `null` is now stored as the JSON document `null` and round-trips
  correctly; a missing key is still a miss (`undefined`), so the two remain distinguishable.

  Values written by earlier versions are unaffected in place: an entry stored as `''` still reads
  back as `''` until its TTL expires. If you rely on the old representation — for instance in an
  `isEntryStillCurrentFn` that compares against `''` — update it to compare against `null`.

  Without `json`, values are raw strings and an explicit `null` still cannot be represented; it is
  written as an empty string, as before.

### Fixed

- A `null` resolved from the async cache during a batch read is no longer handed to
  `cacheKeyFromValueResolver`. Previously this threw for an `id`-style resolver. Such a value is
  now returned to the caller without being promoted into the in-memory tier, since there is no key
  to store it under.

  This covers a `null`, which is what `RedisCache` with `json: true` and any correctly implemented
  custom cache now return. It does **not** cover a cache that hands back `''` for a null, which is
  still what `RedisCache` without `json` does: that value is not a `null`, so it is passed to the
  resolver as before, and an `id`-style resolver still computes an `undefined` cache key and writes
  an in-memory entry that cannot be read back. Use `json: true` if you cache null values.

## 16.0.0

### Breaking

- **`ioredis` moved from `dependencies` to an optional `peerDependency`.** It is no longer installed
  for you. Anyone using Redis must declare `ioredis` in their own `package.json`:

  ```jsonc
  "dependencies": {
    "ioredis": "^6.0.0"
  }
  ```

  Most consumers already do — `RedisCache` and `RedisGroupCache` take a client you construct
  yourself, so you have to import `ioredis` to use them at all. The case that changes behaviour is
  calling `createNotificationPair` / `createGroupNotificationPair` with plain connection options
  while never importing `ioredis` yourself: that now throws where the client is constructed, with a
  message telling you to install it.

  See [How optional `ioredis` really is](./README.md#how-optional-ioredis-really-is) for what is
  installed vs. loaded vs. compiled against, when you still need it, and what it means for bundling.

### Added

- Two new subpath entrypoints, so Redis is genuinely optional — not installed, not loaded, and not
  referenced by the types a consumer compiles against:
  - `layered-loader/core` — loaders, manual caches, in-memory caches,
    `AbstractNotificationConsumer`, the publisher interfaces, key resolvers and every type. Nothing
    reachable from it imports `ioredis`, or even a `node:` builtin; its only runtime dependency is
    `toad-cache`. This is the entrypoint for consumers without Redis in their infrastructure, and
    for runtimes that cannot load a Node-only client at all (Cloudflare Workers and friends).
  - `layered-loader/redis` — the Redis caches, notification factories, publishers and consumers.

  The package root remains an `export *` of both, so its surface is unchanged and existing imports
  keep working.
- `InMemoryCache`, `InMemoryGroupCache` and `InMemoryGroupCacheConfiguration` are now exported as
  types. `InMemoryGroupCache` in particular is referenced by `AbstractNotificationConsumer`'s
  generic parameter, and was previously unreachable from the package.
- `sideEffects: false`, so bundlers can drop unused re-exports from the root entrypoint.

### Changed

- `ioredis` is now resolved lazily, on the branch of `createNotificationPair` /
  `createGroupNotificationPair` where a client is constructed from connection options rather than
  passed in. No file in the package imports it statically any more, so every entrypoint imports
  cleanly with `ioredis` absent.
- The types this package uses from `ioredis` are now vendored as structural interfaces in
  `lib/redis/RedisLike.ts`, so no emitted `.d.ts` references `ioredis`. `test/ioredisCompat.type-test.ts`
  type-checks those declarations against the real `ioredis` types in CI, so they cannot drift silently.
- `enrichRedisConfig` and `enrichRedisConfigOptimizedForCloud` are now generic over the caller's own
  options type instead of being typed against `RedisOptions` / `ClusterOptions`. Callers keep their
  exact type through the round trip; the functions no longer need `ioredis` to compile.
- `RedisGroupCache.resolveKeyWithGroup` accepts `string | number` for the group index key, matching
  what the Lua scripts actually return (`0` on creation, the stored counter afterwards). This was
  previously masked by `@ts-ignore`, which is now removed.
- `@layered-loader/sqs` imports from `layered-loader/core`, so the SNS/SQS adapter no longer pulls
  Redis types or code into its consumers' graphs.
- `isClient` no longer throws a `TypeError` when handed `null`, `undefined` or a primitive; such
  values are simply not clients.

## 15.0.0

### Breaking

- The package is now **ESM-only**. `layered-loader` declares `"type": "module"`, ships an `exports`
  map and no longer publishes a CommonJS build, so `require('layered-loader')` from CommonJS code no
  longer resolves to the library on Node versions without `require(esm)` support. Import it from ESM,
  or use a dynamic `await import('layered-loader')` from CommonJS.
- Only `.` and `./package.json` are exported. Deep imports such as
  `layered-loader/dist/lib/redis/RedisCache` no longer resolve; import everything from the package
  root instead.
- `ioredis` was upgraded from 5 to 6. Applications that also depend on `ioredis` directly should
  upgrade with it, and should review the [ioredis 6 migration
  notes](https://github.com/redis/ioredis/releases) for their own usage.
- The published build no longer contains `*.spec.ts` sources or their compiled output.
- The documented minimum Node version is now 22, matching the `engines` field the package has
  declared since 14.x.

## 14.5.0 – 14.5.3

### Added

- Optional `isEntryStillCurrentFn` staleness checker for conditional cache refresh. When a cached
  entry enters the `ttlLeftBeforeRefreshInMsecs` window, the loader can run a lightweight freshness
  check instead of unconditionally refetching, and reset the entry's TTL when it is still current.
  Backed by new optional `resetTtl` / `resetTtlFromGroup` cache methods (implemented by `RedisCache`
  and `RedisGroupCache`). See the README section "Conditional refresh with a staleness check".
- `isEntryStillCurrentFn` now also works on in-memory-only loaders: when no async cache is
  configured, the check runs on the in-memory preemptive refresh path as long as the in-memory cache
  has `ttlLeftBeforeRefreshInMsecs` set. `InMemoryCache` and `InMemoryGroupCache` gained `resetTtl` /
  `resetTtlFromGroup` to support this. When both tiers have a refresh window, the async cache takes
  precedence, so existing configurations are unaffected.
- `GroupLoader.forceSetValueForGroup`, the group counterpart to `Loader.forceSetValue`.

### Changed

- `GroupLoader` now propagates the value fetched during a preemptive background refresh into the
  in-memory group cache, matching `Loader`'s existing behavior. Previously the in-memory group layer
  kept serving the pre-refresh value until its own TTL expired. This affects every two-layer
  `GroupLoader` setup that has `ttlLeftBeforeRefreshInMsecs` configured, independently of whether the
  new `isEntryStillCurrentFn` option is used.

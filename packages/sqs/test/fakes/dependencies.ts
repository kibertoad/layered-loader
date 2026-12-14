import {
  type ErrorReporter,
  NoopLogger,
  NoopObservabilityManager,
  type TransactionObservabilityManager,
} from '@lokalise/observability'
import {
  type SNSDependencies,
  SnsConsumerErrorResolver,
} from '@message-queue-toolkit/sns'
import type { SNSSQSConsumerDependencies } from '@message-queue-toolkit/sns'
import type { AwsClientBundle } from './awsClients.js'

const noopLogger = new NoopLogger()

const noopErrorReporter: ErrorReporter = {
  report: () => {
    /* noop */
  },
}

export function buildPublisherDeps(clients: AwsClientBundle): SNSDependencies {
  return {
    snsClient: clients.snsClient,
    stsClient: clients.stsClient,
    logger: noopLogger,
    errorReporter: noopErrorReporter,
  }
}

export function buildConsumerDeps(clients: AwsClientBundle): SNSSQSConsumerDependencies {
  const observability: TransactionObservabilityManager = new NoopObservabilityManager()

  return {
    sqsClient: clients.sqsClient,
    snsClient: clients.snsClient,
    stsClient: clients.stsClient,
    logger: noopLogger,
    errorReporter: noopErrorReporter,
    consumerErrorResolver: new SnsConsumerErrorResolver(),
    transactionObservabilityManager: observability,
  }
}

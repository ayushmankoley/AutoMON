import { ApolloClient, InMemoryCache, HttpLink, gql, DocumentNode } from '@apollo/client';
import { logger } from './utils/logger';

export class EnvioClient {
  private client: ApolloClient<any>;

  constructor() {
    const graphqlEndpoint = process.env.ENVIO_GRAPHQL_ENDPOINT;
    if (!graphqlEndpoint) {
      throw new Error('ENVIO_GRAPHQL_ENDPOINT environment variable is required');
    }

    this.client = new ApolloClient({
      link: new HttpLink({
        uri: graphqlEndpoint,
        fetch,
      }),
      cache: new InMemoryCache(),
    });
  }

  async query(query: DocumentNode, variables?: any): Promise<any> {
    try {
      const result = await this.client.query({
        query,
        variables,
        fetchPolicy: 'no-cache', // Ensure fresh data
      });

      if (result.errors) {
        logger.error('GraphQL query errors:', result.errors);
        throw new Error(`GraphQL query failed: ${result.errors.map(e => e.message).join(', ')}`);
      }

      return result.data;
    } catch (error) {
      logger.error('Envio query failed:', error);
      throw error;
    }
  }

  subscribe(query: DocumentNode, options: {
    next: (data: any) => void;
    error: (error: any) => void;
    complete: () => void;
  }): any {
    try {
      return this.client.subscribe({
        query,
        fetchPolicy: 'no-cache',
      }).subscribe({
        next: options.next,
        error: options.error,
        complete: options.complete,
      });
    } catch (error) {
      logger.error('Envio subscription failed:', error);
      throw error;
    }
  }
}

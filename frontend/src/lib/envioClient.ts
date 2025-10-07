import { ApolloClient, InMemoryCache, HttpLink } from '@apollo/client';

const graphqlEndpoint = process.env.NEXT_PUBLIC_ENVIO_GRAPHQL_ENDPOINT || 'https://your-envio-endpoint.com/graphql';

export const envioClient = new ApolloClient({
  link: new HttpLink({
    uri: graphqlEndpoint,
  }),
  cache: new InMemoryCache(),
});

// Local stand-in for API GATEWAY: accepts the HTTP request, checks the token,
// turns the request into an event and calls the Lambda.
// Not deployed: in AWS the API Gateway is configured, not coded.

import { createServer } from 'node:http';
import { handler } from './handler.ts';

const json = { 'content-type': 'application/json' };

createServer(async (req, res) => {
  const url = new URL(req.url!, 'http://localhost');

  // Token check. Without a token the request never reaches the Lambda.
  if (req.headers.authorization !== 'Bearer demo-token') {
    res.writeHead(401, json).end(JSON.stringify({ error: 'unauthorized' }));
    return;
  }

  // Routing: which path calls which function.
  if (url.pathname !== '/api/readings') {
    res.writeHead(404, json).end(JSON.stringify({ error: 'not found' }));
    return;
  }

  const event = { queryStringParameters: Object.fromEntries(url.searchParams) };
  const result = await handler(event);
  res.writeHead(result.statusCode, json).end(result.body);
}).listen(3001, () => console.log('Local API Gateway is listening on http://localhost:3001'));

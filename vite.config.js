import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import feedbackHandler from './api/feedback.js';

/**
 * `vite dev` does not run the serverless function in /api - that only exists
 * once Vercel deploys it. Without this the dev server would always 404 that
 * path, the app would always take the bundled fallback, and the API branch
 * would never be exercised on the machine where it is actually being worked
 * on. So dev serves the same payload from the same files.
 *
 * Dev only. The built site is static and talks to the real function.
 */
function devDataApi() {
  const read = (name) => JSON.parse(readFileSync('./src/data/' + name, 'utf8'));

  return {
    name: 'webmorph-dev-data-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/data', (request, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.end(
          JSON.stringify({
            transactions: read('transactions.json'),
            systemEvents: read('systemEvents.json'),
            meta: read('meta.json'),
          })
        );
      });

      // Run the real handler rather than a second copy of its rules, with the
      // two response helpers Vercel adds and connect does not.
      server.middlewares.use('/api/feedback', async (request, response) => {
        const chunks = [];
        for await (const chunk of request) chunks.push(chunk);

        response.status = (code) => {
          response.statusCode = code;
          return response;
        };
        response.json = (value) => {
          response.setHeader('Content-Type', 'application/json');
          response.end(JSON.stringify(value));
        };

        feedbackHandler(
          { method: request.method, body: Buffer.concat(chunks).toString('utf8') },
          response
        );
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devDataApi()],
});

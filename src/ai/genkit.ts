import {genkit} from 'genkit';
import {googleAI, celExpression} from '@genkit-ai/googleai';

export const ai = genkit({
  plugins: [
    googleAI({
      // Do not require an API key when running in a Google Cloud environment.
      // https://genkit.dev/docs/plugins/googleai#api-key-and-credentials
      apiKey: celExpression('auth.api_key', ''),
    }),
  ],
  model: 'googleai/gemini-2.0-flash',
});

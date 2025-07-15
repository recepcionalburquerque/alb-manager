// src/ai/flows/estimate-task-duration.ts
'use server';

/**
 * @fileOverview Estimates the duration of a task based on historical data of similar tasks.
 *
 * - estimateTaskDuration - A function that estimates the task duration.
 * - EstimateTaskDurationInput - The input type for the estimateTaskDuration function.
 * - EstimateTaskDurationOutput - The return type for the estimateTaskDuration function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const EstimateTaskDurationInputSchema = z.object({
  taskType: z.string().describe('The type of task to estimate the duration for (e.g., Bobinado, Armado).'),
  powerHp: z.string().describe('The power in HP of the motor, pump, or reducer being repaired.'),
  rpm: z.string().describe('The RPM of the motor, pump, or reducer being repaired.'),
  historicalData: z.string().describe('Historical data of similar tasks, including task type, power, RPM, and duration.'),
});

export type EstimateTaskDurationInput = z.infer<typeof EstimateTaskDurationInputSchema>;

const EstimateTaskDurationOutputSchema = z.object({
  estimatedDuration: z.string().describe('The estimated duration for the task, in hours.'),
  reasoning: z.string().describe('The reasoning behind the estimated duration, based on historical data.'),
});

export type EstimateTaskDurationOutput = z.infer<typeof EstimateTaskDurationOutputSchema>;

export async function estimateTaskDuration(input: EstimateTaskDurationInput): Promise<EstimateTaskDurationOutput> {
  return estimateTaskDurationFlow(input);
}

const estimateTaskDurationPrompt = ai.definePrompt({
  name: 'estimateTaskDurationPrompt',
  input: {schema: EstimateTaskDurationInputSchema},
  output: {schema: EstimateTaskDurationOutputSchema},
  prompt: `You are an expert in estimating the duration of tasks for repairing electric motors, pumps, and reducers.

  Based on the historical data provided, estimate the duration for the given task type, power (HP), and RPM.
  Provide a clear reasoning for your estimate, referencing the historical data.

  Task Type: {{{taskType}}}
  Power (HP): {{{powerHp}}}
  RPM: {{{rpm}}}
  Historical Data: {{{historicalData}}}

  Estimate:
  `,
});

const estimateTaskDurationFlow = ai.defineFlow(
  {
    name: 'estimateTaskDurationFlow',
    inputSchema: EstimateTaskDurationInputSchema,
    outputSchema: EstimateTaskDurationOutputSchema,
  },
  async input => {
    const {output} = await estimateTaskDurationPrompt(input);
    return output!;
  }
);

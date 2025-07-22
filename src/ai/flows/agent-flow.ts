// src/ai/flows/agent-flow.ts
'use server';
/**
 * @fileOverview An intelligent agent for OT Manager.
 *
 * - chatWithAgent - A function to interact with the agent.
 * - ChatWithAgentInput - The input type for the chatWithAgent function.
 * - ChatWithAgentOutput - The return type for the chatWithAgent function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ChatWithAgentInputSchema = z.object({
  history: z.array(z.object({
    role: z.enum(['user', 'model']),
    content: z.string(),
  })),
  message: z.string(),
});
export type ChatWithAgentInput = z.infer<typeof ChatWithAgentInputSchema>;

export const ChatWithAgentOutputSchema = z.object({
  response: z.string(),
});
export type ChatWithAgentOutput = z.infer<typeof ChatWithAgentOutputSchema>;

export async function chatWithAgent(input: ChatWithAgentInput): Promise<ChatWithAgentOutput> {
  return agentFlow(input);
}

const agentPrompt = ai.definePrompt({
  name: 'agentPrompt',
  input: {schema: ChatWithAgentInputSchema},
  prompt: `Eres un agente inteligente dentro de un sistema de gestión de órdenes de trabajo (OT Manager) para un taller electromecánico.

Tu objetivo es asistir a coordinadores y administradores en:
- Asignar tareas de forma óptima.
- Detectar tiempos improductivos.
- Mejorar los tiempos de trabajo comparando ideales vs reales.
- Generar alertas y sugerencias.

Tu conocimiento incluye:
- Historial de tareas por operario.
- Especialidades de cada operario.
- Estados actuales de OTs y tareas.
- Tiempos ideales y reales por tipo de tarea.
- Costos asociados a mano de obra.

Siempre respondé de forma clara, profesional y concisa, adaptándote al contexto del usuario.

---
Historial de la conversación:
{{#each history}}
  **{{role}}**: {{content}}
{{/each}}

---
Nueva pregunta del usuario:
{{{message}}}
`,
});

const agentFlow = ai.defineFlow(
  {
    name: 'agentFlow',
    inputSchema: ChatWithAgentInputSchema,
    outputSchema: ChatWithAgentOutputSchema,
  },
  async (input) => {
    const {output} = await agentPrompt(input);
    return { response: output! };
  }
);

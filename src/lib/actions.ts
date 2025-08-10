
'use server';

import { estimateTaskDuration, EstimateTaskDurationInput } from "@/ai/flows/estimate-task-duration";
import { z } from 'zod';

const EstimateSchema = z.object({
    taskType: z.string().min(1, 'El tipo de tarea es requerido.'),
    powerHp: z.string().min(1, 'La potencia es requerida.'),
    rpm: z.string().min(1, 'Las RPM son requeridas.'),
    historicalData: z.string().min(1, 'Los datos históricos son requeridos.'),
});

export async function getEstimatedDuration(prevState: any, formData: FormData) {
    const validatedFields = EstimateSchema.safeParse({
        taskType: formData.get('taskType'),
        powerHp: formData.get('powerHp'),
        rpm: formData.get('rpm'),
        historicalData: formData.get('historicalData'),
    });

    if (!validatedFields.success) {
        return {
            message: 'Error de validación.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const result = await estimateTaskDuration(validatedFields.data as EstimateTaskDurationInput);
        return {
            message: 'Estimación exitosa.',
            estimation: result,
        };
    } catch (error) {
        console.error('Error getting AI estimation:', error);
        return {
            message: 'Error al contactar al servicio de IA. Intente nuevamente.',
            errors: null,
        };
    }
}

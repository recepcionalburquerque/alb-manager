"use client";

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Microscope, Loader2 } from 'lucide-react';
import { OT, IdealTimeV2 } from '@/lib/types';
import { saveIdealTimeV2, normalizeRpm, generateV2Key } from '@/lib/firestore';
import { availableTasks } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';
import { normalizeText } from '@/lib/utils';

interface LabCaptureDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    ot: OT;
    taskId: string;
    realTimeHours: number;
    currentIdealHours: number | null;
    isV2: boolean;
    onSuccess?: () => void;
}

export function LabCaptureDialog({
    open,
    onOpenChange,
    ot,
    taskId,
    realTimeHours,
    currentIdealHours,
    isV2,
    onSuccess
}: LabCaptureDialogProps) {
    const [newTime, setNewTime] = useState<string>('');
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const taskLabel = availableTasks.find(t => t.id === taskId)?.label || taskId;

    useEffect(() => {
        if (open) {
            // Sugerir el tiempo real redondeado a 1 decimal
            setNewTime(realTimeHours.toFixed(1));
        }
    }, [open, realTimeHours]);

    const handleSave = async () => {
        const timeVal = parseFloat(newTime);
        if (isNaN(timeVal) || timeVal <= 0) {
            toast({
                title: "Valor inválido",
                description: "Por favor ingrese un tiempo válido en horas.",
                variant: "destructive"
            });
            return;
        }

        setIsSaving(true);
        try {
            const v2Id = generateV2Key(ot.type || '', ot.power || '', ot.rpm || '', taskId);

            const idealTimeRecord: IdealTimeV2 = {
                id: v2Id,
                equipmentType: ot.type,
                power: ot.power,
                rpm: normalizeRpm(ot.rpm),
                taskId: taskId, // Usar el taskId original directamente para evitar truncamientos
                taskLabel: taskLabel,
                time: Math.round(timeVal * 100) / 100, // Redondeo a 2 decimales
                isFallback: false,
                capturedAt: Date.now(),
                capturedBy: 'admin',
                sourceOtId: ot.id,
                version: 1
            };
            
            // Si el taskId oficial se perdió en la clave generada, forzar el correcto
            if (idealTimeRecord.taskId.includes('ensayos') || taskId.includes('ensayos')) {
                 idealTimeRecord.taskId = 'armado_ensayos';
            }

            await saveIdealTimeV2(idealTimeRecord);

            toast({
                title: "Estándar Guardado",
                description: `Se ha establecido ${timeVal}h como nuevo estándar maestro.`,
            });

            onOpenChange(false);
            if (onSuccess) onSuccess();
        } catch (error) {
            console.error("Error saving standard:", error);
            toast({
                title: "Error",
                description: "No se pudo guardar el estándar en la base de datos.",
                variant: "destructive"
            });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md rounded-2xl border-none shadow-2xl p-0 overflow-hidden">
                <div className="bg-primary/5 p-8 pb-4">
                    <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 text-primary">
                        <Microscope className="h-7 w-7" />
                    </div>
                    <DialogTitle className="text-xl font-bold uppercase tracking-tight text-primary">Establecer Estándar Maestro</DialogTitle>
                    <DialogDescription className="text-xs font-medium opacity-70">
                        Definiendo tiempo ideal para la combinación específica de este equipo.
                    </DialogDescription>
                </div>
                
                <div className="p-8 pt-4 space-y-6">
                    {/* Combinación Técnica */}
                    <div className="bg-muted/30 p-4 rounded-xl border border-dashed space-y-3">
                        <span className="text-[9px] font-black uppercase tracking-widest opacity-40">Combinación Técnica</span>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-0.5">
                                <span className="text-[10px] block opacity-50">Equipo</span>
                                <span className="text-xs font-bold truncate">{ot.type}</span>
                            </div>
                            <div className="space-y-0.5">
                                <span className="text-[10px] block opacity-50">Potencia</span>
                                <span className="text-xs font-bold">{ot.power}</span>
                            </div>
                            <div className="space-y-0.5">
                                <span className="text-[10px] block opacity-50">Velocidad</span>
                                <span className="text-xs font-bold">{normalizeRpm(ot.rpm)} RPM</span>
                            </div>
                            <div className="space-y-0.5">
                                <span className="text-[10px] block opacity-50">Tarea</span>
                                <span className="text-xs font-bold">{taskLabel}</span>
                            </div>
                        </div>
                    </div>

                    {/* Comparativa */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex flex-col items-center gap-1">
                            <span className="text-[9px] font-bold uppercase opacity-50">Referencia {isV2 ? 'V2' : 'V1'}</span>
                            <span className="text-xl font-mono text-slate-400 line-through">
                                {currentIdealHours ? `${currentIdealHours}h` : 'N/A'}
                            </span>
                        </div>
                        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 flex flex-col items-center gap-1">
                            <span className="text-[9px] font-bold uppercase text-emerald-600/70">Tiempo Real OT</span>
                            <span className="text-xl font-mono font-black text-emerald-600">{realTimeHours.toFixed(1)}h</span>
                        </div>
                    </div>

                    {/* Input de Decisión */}
                    <div className="space-y-3">
                        <Label className="text-[10px] font-bold uppercase opacity-60 ml-1">Fijar Nuevo Tiempo Ideal (Horas)</Label>
                        <Input 
                            type="number" 
                            step="0.1"
                            value={newTime}
                            onChange={(e) => setNewTime(e.target.value)}
                            className="h-16 text-3xl font-mono text-center font-black border-2 border-primary/20 focus-visible:ring-primary"
                        />
                        <p className="text-[10px] text-muted-foreground italic text-center px-4">
                            Se recomienda redondear el valor para compensar imprevistos.
                        </p>
                    </div>
                </div>

                <DialogFooter className="p-8 pt-0 flex flex-col gap-2">
                    <Button 
                        className="w-full h-12 text-sm font-bold shadow-md"
                        onClick={handleSave}
                        disabled={isSaving}
                    >
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                        GUARDAR COMO ESTÁNDAR MAESTRO
                    </Button>
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        className="w-full text-xs opacity-50" 
                        onClick={() => onOpenChange(false)}
                        disabled={isSaving}
                    >
                        CANCELAR
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

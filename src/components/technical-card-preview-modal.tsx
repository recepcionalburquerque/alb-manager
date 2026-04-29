// src/components/technical-card-preview-modal.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Printer, Loader2 } from 'lucide-react';
import type { OtForReport, DatosInformeTecnico } from '@/lib/types';

interface CardData {
    otId: string;
    cliente: string;
    fecha: string;
    descripcion: string;
    marca: string;
    potencia: string;
    rpm: string;
    frecuencia: string;
    tension: string;
    amp: string;
    serial: string;
    remito: string;
    ensayosVacio: {
        tension: { u: string, v: string, w: string },
        corriente: { u: string, v: string, w: string }
    };
    aislacion: { u: string, v: string, w: string, unidad: string };
    clase: string;
    rodamientosLM: string;
    rodamientosLOM: string;
    bornera: boolean;
    ventilador: boolean;
    capuchon: boolean;
    ptc: boolean;
    retenes: boolean;
    pintado: boolean;
    detalleReparacion: string;
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
    otData: OtForReport | null;
    reportData: DatosInformeTecnico;
    onSaveAndPrint: (data: CardData) => void;
    isSaving: boolean;
}

export function TechnicalCardPreviewModal({ isOpen, onClose, otData, reportData, onSaveAndPrint, isSaving }: Props) {
    const [cardData, setCardData] = useState<CardData | null>(null);

    useEffect(() => {
        if (isOpen && otData) {
            // Mapeo Inicial
            const rodamientos = reportData.repuestosSeleccionados?.filter(r => r.label.toLowerCase().includes('rodamiento')) || [];
            let lm = '';
            let lom = '';
            if (rodamientos.length > 0) lm = rodamientos[0].label.replace(/rodamiento\s*/i, '');
            if (rodamientos.length > 1) lom = rodamientos[1].label.replace(/rodamiento\s*/i, '');

            const hasPart = (term: string) => reportData.repuestosSeleccionados?.some(r => r.label.toLowerCase().includes(term)) || false;

            const potenciaRpmStr = reportData.equipoData?.potenciaRpm || '';
            const parts = potenciaRpmStr.split('/');
            const potencia = parts[0]?.trim() || '';
            const rpm = parts[1]?.trim() || '';

            const initialData: CardData = {
                otId: otData.id,
                cliente: reportData.equipoData?.cliente || otData.cliente || '',
                fecha: new Date().toLocaleDateString('es-AR'),
                descripcion: reportData.equipoData?.equipo || '',
                marca: otData.marca || '',
                potencia: potencia,
                rpm: rpm,
                frecuencia: reportData.equipoData?.frecuencia || '',
                tension: reportData.equipoData?.tension || '',
                amp: reportData.ensayos?.vacio?.corriente?.u || '', // Por defecto usamos U
                serial: reportData.equipoData?.codInterno || otData.codCliente || '',
                remito: '', // Editable manual
                ensayosVacio: {
                    tension: {
                        u: reportData.ensayos?.vacio?.tension?.u || '',
                        v: reportData.ensayos?.vacio?.tension?.v || '',
                        w: reportData.ensayos?.vacio?.tension?.w || ''
                    },
                    corriente: {
                        u: reportData.ensayos?.vacio?.corriente?.u || '',
                        v: reportData.ensayos?.vacio?.corriente?.v || '',
                        w: reportData.ensayos?.vacio?.corriente?.w || ''
                    }
                },
                aislacion: {
                    u: reportData.ensayos?.aislacion?.u || '',
                    v: reportData.ensayos?.aislacion?.v || '',
                    w: reportData.ensayos?.aislacion?.w || '',
                    unidad: reportData.ensayos?.aislacion?.unidad || 'GΩ'
                },
                clase: otData.registroBanco?.bobinado?.clase || 'F',
                rodamientosLM: lm,
                rodamientosLOM: lom,
                bornera: hasPart('bornera'),
                ventilador: hasPart('ventilador'),
                capuchon: hasPart('capuchon') || hasPart('capuchón'),
                ptc: !!otData.registroBanco?.bobinado?.proteccion?.ptc || hasPart('ptc'),
                retenes: hasPart('reten') || hasPart('retén'),
                pintado: otData.registroBanco?.calidad?.pintura?.tipo ? true : false,
                detalleReparacion: reportData.descripcionTrabajo?.substring(0, 300) || '' // Resumen editable
            };
            setCardData(initialData);
        }
    }, [isOpen, otData, reportData]);

    if (!cardData) return null;

    const handlePrint = () => {
        onSaveAndPrint(cardData);
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Previsualización de Tarjeta Técnica</DialogTitle>
                    <DialogDescription>
                        Revise y edite los datos que se imprimirán en la tarjeta física.
                        Estos cambios solo afectan a la impresión actual y no modifican el Informe Técnico oficial.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto px-2 min-h-0">
                    <div className="grid md:grid-cols-2 gap-6 py-2">
                        {/* FRENTE FORM */}
                        <div className="space-y-4 border p-4 rounded-lg bg-gray-50">
                            <h3 className="font-bold text-center border-b pb-2">DATOS DEL FRENTE</h3>

                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div><Label>Nº OT</Label><Input value={cardData.otId} readOnly disabled className="bg-gray-200" /></div>
                                <div><Label>Fecha</Label><Input value={cardData.fecha} onChange={e => setCardData({ ...cardData, fecha: e.target.value })} /></div>
                                <div className="col-span-2"><Label>Cliente</Label><Input value={cardData.cliente} onChange={e => setCardData({ ...cardData, cliente: e.target.value })} /></div>
                                <div className="col-span-2"><Label>Descripción (Equipo)</Label><Input value={cardData.descripcion} onChange={e => setCardData({ ...cardData, descripcion: e.target.value })} /></div>

                                <div><Label>Marca</Label><Input value={cardData.marca} onChange={e => setCardData({ ...cardData, marca: e.target.value })} /></div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div><Label>Potencia</Label><Input value={cardData.potencia} onChange={e => setCardData({ ...cardData, potencia: e.target.value })} /></div>
                                    <div><Label>RPM</Label><Input value={cardData.rpm} onChange={e => setCardData({ ...cardData, rpm: e.target.value })} /></div>
                                </div>

                                <div><Label>Hz</Label><Input value={cardData.frecuencia} onChange={e => setCardData({ ...cardData, frecuencia: e.target.value })} /></div>
                                <div><Label>Tensión</Label><Input value={cardData.tension} onChange={e => setCardData({ ...cardData, tension: e.target.value })} /></div>

                                <div><Label>Amperaje Nominal</Label><Input value={cardData.amp} onChange={e => setCardData({ ...cardData, amp: e.target.value })} /></div>
                                <div><Label>Nº Serial</Label><Input value={cardData.serial} onChange={e => setCardData({ ...cardData, serial: e.target.value })} /></div>

                                <div className="col-span-2"><Label>Remito Nº (Manual)</Label><Input placeholder="Ej: R-001-4500" value={cardData.remito} onChange={e => setCardData({ ...cardData, remito: e.target.value })} className="border-blue-400 focus-visible:ring-blue-500" /></div>
                            </div>

                            <div className="space-y-2 mt-4 text-sm border-t pt-2">
                                <Label className="font-bold">Ensayos en Vacío</Label>
                                <div className="grid grid-cols-[auto_1fr_1fr_1fr] gap-2 items-center">
                                    <span className="text-xs">Tensión (V)</span>
                                    <Input placeholder="U" value={cardData.ensayosVacio.tension.u} onChange={e => setCardData({ ...cardData, ensayosVacio: { ...cardData.ensayosVacio, tension: { ...cardData.ensayosVacio.tension, u: e.target.value } } })} className="h-8" />
                                    <Input placeholder="V" value={cardData.ensayosVacio.tension.v} onChange={e => setCardData({ ...cardData, ensayosVacio: { ...cardData.ensayosVacio, tension: { ...cardData.ensayosVacio.tension, v: e.target.value } } })} className="h-8" />
                                    <Input placeholder="W" value={cardData.ensayosVacio.tension.w} onChange={e => setCardData({ ...cardData, ensayosVacio: { ...cardData.ensayosVacio, tension: { ...cardData.ensayosVacio.tension, w: e.target.value } } })} className="h-8" />

                                    <span className="text-xs">Corriente (A)</span>
                                    <Input placeholder="U" value={cardData.ensayosVacio.corriente.u} onChange={e => setCardData({ ...cardData, ensayosVacio: { ...cardData.ensayosVacio, corriente: { ...cardData.ensayosVacio.corriente, u: e.target.value } } })} className="h-8" />
                                    <Input placeholder="V" value={cardData.ensayosVacio.corriente.v} onChange={e => setCardData({ ...cardData, ensayosVacio: { ...cardData.ensayosVacio, corriente: { ...cardData.ensayosVacio.corriente, v: e.target.value } } })} className="h-8" />
                                    <Input placeholder="W" value={cardData.ensayosVacio.corriente.w} onChange={e => setCardData({ ...cardData, ensayosVacio: { ...cardData.ensayosVacio, corriente: { ...cardData.ensayosVacio.corriente, w: e.target.value } } })} className="h-8" />
                                </div>

                                <Label className="font-bold block mt-2">Aislación a Masa ({cardData.aislacion.unidad})</Label>
                                <div className="grid grid-cols-[1fr_1fr_1fr] gap-2 items-center">
                                    <Input placeholder="U" value={cardData.aislacion.u} onChange={e => setCardData({ ...cardData, aislacion: { ...cardData.aislacion, u: e.target.value } })} className="h-8" />
                                    <Input placeholder="V" value={cardData.aislacion.v} onChange={e => setCardData({ ...cardData, aislacion: { ...cardData.aislacion, v: e.target.value } })} className="h-8" />
                                    <Input placeholder="W" value={cardData.aislacion.w} onChange={e => setCardData({ ...cardData, aislacion: { ...cardData.aislacion, w: e.target.value } })} className="h-8" />
                                </div>
                            </div>
                        </div>

                        {/* DORSO FORM */}
                        <div className="space-y-4 border p-4 rounded-lg bg-gray-50 flex flex-col">
                            <h3 className="font-bold text-center border-b pb-2">DATOS DEL DORSO</h3>

                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div><Label>Rebobinado Clase</Label><Input value={cardData.clase} onChange={e => setCardData({ ...cardData, clase: e.target.value })} /></div>
                                <div className="col-span-2 grid grid-cols-2 gap-2">
                                    <div><Label>Rodamiento L.M.</Label><Input value={cardData.rodamientosLM} onChange={e => setCardData({ ...cardData, rodamientosLM: e.target.value })} /></div>
                                    <div><Label>Rodamiento L.O.M.</Label><Input value={cardData.rodamientosLOM} onChange={e => setCardData({ ...cardData, rodamientosLOM: e.target.value })} /></div>
                                </div>

                                <div className="col-span-2 grid grid-cols-3 gap-2 mt-2">
                                    <div className="flex items-center space-x-2"><Checkbox id="bornera" checked={cardData.bornera} onCheckedChange={c => setCardData({ ...cardData, bornera: !!c })} /><Label htmlFor="bornera">Bornera</Label></div>
                                    <div className="flex items-center space-x-2"><Checkbox id="ventilador" checked={cardData.ventilador} onCheckedChange={c => setCardData({ ...cardData, ventilador: !!c })} /><Label htmlFor="ventilador">Ventilador</Label></div>
                                    <div className="flex items-center space-x-2"><Checkbox id="capuchon" checked={cardData.capuchon} onCheckedChange={c => setCardData({ ...cardData, capuchon: !!c })} /><Label htmlFor="capuchon">Capuchón</Label></div>
                                    <div className="flex items-center space-x-2"><Checkbox id="ptc" checked={cardData.ptc} onCheckedChange={c => setCardData({ ...cardData, ptc: !!c })} /><Label htmlFor="ptc">Prot. PTC</Label></div>
                                    <div className="flex items-center space-x-2"><Checkbox id="retenes" checked={cardData.retenes} onCheckedChange={c => setCardData({ ...cardData, retenes: !!c })} /><Label htmlFor="retenes">Retenes</Label></div>
                                    <div className="flex items-center space-x-2"><Checkbox id="pintado" checked={cardData.pintado} onCheckedChange={c => setCardData({ ...cardData, pintado: !!c })} /><Label htmlFor="pintado">Pintado</Label></div>
                                </div>
                            </div>

                            <div className="flex-1 flex flex-col mt-4">
                                <Label className="mb-2">Detalle de Reparación (Breve)</Label>
                                <Textarea
                                    className="flex-1 min-h-[150px] resize-none"
                                    value={cardData.detalleReparacion}
                                    onChange={e => setCardData({ ...cardData, detalleReparacion: e.target.value })}
                                    placeholder="Ingrese un breve detalle para imprimir en el dorso de la tarjeta..."
                                />
                                <span className="text-xs text-muted-foreground mt-1 text-right">{cardData.detalleReparacion.length}/500</span>
                            </div>
                        </div>
                    </div>
                </div>

                <DialogFooter className="mt-4 pt-4 border-t">
                    <Button variant="outline" onClick={onClose}>Cancelar</Button>
                    <Button onClick={handlePrint} disabled={isSaving} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Printer className="mr-2 h-4 w-4" />}
                        Confirmar e Imprimir
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

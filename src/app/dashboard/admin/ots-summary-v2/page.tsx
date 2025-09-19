// src/app/dashboard/admin/ots-summary-v2/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Clock, Users, Wrench, Link as LinkIcon, Info, Camera, Download } from 'lucide-react';
import { formatHoursAndMinutes } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { PriorityIcon } from '@/components/priority-icon';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import Image from 'next/image';

// --- Helper Functions ---
const getPerformanceColor = (performance: string) => {
    switch (performance) {
        case 'Eficiente': return "bg-green-500 hover:bg-green-500 text-white";
        case 'Normal': return "bg-yellow-500 hover:bg-yellow-500 text-white";
        case 'Lento': return "bg-red-500 hover:bg-red-500 text-white";
        default: return "bg-gray-400";
    }
};

const getStatusColor = (status: string) => {
    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white hover:bg-blue-500";
        case 'Finalizado': return "bg-green-700 text-white hover:bg-green-700";
        case 'Ingresado': return "bg-gray-700 text-white hover:bg-gray-700";
        default: return "bg-gray-400";
    }
};


// --- Mock Data ---
const mockWorkOrders = [
  {
    id: 'OT-24001',
    cliente: 'Acindar',
    type: 'Motor',
    power: '75 HP',
    rpm: '1500 RPM',
    status: 'En Proceso',
    prioridad: 'Alto',
    totalExpectedTime: 14,
    totalRealTime: 12.5,
    performance: 'Eficiente',
    interventions: ['PAEZ ALBERTO', 'SANCHEZ GONZALO'],
    hasImages: true,
    tasks: [
      {
        taskLabel: 'Desarmado y presupuesto',
        totalActualTime: 2.5,
        suggestedTime: 3.0,
        performance: 'Eficiente',
        participants: [{ userName: 'PAEZ ALBERTO', actualTime: 2.5 }],
        isCollaboration: false,
        isMecanizado: false,
      },
      {
        taskLabel: 'Bobinado',
        totalActualTime: 8.0,
        suggestedTime: 8.0,
        performance: 'Normal',
        participants: [{ userName: 'SANCHEZ GONZALO', actualTime: 8.0 }],
        isCollaboration: false,
        isMecanizado: false,
      },
       {
        taskLabel: 'Armado / ensayos',
        totalActualTime: 2.0,
        suggestedTime: 3.0,
        performance: 'Eficiente',
        participants: [{ userName: 'PAEZ ALBERTO', actualTime: 2.0 }],
        isCollaboration: true,
        isMecanizado: false,
      },
    ]
  },
  {
    id: 'OT-24002',
    cliente: 'Loma Negra',
    type: 'Reductor',
    power: '50 HP',
    rpm: '750 RPM',
    status: 'Finalizado',
    prioridad: 'Normal',
    totalExpectedTime: 8.5,
    totalRealTime: 9.5,
    performance: 'Lento',
    interventions: ['OSCARI LUIS'],
    hasImages: false,
    tasks: [
        {
        taskLabel: 'Mecanizado y tornería',
        totalActualTime: 9.5,
        suggestedTime: 8.5,
        performance: 'Lento',
        participants: [{ userName: 'OSCARI LUIS', actualTime: 9.5 }],
        isCollaboration: false,
        isMecanizado: true
      },
    ]
  },
];

const mockBeforeImages = [
    { id: 1, src: 'https://picsum.photos/seed/before1/300/300', alt: 'Equipo antes 1' },
    { id: 2, src: 'https://picsum.photos/seed/before2/300/300', alt: 'Equipo antes 2' },
    { id: 3, src: 'https://picsum.photos/seed/before3/300/300', alt: 'Equipo antes 3' },
];

const mockAfterImages = [
    { id: 4, src: 'https://picsum.photos/seed/after1/300/300', alt: 'Equipo después 1' },
    { id: 5, src: 'https://picsum.photos/seed/after2/300/300', alt: 'Equipo después 2' },
];

const OtImageGalleryDialog = ({ ot }: { ot: (typeof mockWorkOrders)[0] }) => (
    <Dialog>
        <DialogTrigger asChild>
            <Button variant="outline" size="icon" className="h-8 w-8">
                <Camera className="h-4 w-4" />
            </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
            <DialogHeader>
                <DialogTitle>Registro Fotográfico: {ot.id}</DialogTitle>
                <DialogDescription>Cliente: {ot.cliente}</DialogDescription>
            </DialogHeader>
            <div className="grid md:grid-cols-2 gap-6 overflow-y-auto pr-4">
                {/* Before Images */}
                <div className="space-y-3">
                    <h3 className="font-semibold text-lg">Antes (Desarmado y Presupuesto)</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {mockBeforeImages.map(img => (
                             <div key={img.id} className="aspect-square relative rounded-md overflow-hidden">
                                <Image src={img.src} alt={img.alt} fill className="object-cover" data-ai-hint="equipment before" />
                            </div>
                        ))}
                    </div>
                </div>
                {/* After Images */}
                <div className="space-y-3">
                    <h3 className="font-semibold text-lg">Después (Armado / Ensayos)</h3>
                     <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {mockAfterImages.map(img => (
                            <div key={img.id} className="aspect-square relative rounded-md overflow-hidden">
                                <Image src={img.src} alt={img.alt} fill className="object-cover" data-ai-hint="equipment after" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
             <DialogFooter>
                <Button><Download className="mr-2 h-4 w-4" /> Descargar Todo (.zip)</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
)


export default function OtSummaryV2Page() {
    return (
        <div className="p-4 md:p-8 space-y-8 flex flex-col items-center">
            <div className="text-center max-w-3xl mb-4">
                <h1 className="text-3xl font-headline font-bold">Simulación: Galería de Imágenes de OT</h1>
                <p className="text-muted-foreground mt-2">
                    Esta es una simulación de cómo los coordinadores y administradores verían las imágenes cargadas. Haga clic en el ícono de la cámara en la primera OT para ver la galería. Nada aquí es funcional.
                </p>
            </div>
        
            <div className="w-full max-w-6xl">
                 <Accordion type="single" collapsible className="w-full space-y-3" defaultValue="OT-24001">
                    {mockWorkOrders.map(ot => (
                        <AccordionItem value={ot.id} key={ot.id} className="border-none">
                            <Card className="shadow-md hover:shadow-lg transition-shadow">
                                <AccordionTrigger className="hover:no-underline p-4 rounded-lg data-[state=open]:rounded-b-none text-left">
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full pr-4 gap-4">
                                        <div className="flex-1 space-y-1">
                                            <div className="flex items-center gap-4 flex-wrap">
                                                <div className="flex items-baseline gap-2">
                                                    <span className="font-mono text-lg font-semibold">{ot.id}</span>
                                                    <span className="text-base text-muted-foreground font-sans">({ot.cliente})</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Badge variant="outline" className={getStatusColor(ot.status)}>{ot.status}</Badge>
                                                    <PriorityIcon priority={ot.prioridad as any} />
                                                    {ot.hasImages && <OtImageGalleryDialog ot={ot} />}
                                                </div>
                                            </div>
                                            <div className="text-sm text-muted-foreground capitalize">
                                                {ot.type} - {ot.power} - {ot.rpm}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4 text-sm mt-2 sm:mt-0">
                                            <span><Clock className="inline h-4 w-4 mr-1" />{formatHoursAndMinutes(ot.totalRealTime)} / {formatHoursAndMinutes(ot.totalExpectedTime)}</span>
                                            <Badge variant="default" className={getPerformanceColor(ot.performance)}>{ot.performance}</Badge>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="p-4 bg-muted/50 rounded-b-lg">
                                    <div className='mb-4 space-y-2 text-sm px-2'>
                                        <div className='flex items-center gap-2'><Users className="inline h-4 w-4" /> <strong>Intervinieron:</strong> <span>{ot.interventions.join(', ')}</span></div>
                                    </div>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Tarea</TableHead>
                                                <TableHead>Usuario(s)</TableHead>
                                                <TableHead>T. Real</TableHead>
                                                <TableHead>T. Esperado</TableHead>
                                                <TableHead>Rendimiento</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                        {ot.tasks.map((task, index) => (
                                            <TableRow key={index}>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <span>{task.taskLabel}</span>
                                                         {task.isMecanizado && <Badge variant="outline"><Wrench className="h-3 w-3 mr-1"/>Mecanizado</Badge>}
                                                         {task.isCollaboration && <Badge variant="outline" className="border-blue-500 text-blue-600"><LinkIcon className="h-3 w-3 mr-1"/>Colaboración</Badge>}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <TooltipProvider>
                                                        <Tooltip>
                                                            <TooltipTrigger><span className="cursor-help hover:underline">{task.participants.map(p => p.userName).join(', ')}</span></TooltipTrigger>
                                                            <TooltipContent>
                                                                <div className="space-y-1 p-1"><p className="font-bold">Desglose:</p>{task.participants.map(p => (<div key={p.userName} className="flex justify-between gap-4"><span>{p.userName}:</span><span className="font-mono">{formatHoursAndMinutes(p.actualTime)}</span></div>))}</div>
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>
                                                </TableCell>
                                                <TableCell>{formatHoursAndMinutes(task.totalActualTime)}</TableCell>
                                                <TableCell className="flex items-center gap-1">
                                                    {formatHoursAndMinutes(task.suggestedTime)}
                                                    <TooltipProvider><Tooltip><TooltipTrigger><Info className="h-4 w-4 text-muted-foreground cursor-help" /></TooltipTrigger><TooltipContent><p>Tiempo ideal para esta tarea.</p></TooltipContent></Tooltip></TooltipProvider>
                                                </TableCell>
                                                <TableCell><Badge variant="default" className={getPerformanceColor(task.performance)}>{task.performance}</Badge></TableCell>
                                            </TableRow>
                                        ))}
                                        </TableBody>
                                    </Table>
                                </AccordionContent>
                            </Card>
                        </AccordionItem>
                    ))}
                 </Accordion>
            </div>
        </div>
    );
}

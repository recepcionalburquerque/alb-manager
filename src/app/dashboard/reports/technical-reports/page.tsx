// src/app/dashboard/reports/technical-reports/page.tsx
'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search, FileText, Loader2, Image as ImageIcon, Wrench, FilePlus2, CheckSquare, Zap, Edit, Settings, UploadCloud, Newspaper } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { mecanizadoSubTasks as allMecanizadoSubTasks } from '@/lib/constants';
import Image from 'next/image';
import { getOtForReport } from '@/lib/firestore';
import { availableTasks } from '@/lib/constants';
import type { OtForReport, TaskWithImages } from '@/lib/types';


interface SelectedImage {
  src: string;
  type: 'antes' | 'despues';
}


export default function TechnicalReportsPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [foundOt, setFoundOt] = useState<OtForReport | null>(null);
    const [searchError, setSearchError] = useState<string | null>(null);

    // State for included sections
    const [includeTasks, setIncludeTasks] = useState(true);
    const [includeParts, setIncludeParts] = useState(true);
    const [includeImages, setIncludeImages] = useState(true);
    const [includeTests, setIncludeTests] = useState(true);

    // State for editable tasks
    const [isTaskEditorOpen, setIsTaskEditorOpen] = useState(false);
    const [reportTasks, setReportTasks] = useState<string[]>([]);
    const [reportSubTasks, setReportSubTasks] = useState<string[]>([]);
    
    // Temporary state for the dialog
    const [tempSelectedTasks, setTempSelectedTasks] = useState<string[]>([]);
    const [tempSelectedSubTasks, setTempSelectedSubTasks] = useState<string[]>([]);
    
    // State for image selection
    const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
    
    const handleSearch = async () => {
        if (!searchQuery) return;
        setIsLoading(true);
        setFoundOt(null);
        setSearchError(null);
        try {
            const otData = await getOtForReport(searchQuery);
            if (otData) {
                setFoundOt(otData);
                const initialTasks = otData.tasksData.map(t => t.details.task);
                const initialSubTasks = otData.mecanizadoSubTasks || [];
                setReportTasks(initialTasks);
                setTempSelectedTasks(initialTasks);
                setReportSubTasks(initialSubTasks);
                setTempSelectedSubTasks(initialSubTasks);
                setSelectedImages([]);
            } else {
                 setSearchError(`No se encontró la OT "${searchQuery}" o no está en un estado válido ('En Proceso' o 'Finalizado').`);
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Ocurrió un error inesperado.";
            setSearchError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };
    
    const { images, completedTasks } = useMemo(() => {
        if (!foundOt) return { images: { antes: [], despues: [] }, completedTasks: [] };
        
        const antesTaskName = availableTasks.find(t => t.id === 'desarmado_presupuesto')?.label;
        const despuesTaskName = availableTasks.find(t => t.id === 'armado_ensayos')?.label;

        const antes = foundOt.tasksData
            .filter(t => t.taskName === antesTaskName && t.imageUrls)
            .flatMap(t => t.imageUrls!);
            
        const despues = foundOt.tasksData
            .filter(t => t.taskName === despuesTaskName && t.imageUrls)
            .flatMap(t => t.imageUrls!);
            
        const tasks = foundOt.tasksData
            .filter(t => t.status === 'Finalizada')
            .map(t => ({...t, taskName: availableTasks.find(at => at.id === t.details.task)?.label || 'Tarea Desconocida'}));
        
        // Sort tasks based on the order in availableTasks
        tasks.sort((a, b) => {
            const indexA = availableTasks.findIndex(at => at.id === a.details.task);
            const indexB = availableTasks.findIndex(at => at.id === b.details.task);
            return indexA - indexB;
        });
        
        return { images: { antes, despues }, completedTasks: tasks };
    }, [foundOt]);

    const tasksToDisplay = useMemo(() => {
        return completedTasks.filter(t => reportTasks.includes(t.details.task))
    }, [completedTasks, reportTasks]);

    const middleIndex = Math.ceil(tasksToDisplay.length / 2);
    const firstColumnTasks = tasksToDisplay.slice(0, middleIndex);
    const secondColumnTasks = tasksToDisplay.slice(middleIndex);


    const handleTaskSelectionChange = (taskId: string, isChecked: boolean) => {
        setTempSelectedTasks(prev => 
            isChecked ? [...prev, taskId] : prev.filter(id => id !== taskId)
        );
    };

    const handleSubTaskSelectionChange = (subTaskId: string, isChecked: boolean) => {
        setTempSelectedSubTasks(prev => 
            isChecked ? [...prev, subTaskId] : prev.filter(id => id !== subTaskId)
        );
    };

    const saveTaskChanges = () => {
        setReportTasks(tempSelectedTasks);
        setReportSubTasks(tempSelectedSubTasks);
        setIsTaskEditorOpen(false);
    };

    const openTaskEditor = () => {
        setTempSelectedTasks(reportTasks);
        setTempSelectedSubTasks(reportSubTasks);
        setIsTaskEditorOpen(true);
    };
    
    const isMecanizadoSelectedInReport = reportTasks.includes('mecanizado_torneria');
    
    const handleImageSelect = (src: string, type: 'antes' | 'despues') => {
        const existingIndex = selectedImages.findIndex(img => img.src === src);

        if (existingIndex > -1) {
            setSelectedImages(prev => prev.filter(img => img.src !== src));
        } else {
            if (selectedImages.length < 10) {
                setSelectedImages(prev => [...prev, { src, type }]);
            }
        }
    };


    return (
        <div className="p-4 md:p-8 space-y-8 bg-gray-50 min-h-screen">
            <div className="text-center max-w-4xl mx-auto mb-4">
                <h1 className="text-3xl font-headline font-bold flex items-center justify-center gap-3">
                    <Newspaper className="h-8 w-8" />
                    Generador de Informes Técnicos
                </h1>
                <p className="text-muted-foreground mt-2">
                    Busque una OT finalizada para comenzar a generar el informe técnico para el cliente.
                </p>
            </div>

            <Card className="w-full max-w-4xl mx-auto">
                <CardHeader>
                    <CardTitle>Buscador de Orden de Trabajo</CardTitle>
                    <CardDescription>
                        Ingrese el número de una OT en estado "Finalizado" o "En Proceso" para generar su informe técnico.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col sm:flex-row items-end gap-4">
                        <div className="grid gap-2 w-full sm:flex-1">
                            <Label htmlFor="ot-search-input">Número de OT</Label>
                            <Input
                                id="ot-search-input"
                                placeholder="Ej: 25-0123"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <div className="w-full sm:w-auto">
                            <Button className="w-full" onClick={handleSearch} disabled={isLoading}>
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                                Cargar Datos de OT
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {foundOt && (
                 <div className="w-full max-w-4xl mx-auto animate-in fade-in-50 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Informe para OT: {foundOt.id}</CardTitle>
                            <CardDescription>Cliente: {foundOt.cliente} - Equipo: {foundOt.type} {foundOt.power} {foundOt.rpm}RPM</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="descripcion-tareas" className="text-base font-semibold">Descripción del Trabajo Realizado</Label>
                                <p className="text-sm text-muted-foreground">
                                    Detalle aquí las observaciones y conclusiones de cada etapa del proceso de reparación.
                                </p>
                                <Textarea id="descripcion-tareas" rows={8} placeholder="Ej: El equipo ingresa con fallas en el bobinado, se procede al desarmado completo..." />
                            </div>
                            <Separator />
                           <div className="space-y-4">
                                <h3 className="text-base font-semibold flex items-center gap-2"><Zap /> Ensayos Eléctricos y Mediciones</h3>
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div className="p-4 border rounded-lg space-y-3 bg-muted/30">
                                        <h4 className="font-medium text-center">Aislación a Masa</h4>
                                        <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-2 gap-y-2 text-sm">
                                            <Label className="flex items-center">Aislación</Label>
                                            <Input type="number" step="any" placeholder="U" className="text-center h-8" />
                                            <Input type="number" step="any" placeholder="V" className="text-center h-8" />
                                            <Input type="number" step="any" placeholder="W" className="text-center h-8" />
                                            
                                            <Label className="flex items-center">Aislación 60s</Label>
                                            <Input type="number" step="any" placeholder="U" className="text-center h-8" />
                                            <Input type="number" step="any" placeholder="V" className="text-center h-8" />
                                            <Input type="number" step="any" placeholder="W" className="text-center h-8" />
                                        </div>
                                        <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 pt-1">
                                            <Label>Unidad Aislación</Label>
                                            <Select defaultValue="GΩ">
                                                <SelectTrigger className="h-8"><SelectValue/></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="MΩ">MΩ</SelectItem>
                                                    <SelectItem value="GΩ">GΩ</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <Separator />
                                         <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-2 gap-y-2 text-sm">
                                            <Label className="flex items-center">Resistencia</Label>
                                            <Input type="number" step="any" placeholder="U-V" className="text-center h-8" />
                                            <Input type="number" step="any" placeholder="V-W" className="text-center h-8" />
                                            <Input type="number" step="any" placeholder="W-U" className="text-center h-8" />
                                        </div>
                                        <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 pt-1">
                                            <Label>Unidad Resistencia</Label>
                                            <Select defaultValue="Ω">
                                                <SelectTrigger className="h-8"><SelectValue/></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="mΩ">mΩ</SelectItem>
                                                    <SelectItem value="Ω">Ω</SelectItem>
                                                    <SelectItem value="kΩ">kΩ</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div className="p-4 border rounded-lg space-y-3 bg-muted/30">
                                        <h4 className="font-medium text-center">Aislación entre Fases</h4>
                                         <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-2 gap-y-2 text-sm">
                                            <Label className="flex items-center">Aislación</Label>
                                            <Input type="number" step="any" placeholder="U-V" className="text-center h-8" />
                                            <Input type="number" step="any" placeholder="U-W" className="text-center h-8" />
                                            <Input type="number" step="any" placeholder="V-W" className="text-center h-8" />
                                            
                                            <Label className="flex items-center">Aislación 60s</Label>
                                            <Input type="number" step="any" placeholder="U-V" className="text-center h-8" />
                                            <Input type="number" step="any" placeholder="U-W" className="text-center h-8" />
                                            <Input type="number" step="any" placeholder="V-W" className="text-center h-8" />
                                        </div>
                                         <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 pt-1">
                                            <Label>Unidad Aislación</Label>
                                            <Select defaultValue="GΩ">
                                                <SelectTrigger className="h-8"><SelectValue/></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="MΩ">MΩ</SelectItem>
                                                    <SelectItem value="GΩ">GΩ</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <Separator />
                                        <div className="grid gap-2 text-sm pt-2">
                                            <Label htmlFor="proteccion-termica">Protección Térmica</Label>
                                            <Input id="proteccion-termica" placeholder="Ej: OK, 150°C" className="h-8" />
                                        </div>
                                    </div>
                                </div>
                                {/* NEW SECTION FOR VACUUM TESTS */}
                                <div className="p-4 border rounded-lg space-y-3 bg-muted/30">
                                    <h4 className="font-medium text-center">Ensayos en Vacío</h4>
                                    <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-x-2 gap-y-2 text-sm">
                                        <Label className="flex items-center">Tensión de fase (V)</Label>
                                        <Input type="number" step="any" placeholder="U" className="text-center h-8" />
                                        <Input type="number" step="any" placeholder="V" className="text-center h-8" />
                                        <Input type="number" step="any" placeholder="W" className="text-center h-8" />
                                        
                                        <Label className="flex items-center">Corriente de fase (A)</Label>
                                        <Input type="number" step="any" placeholder="U" className="text-center h-8" />
                                        <Input type="number" step="any" placeholder="V" className="text-center h-8" />
                                        <Input type="number" step="any" placeholder="W" className="text-center h-8" />
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {includeTasks && (
                        <Card className="animate-in fade-in-50">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle>Tareas Realizadas en la OT</CardTitle>
                                <Dialog open={isTaskEditorOpen} onOpenChange={setIsTaskEditorOpen}>
                                    <DialogTrigger asChild>
                                        <Button variant="outline" size="sm" onClick={openTaskEditor}><Edit className="mr-2 h-4 w-4" /> Editar</Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Seleccionar Tareas para el Informe</DialogTitle>
                                            <DialogDescription>Marque las tareas y sub-tareas que desea incluir en el informe final.</DialogDescription>
                                        </DialogHeader>
                                        <div className="space-y-4 py-4">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                                                {completedTasks.map(tarea => (
                                                    <div key={tarea.uniqueId} className="flex items-center space-x-2">
                                                        <Checkbox 
                                                            id={`task-${tarea.details.task}`}
                                                            checked={tempSelectedTasks.includes(tarea.details.task)}
                                                            onCheckedChange={(checked) => handleTaskSelectionChange(tarea.details.task, !!checked)}
                                                        />
                                                        <Label htmlFor={`task-${tarea.details.task}`} className="font-normal">{tarea.taskName}</Label>
                                                    </div>
                                                ))}
                                            </div>
                                            {tempSelectedTasks.includes('mecanizado_torneria') && (
                                                <div className="p-3 border rounded-md bg-muted/50 space-y-2 animate-in fade-in-50">
                                                    <p className="font-semibold text-sm">Sub-tareas de Mecanizado</p>
                                                    {allMecanizadoSubTasks.map(subtask => (
                                                         <div key={subtask.id} className="flex items-center space-x-2">
                                                            <Checkbox 
                                                                id={`subtask-${subtask.id}`}
                                                                checked={tempSelectedSubTasks.includes(subtask.id)}
                                                                onCheckedChange={(checked) => handleSubTaskSelectionChange(subtask.id, !!checked)}
                                                            />
                                                            <Label htmlFor={`subtask-${subtask.id}`} className="font-normal text-sm">{subtask.label}</Label>
                                                        </div>
                                                    ))}
                                                     <div className="flex items-center space-x-2">
                                                        <Checkbox 
                                                            id="subtask-otros"
                                                            checked={tempSelectedSubTasks.includes('otros')}
                                                            onCheckedChange={(checked) => handleSubTaskSelectionChange('otros', !!checked)}
                                                        />
                                                        <Label htmlFor="subtask-otros" className="font-normal text-sm">Otros</Label>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                        <DialogFooter>
                                            <Button variant="outline" onClick={() => setIsTaskEditorOpen(false)}>Cancelar</Button>
                                            <Button onClick={saveTaskChanges}>Guardar Cambios</Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            </CardHeader>
                            <CardContent>
                                 <div className="flex text-muted-foreground">
                                    <div className="w-1/2 pr-4">
                                        <ul className="space-y-1">
                                            {firstColumnTasks.map((task) => (
                                                <li key={task.uniqueId} className="flex items-start text-sm">
                                                    <span className="text-primary mr-2">•</span>
                                                    <div>
                                                        <span>{task.taskName}</span>
                                                        {task.details.task === 'mecanizado_torneria' && isMecanizadoSelectedInReport && (
                                                            <ul className="ml-4 list-disc list-outside text-xs space-y-0.5 mt-1">
                                                                {foundOt.mecanizadoSubTasks?.filter(stId => reportSubTasks.includes(stId)).map(stId => allMecanizadoSubTasks.find(s => s.id === stId)?.label).filter(Boolean).map(label => (<li key={label}>{label}</li>))}
                                                                {foundOt.mecanizadoOtros && reportSubTasks.includes('otros') && (<li>Otros: {foundOt.mecanizadoOtros}</li>)}
                                                            </ul>
                                                        )}
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div className="w-1/2 pl-4">
                                         <ul className="space-y-1">
                                            {secondColumnTasks.map((task) => (
                                                <li key={task.uniqueId} className="flex items-start text-sm">
                                                    <span className="text-primary mr-2">•</span>
                                                     <div>
                                                        <span>{task.taskName}</span>
                                                        {task.details.task === 'mecanizado_torneria' && isMecanizadoSelectedInReport && (
                                                            <ul className="ml-4 list-disc list-outside text-xs space-y-0.5 mt-1">
                                                                {foundOt.mecanizadoSubTasks?.filter(stId => reportSubTasks.includes(stId)).map(stId => allMecanizadoSubTasks.find(s => s.id === stId)?.label).filter(Boolean).map(label => (<li key={label}>{label}</li>))}
                                                                {foundOt.mecanizadoOtros && reportSubTasks.includes('otros') && (<li>Otros: {foundOt.mecanizadoOtros}</li>)}
                                                            </ul>
                                                        )}
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                 </div>
                            </CardContent>
                        </Card>
                    )}
                    
                    {includeParts && (
                        <Card className="animate-in fade-in-50">
                             <CardHeader className="flex flex-row items-center justify-between">
                                <CardTitle>Repuestos Utilizados</CardTitle>
                                 <Button variant="outline" size="sm" disabled><Edit className="mr-2 h-4 w-4" /> Editar</Button>
                            </CardHeader>
                            <CardContent>
                                {foundOt.voucherData && foundOt.voucherData.items.length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 text-sm text-muted-foreground">
                                    {foundOt.voucherData.items.map(item => (
                                        <div key={item.id} className="flex items-center gap-2">
                                            <span className="text-primary">•</span>
                                            <span className="font-medium">{item.solicitado_label}:</span>
                                            <span>{item.entregado_value || 'OK'}</span>
                                        </div>
                                    ))}
                                </div>
                                ) : (
                                    <p className="text-sm text-muted-foreground">No se ha generado un vale de repuestos para esta OT.</p>
                                )}
                            </CardContent>
                        </Card>
                    )}
                    
                    {includeImages && (
                        <Card className="animate-in fade-in-50">
                            <CardHeader>
                                <CardTitle>Galería de Imágenes ({selectedImages.length}/10)</CardTitle>
                                <CardDescription>Seleccione las imágenes más representativas para incluir en el informe.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <h4 className="text-sm font-semibold mb-2">Antes (Desarmado)</h4>
                                     {images.antes.length > 0 ? (
                                        <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                                            {images.antes.map((src, index) => {
                                                const selectionIndex = selectedImages.findIndex(img => img.src === src);
                                                const isSelected = selectionIndex !== -1;
                                                return (
                                                    <button key={src} className="relative aspect-square rounded-md overflow-hidden focus:outline-none focus:ring-2 focus:ring-ring ring-offset-2" onClick={() => handleImageSelect(src, 'antes')}>
                                                        <Image src={src} alt="Antes" fill className="object-cover transition-transform group-hover:scale-105" data-ai-hint="equipment photo" />
                                                        {isSelected && (
                                                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                                                <div className="absolute top-1 right-1 h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                                                                    {selectionIndex + 1}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </button>
                                                )
                                            })}
                                        </div>
                                     ) : (
                                        <p className="text-sm text-muted-foreground">No hay imágenes de "Antes" para esta OT.</p>
                                     )}
                                </div>
                                 <div>
                                    <h4 className="text-sm font-semibold mb-2">Después (Armado / Ensayos)</h4>
                                     {images.despues.length > 0 ? (
                                        <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                                        {images.despues.map((src, index) => {
                                                const selectionIndex = selectedImages.findIndex(img => img.src === src);
                                                const isSelected = selectionIndex !== -1;
                                                return (
                                                    <button key={src} className="relative aspect-square rounded-md overflow-hidden focus:outline-none focus:ring-2 focus:ring-ring ring-offset-2" onClick={() => handleImageSelect(src, 'despues')}>
                                                        <Image src={src} alt="Después" fill className="object-cover" data-ai-hint="equipment photo" />
                                                         {isSelected && (
                                                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                                                <div className="absolute top-1 right-1 h-6 w-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                                                                    {selectionIndex + 1}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </button>
                                                )
                                            })}
                                        </div>
                                     ) : (
                                        <p className="text-sm text-muted-foreground">No hay imágenes de "Después" para esta OT.</p>
                                     )}
                                </div>
                                <div className="flex justify-end">
                                    <Button variant="outline" size="sm" disabled>
                                        <FilePlus2 className="mr-2 h-4 w-4" /> Subir Otra Imagen
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {includeTests && (
                        <Card className="animate-in fade-in-50">
                            <CardHeader>
                                <CardTitle>Anexo: Informes de Ensayos Instrumentales</CardTitle>
                                <CardDescription>Adjunte las imágenes exportadas por el instrumental para respaldar las mediciones.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="p-4 border rounded-lg space-y-3">
                                    <h4 className="font-semibold">Resistencia de Aislación</h4>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                        {Array.from({ length: 6 }).map((_, i) => (
                                             <div key={`aislacion-${i}`} className="aspect-video flex flex-col gap-2 h-full w-full items-center justify-center rounded-md border-2 border-dashed border-input hover:bg-muted cursor-pointer">
                                                <UploadCloud className="h-6 w-6 text-muted-foreground" />
                                                <span className="text-xs text-muted-foreground text-center">Añadir Foto</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                 <div className="p-4 border rounded-lg space-y-3">
                                    <h4 className="font-semibold">Resistencia Óhmica</h4>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                        {Array.from({ length: 3 }).map((_, i) => (
                                             <div key={`ohmica-${i}`} className="aspect-video flex flex-col gap-2 h-full w-full items-center justify-center rounded-md border-2 border-dashed border-input hover:bg-muted cursor-pointer">
                                                <UploadCloud className="h-6 w-6 text-muted-foreground" />
                                                <span className="text-xs text-muted-foreground text-center">Añadir Foto</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className="grid md:grid-cols-2 gap-6">
                                    <div className="p-4 border rounded-lg space-y-3">
                                        <h4 className="font-semibold">Control de Vibraciones</h4>
                                        <div className="grid grid-cols-2 gap-2">
                                            {Array.from({ length: 4 }).map((_, i) => (
                                                <div key={`vibracion-${i}`} className="aspect-video flex flex-col gap-2 h-full w-full items-center justify-center rounded-md border-2 border-dashed border-input hover:bg-muted cursor-pointer">
                                                    <UploadCloud className="h-6 w-6 text-muted-foreground" />
                                                    <span className="text-xs text-muted-foreground text-center">Añadir Foto</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="p-4 border rounded-lg space-y-3">
                                        <h4 className="font-semibold">Balanceo Dinámico</h4>
                                         <div className="aspect-video flex flex-col gap-2 h-full w-full items-center justify-center rounded-md border-2 border-dashed border-input hover:bg-muted cursor-pointer">
                                            <UploadCloud className="h-6 w-6 text-muted-foreground" />
                                            <span className="text-xs text-muted-foreground text-center">Añadir Informe</span>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}


                    <Card>
                        <CardHeader>
                             <h3 className="text-base font-semibold">Secciones del Informe</h3>
                        </CardHeader>
                        <CardContent>
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 border rounded-md bg-muted/50">
                               <div className="flex items-center space-x-2">
                                    <Checkbox id="check-tareas" checked={includeTasks} onCheckedChange={(checked) => setIncludeTasks(Boolean(checked))} />
                                    <Label htmlFor="check-tareas" className="flex items-center gap-2"><CheckSquare className="h-4 w-4"/> Detalle de Tareas Realizadas</Label>
                               </div>
                               <div className="flex items-center space-x-2">
                                    <Checkbox id="check-repuestos" checked={includeParts} onCheckedChange={(checked) => setIncludeParts(Boolean(checked))} />
                                    <Label htmlFor="check-repuestos" className="flex items-center gap-2"><Wrench className="h-4 w-4" /> Repuestos Utilizados</Label>
                               </div>
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="check-imagenes" checked={includeImages} onCheckedChange={(checked) => setIncludeImages(Boolean(checked))} />
                                    <Label htmlFor="check-imagenes" className="flex items-center gap-2"><ImageIcon className="h-4 w-4"/> Galería de Imágenes</Label>
                               </div>
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="check-ensayos" checked={includeTests} onCheckedChange={(checked) => setIncludeTests(Boolean(checked))} />
                                    <Label htmlFor="check-ensayos" className="flex items-center gap-2"><FilePlus2 className="h-4 w-4"/> Adjuntar Informes de Ensayos</Label>
                               </div>
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button className="w-full" disabled>
                                Previsualizar y Generar PDF
                            </Button>
                        </CardFooter>
                    </Card>
                 </div>
            )}

            {!foundOt && !isLoading && searchError && (
                <Alert variant="destructive" className="max-w-4xl mx-auto">
                    <Search className="h-4 w-4" />
                    <AlertTitle>Búsqueda sin Resultados</AlertTitle>
                    <AlertDescription>
                        {searchError}
                    </AlertDescription>
                </Alert>
            )}
        </div>
    );
}

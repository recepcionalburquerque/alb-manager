
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";

export default function SuspendedTasksPage() {
    
    // Mock data - in a real app this would come from a database
    const suspendedTasks = [
        { otId: 'OT-25-3329', taskName: 'Desarmado y presupuesto', power: '20 HP', rpm: '1500 RPM', status: 'Pausada', reason: 'Falta de repuestos' },
    ];

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Tareas Suspendidas</h1>
                <p className="text-muted-foreground">
                    Estas son las tareas que has pausado. Reanúdalas cuando estés listo.
                </p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Listado de Tareas en Pausa</CardTitle>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>OT Nº</TableHead>
                                <TableHead>Tarea</TableHead>
                                <TableHead>Motivo de la Pausa</TableHead>
                                <TableHead className="text-right">Acción</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {suspendedTasks.length > 0 ? (
                                suspendedTasks.map((task, index) => (
                                    <TableRow key={index}>
                                        <TableCell className="font-medium">{task.otId}</TableCell>
                                        <TableCell>{task.taskName}</TableCell>
                                        <TableCell className="text-muted-foreground">{task.reason}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="outline"><Play className="mr-2 h-4 w-4"/> Reanudar</Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">
                                        No tienes tareas en pausa.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

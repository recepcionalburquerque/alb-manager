
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function AssignedTasksPage() {

    // Mock data - in a real app this would come from a database
    const assignedTasks = [
        { otId: 'OT-25-3331', cliente: 'Cliente X', taskName: 'Bobinado', power: '10 HP', rpm: '1500 RPM', status: 'Pendiente' },
        { otId: 'OT-25-3332', cliente: 'Cliente Y', taskName: 'Mecanizado y tornería', power: '5.5 HP', rpm: '3000 RPM', status: 'Pendiente' },
    ];

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Tareas Asignadas</h1>
                <p className="text-muted-foreground">
                    Aquí puedes ver todas las tareas que tienes pendientes de iniciar.
                </p>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Listado de Tareas Pendientes</CardTitle>
                    <CardDescription>
                        Selecciona una tarea para comenzar a trabajar en ella.
                    </CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>OT / Cliente</TableHead>
                                <TableHead>Tarea</TableHead>
                                <TableHead>Especificaciones</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead className="text-right">Acción</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {assignedTasks.length > 0 ? (
                                assignedTasks.map((task, index) => (
                                    <TableRow key={index}>
                                        <TableCell>
                                            <div className="font-medium">{task.otId}</div>
                                            <div className="text-xs text-muted-foreground">{task.cliente}</div>
                                        </TableCell>
                                        <TableCell>{task.taskName}</TableCell>
                                        <TableCell>{task.power} / {task.rpm}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline">{task.status}</Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button>Iniciar Tarea</Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        No tienes tareas asignadas.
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

// src/app/dashboard/almacen/retenes/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL
'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, PlusCircle, FileUp, Search, AlertTriangle, Edit, Trash2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const mockRetenes = [
  { id: '1', medidas: '25x47x7', cantidad: 30, costoUnitario: 1200, stockMinimo: 20 },
  { id: '2', medidas: '40x62x10', cantidad: 18, costoUnitario: 1800, stockMinimo: 15 },
  { id: '3', medidas: '12x22x5', cantidad: 4, costoUnitario: 800, stockMinimo: 10 },
  { id: '4', medidas: '35x52x8', cantidad: 25, costoUnitario: 1500, stockMinimo: 20 },
  { id: '5', medidas: '20x35x7', cantidad: 9, costoUnitario: 1000, stockMinimo: 10 },
];

export default function RetenesPage() {
    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = 3; // Simulación

    const formatCurrency = (amount: number) => amount.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

    return (
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold">Gestión de Retenes</h1>
                    <p className="text-muted-foreground">Inventario de retenes por medidas (ØInt x ØExt x Espesor).</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline"><FileUp className="mr-2 h-4 w-4" /> Importar</Button>
                    <Button><PlusCircle className="mr-2 h-4 w-4" /> Añadir Retén</Button>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Buscar por medida (ej: 25x47x7)..." className="pl-8 sm:w-[300px]" />
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Medidas (ØInt x ØExt x Espesor)</TableHead>
                                <TableHead className="text-center">Cantidad</TableHead>
                                <TableHead className="text-right">Costo Unitario</TableHead>
                                <TableHead className="text-center">Stock Mínimo</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {mockRetenes.map((item) => (
                                <TableRow key={item.id} className={item.cantidad <= item.stockMinimo ? 'bg-destructive/10' : ''}>
                                    <TableCell className="font-medium">{item.medidas}</TableCell>
                                    <TableCell className="text-center">
                                        <div className="flex items-center justify-center gap-2">
                                            <span>{item.cantidad}</span>
                                            {item.cantidad <= item.stockMinimo && (
                                                <Badge variant="destructive" className="flex items-center gap-1">
                                                    <AlertTriangle className="h-3 w-3" /> Repedir
                                                </Badge>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.costoUnitario)}</TableCell>
                                    <TableCell className="text-center">{item.stockMinimo}</TableCell>
                                    <TableCell className="text-right">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent>
                                                <DropdownMenuItem><Edit className="mr-2 h-4 w-4" /> Editar</DropdownMenuItem>
                                                <DropdownMenuItem className="text-red-500"><Trash2 className="mr-2 h-4 w-4" /> Eliminar</DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
                 <CardFooter className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">
                        Mostrando {mockRetenes.length} de {mockRetenes.length * totalPages} retenes.
                    </span>
                    <div className="flex items-center gap-4">
                        <span>Página {currentPage} de {totalPages}</span>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>Anterior</Button>
                            <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>Siguiente</Button>
                        </div>
                    </div>
                </CardFooter>
            </Card>
        </div>
    );
}

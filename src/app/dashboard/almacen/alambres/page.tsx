// src/app/dashboard/almacen/alambres/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL
'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, PlusCircle, FileUp, Search, AlertTriangle, Edit, Trash2, PenSquare } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const mockAlambres = [
  { id: '1', diametro: 0.80, proveedor: 'IMS Amsa', cantidad: 25.5, costoUnitario: 15000, stockMinimo: 10 },
  { id: '2', diametro: 1.20, proveedor: 'Cobre Cerrillos', cantidad: 8.2, costoUnitario: 18500, stockMinimo: 15 },
  { id: '3', diametro: 0.95, proveedor: 'IMS Amsa', cantidad: 35, costoUnitario: 16200, stockMinimo: 20 },
  { id: '4', diametro: 0.50, proveedor: 'Cobre Cerrillos', cantidad: 4.5, costoUnitario: 13000, stockMinimo: 5 },
  { id: '5', diametro: 1.50, proveedor: 'IMS Amsa', cantidad: 18.7, costoUnitario: 22000, stockMinimo: 10 },
];

export default function AlambresPage() {
    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = 2; // Simulación

    const formatCurrency = (amount: number) => amount.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
    const formatWeight = (amount: number) => `${amount.toFixed(2)} Kg`;

    return (
        <div className="p-4 md:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold">Gestión de Alambre de Cobre</h1>
                    <p className="text-muted-foreground">Inventario de alambre de cobre por diámetro y proveedor.</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline"><PenSquare className="mr-2 h-4 w-4" /> Registrar Consumo</Button>
                    <Button variant="outline"><FileUp className="mr-2 h-4 w-4" /> Importar</Button>
                    <Button><PlusCircle className="mr-2 h-4 w-4" /> Añadir Alambre</Button>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row gap-2">
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Buscar por diámetro..." className="pl-8 sm:w-[250px]" />
                        </div>
                         <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input placeholder="Buscar por proveedor..." className="pl-8 sm:w-[250px]" />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Diámetro (mm)</TableHead>
                                <TableHead>Proveedor</TableHead>
                                <TableHead className="text-center">Cantidad (Kg)</TableHead>
                                <TableHead className="text-right">Costo por Kg</TableHead>
                                <TableHead className="text-center">Stock Mínimo (Kg)</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {mockAlambres.map((item) => (
                                <TableRow key={item.id} className={item.cantidad <= item.stockMinimo ? 'bg-destructive/10' : ''}>
                                    <TableCell className="font-medium">Ø {item.diametro.toFixed(2)}</TableCell>
                                    <TableCell>{item.proveedor}</TableCell>
                                    <TableCell className="text-center">
                                        <div className="flex items-center justify-center gap-2">
                                            <span>{formatWeight(item.cantidad)}</span>
                                            {item.cantidad <= item.stockMinimo && (
                                                <Badge variant="destructive" className="flex items-center gap-1">
                                                    <AlertTriangle className="h-3 w-3" /> Repedir
                                                </Badge>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.costoUnitario)}</TableCell>
                                    <TableCell className="text-center">{formatWeight(item.stockMinimo)}</TableCell>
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
                        Mostrando {mockAlambres.length} de {mockAlambres.length * totalPages} tipos de alambre.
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

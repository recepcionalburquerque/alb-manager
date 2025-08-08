// src/app/dashboard/admin/clients-v2-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, MoreHorizontal, FileUp, Trash2, Edit, Loader2, Building, User, Phone, Mail, CheckCircle, FileDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import * as XLSX from 'xlsx';

// --- Mock Data ---
const mockClients = [
    { id: 'cli001', businessName: 'ACINDAR INDUSTRIA ARGENTINA DE ACEROS S.A.', tradeName: 'Acindar', cuit: '30-50008932-9', paymentTerms: 'Cuenta Corriente a 30 días.', contacts: [{ id: 'con01', name: 'Juan Perez', phone: '381-4567890', email: 'jperez@acindar.com.ar'}], conditions: 2 },
    { id: 'cli002', businessName: 'LOMA NEGRA C.I.A.S.A.', tradeName: 'Loma Negra', cuit: '30-50012345-6', paymentTerms: 'Cheque a 60 días.', contacts: [], conditions: 0 },
    { id: 'cli003', businessName: 'ARCOR S.A.I.C.', tradeName: 'Arcor', cuit: '30-50023456-7', paymentTerms: 'Transferencia bancaria al contado.', contacts: [{ id: 'con02', name: 'Ana Gomez', phone: '381-1234567', email: 'agomez@arcor.com'}], conditions: 1 },
];

const ClientDetailView = ({ client, onClose }: { client: any, onClose: () => void }) => (
    <Card className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-4 animate-in fade-in-50">
        <CardHeader>
            <div className="flex justify-between items-start">
                <div>
                    <CardTitle className="flex items-center gap-2"><Building /> {client.tradeName}</CardTitle>
                    <CardDescription>Editando el perfil completo del cliente.</CardDescription>
                </div>
                <Button variant="ghost" size="sm" onClick={onClose}>Cerrar</Button>
            </div>
        </CardHeader>
        <CardContent className="space-y-6">
            {/* Datos Fiscales y de Pago */}
            <div className="grid md:grid-cols-2 gap-6">
                <Card>
                    <CardHeader><CardTitle className="text-lg">Datos Fiscales</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-1.5">
                            <Label htmlFor="tradeName">Nombre de Fantasía</Label>
                            <Input id="tradeName" defaultValue={client.tradeName} />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="businessName">Razón Social</Label>
                            <Input id="businessName" defaultValue={client.businessName} />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="cuit">CUIT</Label>
                            <Input id="cuit" defaultValue={client.cuit} />
                        </div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle className="text-lg">Condiciones de Pago</CardTitle></CardHeader>
                    <CardContent>
                        <Textarea placeholder="Describa las condiciones de pago..." defaultValue={client.paymentTerms} rows={6} />
                    </CardContent>
                </Card>
            </div>
            
            {/* Contactos */}
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <CardTitle className="text-lg">Contactos</CardTitle>
                        <Button variant="outline" size="sm"><PlusCircle className="mr-2 h-4 w-4" /> Añadir Contacto</Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {client.contacts.length > 0 ? client.contacts.map((contact: any) => (
                             <div key={contact.id} className="grid sm:grid-cols-3 gap-4 items-center p-3 rounded-md border bg-muted/50">
                                <div className="flex items-center gap-2">
                                    <User className="h-4 w-4 text-muted-foreground" />
                                    <Input defaultValue={contact.name} placeholder="Nombre y Apellido" />
                                </div>
                                 <div className="flex items-center gap-2">
                                    <Phone className="h-4 w-4 text-muted-foreground" />
                                    <Input defaultValue={contact.phone} placeholder="Teléfono" />
                                </div>
                                 <div className="flex items-center gap-2">
                                    <Mail className="h-4 w-4 text-muted-foreground" />
                                    <Input type="email" defaultValue={contact.email} placeholder="Email" />
                                </div>
                            </div>
                        )) : (
                            <p className="text-center text-sm text-muted-foreground py-4">No hay contactos agendados para este cliente.</p>
                        )}
                    </div>
                </CardContent>
            </Card>
            <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={onClose}>Cancelar</Button>
                <Button>Guardar Cambios</Button>
            </div>
        </CardContent>
    </Card>
);

const ClientImporter = () => {
    const downloadTemplate = () => {
        const ws = XLSX.utils.json_to_sheet([
            { 'RAZON SOCIAL': 'EJEMPLO S.A.', 'NOMBRE DE FANTASIA': 'Ejemplo Corp', 'CUIT': '30-12345678-9' },
        ]);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Plantilla Clientes");
        XLSX.writeFile(wb, "plantilla_importacion_clientes.xlsx");
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between text-sm">
                <span>El Excel debe tener 3 columnas: RAZON SOCIAL, NOMBRE DE FANTASIA, CUIT.</span>
                <Button variant="link" size="sm" onClick={downloadTemplate} className="p-0 h-auto">
                    <FileDown className="mr-2 h-4 w-4"/>Descargar Plantilla
                </Button>
            </div>
            <div className="p-8 border-2 border-dashed rounded-lg text-center cursor-pointer hover:border-primary/50">
                <p>Arrastre y suelte un archivo .xlsx aquí, o haga clic para seleccionar.</p>
            </div>
            <Button className="w-full" disabled><CheckCircle className="mr-2 h-4 w-4"/> Importar Clientes</Button>
        </div>
    );
};

export default function ClientsV2MockupPage() {
    const [selectedClient, setSelectedClient] = useState<any | null>(null);

    return (
        <div className="space-y-8 p-4 md:p-8">
            <div className="text-center max-w-4xl mx-auto">
                <h1 className="text-3xl font-headline font-bold">Simulación: Nueva Gestión de Clientes</h1>
                <p className="text-muted-foreground mt-2">
                    Esta es una propuesta visual para la nueva sección de clientes, incluyendo la vista de edición detallada y el importador. Nada aquí es funcional.
                </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                
                {/* Vista Principal de Clientes */}
                <Card className="col-span-1 md:col-span-2 lg:col-span-3 xl:col-span-4">
                    <CardHeader>
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div>
                                <CardTitle>Catálogo de Clientes</CardTitle>
                                <CardDescription>Gestione los datos y condiciones de sus clientes.</CardDescription>
                            </div>
                            <div className="flex gap-2">
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button variant="outline"><FileUp className="mr-2 h-4 w-4" /> Importar</Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Importar Clientes desde Excel</DialogTitle>
                                            <DialogDescription>Suba un archivo .xlsx para añadir nuevos clientes en lote.</DialogDescription>
                                        </DialogHeader>
                                        <ClientImporter />
                                    </DialogContent>
                                </Dialog>
                                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Añadir Cliente
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nombre de Fantasía</TableHead>
                                    <TableHead className="hidden md:table-cell">Razón Social</TableHead>
                                    <TableHead className="hidden lg:table-cell">CUIT</TableHead>
                                    <TableHead>Condiciones</TableHead>
                                    <TableHead><span className="sr-only">Acciones</span></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {mockClients.map((client) => (
                                    <TableRow key={client.id} className={selectedClient?.id === client.id ? "bg-muted hover:bg-muted" : ""}>
                                        <TableCell className="font-medium">
                                            <button onClick={() => setSelectedClient(client)} className="hover:underline text-primary text-left">
                                                {client.tradeName}
                                            </button>
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell text-muted-foreground">{client.businessName}</TableCell>
                                        <TableCell className="hidden lg:table-cell text-muted-foreground">{client.cuit}</TableCell>
                                        <TableCell>
                                            <Badge variant="secondary">{client.conditions} definida(s)</Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild><Button size="icon" variant="ghost"><MoreHorizontal /></Button></DropdownMenuTrigger>
                                                <DropdownMenuContent>
                                                    <DropdownMenuItem>
                                                        <Edit className="mr-2 h-4 w-4" /> Editar Condiciones de Tarea
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem className="text-red-600">
                                                        <Trash2 className="mr-2 h-4 w-4" /> Eliminar Cliente
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
                
                {/* Vista de Detalles del Cliente Seleccionado */}
                {selectedClient && <ClientDetailView client={selectedClient} onClose={() => setSelectedClient(null)} />}

            </div>
        </div>
    );
}

    
// src/app/dashboard/admin/clients/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, MoreHorizontal, ClipboardList, Trash2, Edit, Loader2, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ClientForm, ClientWithId } from '@/components/client-form';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, deleteDoc, doc } from 'firebase/firestore';

export default function ClientsPage() {
    const [clients, setClients] = useState<ClientWithId[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingClient, setEditingClient] = useState<ClientWithId | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        setIsLoading(true);
        const unsubscribe = onSnapshot(collection(db, 'clients'), (snapshot) => {
            const firestoreClients = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ClientWithId))
                .sort((a, b) => a.name.localeCompare(b.name));
            setClients(firestoreClients);
            setIsLoading(false);
        }, (error) => {
            console.error("Failed to listen to client updates:", error);
            toast({
                title: "Error de Conexión",
                description: "No se pudieron cargar los clientes en tiempo real.",
                variant: "destructive",
            });
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [toast]);

    const handleEdit = (client: ClientWithId) => {
        setEditingClient(client);
        setIsDialogOpen(true);
    };
    
    const handleAddNew = () => {
        setEditingClient(null);
        setIsDialogOpen(true);
    }
    
    const handleDelete = async (clientId: string, clientName: string) => {
        try {
            await deleteDoc(doc(db, 'clients', clientId));
            toast({
                title: (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold">Cliente Eliminado</span>
                    </div>
                ),
                description: `El cliente ${clientName} ha sido eliminado del catálogo.`,
            });
        } catch (error) {
            console.error("Error deleting client:", error);
            toast({ title: "Error", description: "No se pudo eliminar el cliente.", variant: "destructive" });
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold">Catálogo de Clientes</h1>
                    <p className="text-muted-foreground">Gestione los clientes y sus condiciones de trabajo específicas.</p>
                </div>
                <Button onClick={handleAddNew} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Añadir Nuevo Cliente
                </Button>
            </div>

            <Card>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Nombre del Cliente</TableHead>
                                <TableHead>Condiciones Definidas</TableHead>
                                <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow><TableCell colSpan={3} className="h-24 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto" /> Cargando clientes...</TableCell></TableRow>
                            ) : clients.length > 0 ? (
                                clients.map((client) => (
                                    <TableRow key={client.id}>
                                        <TableCell className="font-medium">{client.name}</TableCell>
                                        <TableCell>
                                            {client.specifications && client.specifications.length > 0 ? (
                                                <Badge variant="outline" className="border-blue-500 text-blue-600 flex items-center gap-2 w-fit">
                                                    <ClipboardList className="h-4 w-4" />
                                                    {client.specifications.length} {client.specifications.length === 1 ? 'condición' : 'condiciones'}
                                                </Badge>
                                            ) : (
                                                <span className="text-muted-foreground">Ninguna</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                             <AlertDialog>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button aria-haspopup="true" size="icon" variant="ghost">
                                                            <MoreHorizontal className="h-4 w-4" />
                                                            <span className="sr-only">Toggle menu</span>
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                                                        <DropdownMenuItem onClick={() => handleEdit(client)}>
                                                            <Edit className="mr-2 h-4 w-4" />
                                                            Editar
                                                        </DropdownMenuItem>
                                                        <AlertDialogTrigger asChild>
                                                            <DropdownMenuItem className="text-red-600 focus:text-red-600 focus:bg-red-50" onSelect={(e) => e.preventDefault()}>
                                                                <Trash2 className="mr-2 h-4 w-4" />
                                                                Eliminar
                                                            </DropdownMenuItem>
                                                        </AlertDialogTrigger>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                                 <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>¿Está seguro de eliminar a {client.name}?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            Esta acción no se puede deshacer. Se eliminará permanentemente el cliente y todas sus condiciones asociadas.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDelete(client.id, client.name)} className="bg-destructive hover:bg-destructive/90">Sí, eliminar</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={3} className="h-24 text-center">
                                        No hay clientes en el catálogo. ¡Añada el primero para comenzar!
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{editingClient ? 'Editar Cliente' : 'Añadir Nuevo Cliente'}</DialogTitle>
                        <DialogDescription>
                            {editingClient ? `Modifique los datos de ${editingClient.name}.` : 'Complete los datos del nuevo cliente y sus condiciones de trabajo.'}
                        </DialogDescription>
                    </DialogHeader>
                    <ClientForm initialData={editingClient} onFormSubmit={() => setIsDialogOpen(false)} />
                </DialogContent>
            </Dialog>
        </div>
    );
}

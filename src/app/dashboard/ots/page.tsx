'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, MoreHorizontal } from "lucide-react";
import { OtForm } from "@/components/ot-form";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

interface OT {
  id: string;
  type: string;
  power: string;
  rpm: string;
  tension: string;
  status: string;
}

export default function OTsPage() {
  const [ots, setOts] = useState<OT[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);

  const addOt = (newOt: Omit<OT, 'status' | 'id'>) => {
    const newId = `OT-${(ots.length + 1).toString().padStart(3, '0')}`;
    setOts(prevOts => [...prevOts, { ...newOt, id: newId, status: 'Ingresado' }]);
    setDialogOpen(false); // Close dialog after submission
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-headline font-bold">Órdenes de Trabajo</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">
              <PlusCircle className="mr-2 h-4 w-4" />
              Crear Nueva OT
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[625px]">
            <DialogHeader>
              <DialogTitle className="font-headline">Crear Orden de Trabajo</DialogTitle>
              <DialogDescription>
                Complete los detalles de la nueva orden de trabajo.
              </DialogDescription>
            </DialogHeader>
            <OtForm onSubmit={addOt} />
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>OT Nº</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Especificaciones</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ots.length > 0 ? (
                ots.map((ot) => (
                  <TableRow key={ot.id}>
                    <TableCell className="font-medium">{ot.id}</TableCell>
                    <TableCell>{ot.type}</TableCell>
                    <TableCell>{ot.power} / {ot.rpm} RPM / {ot.tension}</TableCell>
                    <TableCell><Badge variant={ot.status === 'Finalizado' ? 'default' : 'outline'} className={ot.status === 'Finalizado' ? 'bg-green-600 text-white' : ''}>{ot.status}</Badge></TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button aria-haspopup="true" size="icon" variant="ghost">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Toggle menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                          <DropdownMenuItem>Ver Detalles</DropdownMenuItem>
                          <DropdownMenuItem>Asignar Tareas</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    No hay órdenes de trabajo cargadas.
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

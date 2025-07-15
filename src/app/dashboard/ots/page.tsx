import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle } from "lucide-react";
import { OtForm } from "@/components/ot-form";
import { Badge } from "@/components/ui/badge";

const ots = [
  { id: "OT-001", type: "Motor", power: "50 HP", rpm: "1500", tension: "380V", status: "Bobinado" },
  { id: "OT-002", type: "Bomba", power: "20 HP", rpm: "3000", tension: "220V", status: "Armado" },
  { id: "OT-003", type: "Reductor", power: "10 HP", rpm: "750", tension: "380V", status: "Finalizado" },
];

export default function OTsPage() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-headline font-bold">Órdenes de Trabajo</h1>
        <Dialog>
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
            <OtForm />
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
              {ots.map((ot) => (
                <TableRow key={ot.id}>
                  <TableCell className="font-medium">{ot.id}</TableCell>
                  <TableCell>{ot.type}</TableCell>
                  <TableCell>{ot.power} / {ot.rpm} RPM / {ot.tension}</TableCell>
                  <TableCell><Badge variant={ot.status === 'Finalizado' ? 'default' : 'outline'}  className={ot.status === 'Finalizado' ? 'bg-green-600 text-white' : ''}>{ot.status}</Badge></TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm">Ver Detalles</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

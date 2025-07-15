import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Bolt, CheckCircle, Clock, Users, AlertTriangle } from "lucide-react";

const stats = [
  { title: "OTs en Progreso", value: "12", icon: Bolt, color: "text-blue-500" },
  { title: "Tareas Completadas Hoy", value: "8", icon: CheckCircle, color: "text-green-500" },
  { title: "Usuarios Activos", value: "5", icon: Users, color: "text-purple-500" },
  { title: "Alertas de Tiempo", value: "2", icon: AlertTriangle, color: "text-orange-500" },
];

const recentOTs = [
  { id: "OT-001", type: "Motor", power: "50 HP", rpm: "1500", status: "Bobinado", user: "J. Perez" },
  { id: "OT-002", type: "Bomba", power: "20 HP", rpm: "3000", status: "Armado", user: "M. Gomez" },
  { id: "OT-003", type: "Reductor", power: "10 HP", rpm: "750", status: "Pintura", user: "C. Luna" },
  { id: "OT-004", type: "Motor", power: "100 HP", rpm: "1500", status: "Pendiente", user: "N/A" },
  { id: "OT-005", type: "Motor", power: "75 HP", rpm: "3000", status: "Finalizado", user: "A. Funes" },
];

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-headline font-bold">Panel de Administrador</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Órdenes de Trabajo Recientes</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>OT Nº</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Potencia/RPM</TableHead>
                <TableHead>Estado Actual</TableHead>
                <TableHead>Asignado a</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentOTs.map((ot) => (
                <TableRow key={ot.id}>
                  <TableCell className="font-medium">{ot.id}</TableCell>
                  <TableCell>{ot.type}</TableCell>
                  <TableCell>{ot.power} / {ot.rpm}</TableCell>
                  <TableCell>
                    <Badge variant={ot.status === 'Finalizado' ? 'default' : ot.status === 'Pendiente' ? 'secondary' : 'outline'} className={ot.status === 'Finalizado' ? 'bg-green-600 text-white' : ''}>
                      {ot.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{ot.user}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// src/app/dashboard/almacen/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL
'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, AlertTriangle, TrendingUp, TrendingDown, Clock } from 'lucide-react';
import Link from 'next/link';

// Placeholder icons for each category
import { RodamientoIcon } from '@/components/icons/rodamientos-icon'; 
import { RetenesIcon } from '@/components/icons/retenes-icon';
import { AlambreIcon } from '@/components/icons/alambre-icon';

const mockAlmacenData = [
  {
    title: "Rodamientos",
    icon: RodamientoIcon,
    href: "/dashboard/almacen/rodamientos",
    stats: {
      repedido: 5,
      lastUpdate: "Ayer",
      mostUsed: "6203-2RS C3 SKF",
      leastUsed: "6001-ZZ NR"
    }
  },
  {
    title: "Retenes",
    icon: RetenesIcon,
    href: "/dashboard/almacen/retenes",
    stats: {
      repedido: 2,
      lastUpdate: "Hoy",
      mostUsed: "25x47x7",
      leastUsed: "12x22x5"
    }
  },
  {
    title: "Alambre de Cobre",
    icon: AlambreIcon,
    href: "/dashboard/almacen/alambres",
    stats: {
      repedido: 1,
      lastUpdate: "Hace 3 días",
      mostUsed: "Ø 0.80mm",
      leastUsed: "Ø 1.20mm"
    }
  }
];

export default function AlmacenDashboardPage() {
  return (
    <div className="p-4 md:p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-headline font-bold">Dashboard de Almacén</h1>
        <p className="text-muted-foreground">
          Vista general del estado del inventario, alertas y estadísticas de consumo.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {mockAlmacenData.map((almacen) => {
          const Icon = almacen.icon;
          return (
            <Card key={almacen.title} className="flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-3 text-xl">
                    <Icon className="h-6 w-6 text-primary" />
                    {almacen.title}
                  </CardTitle>
                   <Link href={almacen.href}>
                    <Button variant="ghost" size="icon">
                        <ArrowRight className="h-5 w-5" />
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 flex-grow">
                 <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-6 w-6" />
                    <div>
                      <p className="font-bold">{almacen.stats.repedido} Ítems en Punto de Repedido</p>
                      <p className="text-xs">Requieren atención inmediata.</p>
                    </div>
                  </div>
                </div>

                <div className="text-sm text-muted-foreground space-y-2 pt-2">
                   <div className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-green-600" />
                        <span><span className="font-semibold">Más Usado:</span> {almacen.stats.mostUsed}</span>
                   </div>
                   <div className="flex items-center gap-2">
                        <TrendingDown className="h-4 w-4 text-red-600" />
                        <span><span className="font-semibold">Menos Usado:</span> {almacen.stats.leastUsed}</span>
                   </div>
                   <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span>Último reabastecimiento: {almacen.stats.lastUpdate}</span>
                   </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
       <div className="text-center text-muted-foreground pt-8">
        <p className="font-semibold">Esta es una simulación visual.</p>
        <p className="text-sm">La funcionalidad de conexión a datos y filtros se implementará en la Fase 2.</p>
      </div>
    </div>
  );
}

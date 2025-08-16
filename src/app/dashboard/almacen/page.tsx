// src/app/dashboard/almacen/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, AlertTriangle, TrendingUp, TrendingDown, Clock, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { SpoolIcon } from '@/components/icons/spool-icon';
import { CircleDotDashed, Torus } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where, getCountFromServer, Timestamp } from 'firebase/firestore';
import type { Rodamiento, Reten, Alambre } from '@/lib/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';


interface AlmacenStat {
    repedido: number;
    lastUpdate: string;
    totalItems: number;
    // mostUsed: string; // Future implementation
    // leastUsed: string; // Future implementation
}

export default function AlmacenDashboardPage() {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState<Record<string, AlmacenStat>>({
        rodamientos: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        retenes: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        alambres: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
    });

    useEffect(() => {
        const collections = {
            rodamientos: collection(db, 'almacen_rodamientos') as any,
            retenes: collection(db, 'almacen_retenes') as any,
            alambres: collection(db, 'almacen_alambres') as any,
        };

        const unsubs: (() => void)[] = [];
        setLoading(true);

        const fetchStats = async () => {
            const newStats: Record<string, AlmacenStat> = { rodamientos: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 }, retenes: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 }, alambres: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 } };

            for (const key in collections) {
                const coll = collections[key as keyof typeof collections];
                
                const qRepedido = query(coll, where('cantidad', '<=', 0)); // For now, let's consider 0 or less as reorder point
                const repedidoSnap = await getCountFromServer(qRepedido);

                const unsub = onSnapshot(coll, (snapshot) => {
                    const items = snapshot.docs.map(doc => doc.data() as Rodamiento | Reten | Alambre);
                    let latestUpdate: Timestamp | null = null;
                    let repedidoCount = 0;

                    items.forEach(item => {
                        if (item.cantidad <= item.stockMinimo) {
                            repedidoCount++;
                        }
                        if (!latestUpdate || item.ultimaActualizacion.seconds > latestUpdate.seconds) {
                            latestUpdate = item.ultimaActualizacion;
                        }
                    });
                    
                    setStats(prev => ({
                        ...prev,
                        [key]: {
                            ...prev[key],
                            repedido: repedidoCount,
                            totalItems: items.length,
                            lastUpdate: latestUpdate ? format(latestUpdate.toDate(), "dd/MM/yyyy", { locale: es }) : 'Nunca'
                        }
                    }));
                });
                unsubs.push(unsub);
            }
            setLoading(false);
        }

        fetchStats();
        
        return () => unsubs.forEach(unsub => unsub());

    }, []);

    const almacenData = [
      { title: "Rodamientos", icon: CircleDotDashed, href: "/dashboard/almacen/rodamientos", stats: stats.rodamientos },
      { title: "Retenes", icon: Torus, href: "/dashboard/almacen/retenes", stats: stats.retenes },
      { title: "Alambre de Cobre", icon: SpoolIcon, href: "/dashboard/almacen/alambres", stats: stats.alambres }
    ];


  return (
    <div className="p-4 md:p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-headline font-bold">Dashboard de Almacén</h1>
        <p className="text-muted-foreground">
          Vista general del estado del inventario, alertas y estadísticas de consumo.
        </p>
      </div>
      
      {loading ? (
           <div className="flex justify-center items-center h-64">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
           </div>
      ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {almacenData.map((almacen) => {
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
                     <div className={`p-3 rounded-lg border ${almacen.stats.repedido > 0 ? 'bg-destructive/10 border-destructive/20 text-destructive' : 'bg-green-100/60 border-green-200 text-green-800'}`}>
                      <div className="flex items-center gap-3">
                        <AlertTriangle className="h-6 w-6" />
                        <div>
                          <p className="font-bold">{almacen.stats.repedido} Ítem(s) en Punto de Repedido</p>
                          <p className="text-xs">{almacen.stats.repedido > 0 ? 'Requieren atención inmediata.' : 'Stock saludable.'}</p>
                        </div>
                      </div>
                    </div>

                    <div className="text-sm text-muted-foreground space-y-2 pt-2">
                       <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            <span>Última actualización: {almacen.stats.lastUpdate}</span>
                       </div>
                    </div>
                  </CardContent>
                   <CardFooter className="text-sm text-muted-foreground">
                    <p>{almacen.stats.totalItems} tipos de ítems en catálogo.</p>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
      )}
    </div>
  );
}

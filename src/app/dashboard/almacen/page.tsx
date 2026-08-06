// src/app/dashboard/almacen/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, AlertTriangle, Loader2, Clock, Dice6, LoaderPinwheel, Fan, Shell, Cable as CableIcon, ZapOff, SmartphoneCharging, History, AudioWaveform, Voicemail, LayoutDashboard, LibraryBig, Combine } from 'lucide-react';
import Link from 'next/link';
import { SpoolIcon } from '@/components/icons/spool-icon';
import { CircleDotDashed, Torus } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, Timestamp } from 'firebase/firestore';
import type { Rodamiento, Reten, Alambre, Condensador, Aislante, Bornera, Sello, Ventilador, Impulsor, Cable, Espagueti, Terminal, ArticuloVario, StockItem } from '@/lib/types';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { getMaterialAuditReport } from '@/lib/firestore';


interface AlmacenStat {
    repedido: number;
    lastUpdate: string;
    totalItems: number;
}

export default function AlmacenDashboardPage() {
    const [loading, setLoading] = useState(true);
    const [pendingAlambre, setPendingAlambre] = useState(0);
    const [pendingAislante, setPendingAislante] = useState(0);
    const [stats, setStats] = useState<Record<string, AlmacenStat>>({
        rodamientos: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        retenes: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        alambres: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        condensadores: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        aislantes: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        espaguetis: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        terminales: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        borneras: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        sellos: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        ventiladores: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        impulsores: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        cables: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        varios: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
        complementos: { repedido: 0, lastUpdate: 'Nunca', totalItems: 0 },
    });

    useEffect(() => {
        getMaterialAuditReport().then(report => {
            if (report) {
                setPendingAlambre(report.filter(r => !r.tieneAlambre).length);
                setPendingAislante(report.filter(r => !r.tieneAislante).length);
            }
        }).catch(err => console.error("Error loading audit count:", err));
    }, []);

    useEffect(() => {
        const collections: { [key: string]: string } = {
            rodamientos: 'almacen_rodamientos',
            retenes: 'almacen_retenes',
            alambres: 'almacen_alambres',
            condensadores: 'almacen_condensadores',
            aislantes: 'almacen_aislantes',
            espaguetis: 'almacen_espaguetis',
            terminales: 'almacen_terminales',
            borneras: 'almacen_borneras',
            sellos: 'almacen_sellos',
            ventiladores: 'almacen_ventiladores',
            impulsores: 'almacen_impulsores',
            cables: 'almacen_cables',
            varios: 'almacen_varios',
            complementos: 'almacen_complementos',
        };

        const unsubs: (() => void)[] = [];
        setLoading(true);

        const setupListeners = () => {
            Object.keys(collections).forEach(key => {
                const collectionName = collections[key as keyof typeof collections];
                const collRef = collection(db, collectionName);

                const unsub = onSnapshot(collRef, (snapshot) => {
                    const items = snapshot.docs.map(doc => doc.data() as StockItem);
                    let latestUpdate: Timestamp | null = null;
                    let repedidoCount = 0;

                    items.forEach(item => {
                        if (item.cantidad <= item.stockMinimo) {
                            repedidoCount++;
                        }
                        if (item.ultimaActualizacion && (!latestUpdate || item.ultimaActualizacion.seconds > latestUpdate.seconds)) {
                            latestUpdate = item.ultimaActualizacion;
                        }
                    });
                    
                    setStats(prev => ({
                        ...prev,
                        [key]: {
                            repedido: repedidoCount,
                            totalItems: items.length,
                            lastUpdate: latestUpdate ? format(latestUpdate.toDate(), "dd/MM/yyyy", { locale: es }) : 'Nunca'
                        }
                    }));
                }, (error) => {
                    console.error(`Error fetching ${key}:`, error);
                });

                unsubs.push(unsub);
            });
            setLoading(false);
        };

        setupListeners();
        
        return () => unsubs.forEach(unsub => unsub());

    }, []);

    const almacenData = [
      { title: "Rodamientos", icon: CircleDotDashed, href: "/dashboard/almacen/rodamientos", stats: stats.rodamientos, historyLink: "/dashboard/almacen/rodamientos/history" },
      { title: "Retenes", icon: Torus, href: "/dashboard/almacen/retenes", stats: stats.retenes, historyLink: "/dashboard/almacen/retenes/history" },
      { title: "Alambre de Cobre", icon: SpoolIcon, href: "/dashboard/almacen/alambres", stats: stats.alambres, historyLink: "/dashboard/almacen/alambres/history", pendingAudit: pendingAlambre },
      { title: "Condensadores", icon: SmartphoneCharging, href: "/dashboard/almacen/condensadores", stats: stats.condensadores, historyLink: "/dashboard/almacen/condensadores/history" },
      { title: "Aislantes", icon: ZapOff, href: "/dashboard/almacen/aislantes", stats: stats.aislantes, historyLink: "/dashboard/almacen/aislantes/history", pendingAudit: pendingAislante },
      { title: "Espaguetis", icon: AudioWaveform, href: "/dashboard/almacen/espaguetis", stats: stats.espaguetis, historyLink: "/dashboard/almacen/espaguetis/history" },
      { title: "Terminales", icon: Voicemail, href: "/dashboard/almacen/terminales", stats: stats.terminales, historyLink: "/dashboard/almacen/terminales/history" },
      { title: "Borneras", icon: Dice6, href: "/dashboard/almacen/borneras", stats: stats.borneras, historyLink: "/dashboard/almacen/borneras/history" },
      { title: "Sellos", icon: Shell, href: "/dashboard/almacen/sellos", stats: stats.sellos, historyLink: "/dashboard/almacen/sellos/history" },
      { title: "Ventiladores", icon: Fan, href: "/dashboard/almacen/ventiladores", stats: stats.ventiladores, historyLink: "/dashboard/almacen/ventiladores/history" },
      { title: "Impulsores", icon: LoaderPinwheel, href: "/dashboard/almacen/impulsores", stats: stats.impulsores, historyLink: "/dashboard/almacen/impulsores/history" },
      { title: "Cables", icon: CableIcon, href: "/dashboard/almacen/cables", stats: stats.cables, historyLink: "/dashboard/almacen/cables/history" },
      { title: "Varios", icon: LibraryBig, href: "/dashboard/almacen/varios", stats: stats.varios, historyLink: "/dashboard/almacen/varios/history" },
      { title: "Complementos", icon: Combine, href: "/dashboard/almacen/complementos", stats: stats.complementos, historyLink: "/dashboard/almacen/complementos/history" },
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
                    <div className="flex flex-col flex-grow hover:bg-muted/50 transition-colors rounded-lg">
                        <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-3 text-xl">
                            <Icon className="h-6 w-6 text-primary" />
                            {almacen.title}
                            </CardTitle>
                            <Button asChild variant="ghost" size="icon">
                                <Link href={almacen.href}>
                                <ArrowRight className="h-5 w-5" />
                                </Link>
                            </Button>
                        </div>
                        </CardHeader>
                        <CardContent className="space-y-4 flex-grow">
                        <div className={`p-3 rounded-lg border ${almacen.stats.repedido > 0 ? 'bg-destructive/10 border-destructive/20 text-destructive' : 'bg-green-100/60 border-green-200 text-green-800'}`}>
                            <div className="flex items-center gap-3">
                            <AlertTriangle className="h-6 w-6" />
                            <div>
                                <p className="font-bold">{almacen.stats.repedido > 0 ? `${almacen.stats.repedido} Ítem(s) en Punto de Repedido` : 'Stock Saludable'}</p>
                                <p className="text-xs">{almacen.stats.repedido > 0 ? 'Requieren atención inmediata.' : `Total de ${almacen.stats.totalItems} ítems en catálogo.`}</p>
                            </div>
                            </div>
                        </div>

                        {(almacen as any).pendingAudit !== undefined && (almacen as any).pendingAudit > 0 && (
                            <Link href="/dashboard/almacen/auditoria" className="block p-3 rounded-lg border bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100/80 transition-colors animate-in fade-in-0 slide-in-from-top-1 duration-200">
                                <div className="flex items-center gap-3">
                                    <AlertTriangle className="h-6 w-6 text-amber-600 animate-pulse shrink-0" />
                                    <div>
                                        <p className="font-bold text-xs sm:text-sm">{(almacen as any).pendingAudit} OTs con carga pendiente</p>
                                        <p className="text-[11px] text-amber-700 hover:underline">Click para regularizar insumos</p>
                                    </div>
                                </div>
                            </Link>
                        )}
                        <div className="grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1 pt-2 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            <span>Última actualización: {almacen.stats.lastUpdate}</span>
                            {almacen.historyLink && (
                                <>
                                <History className="h-4 w-4" />
                                 <Link href={almacen.historyLink} className="hover:underline text-primary">Ver historial completo</Link>
                                </>
                            )}
                        </div>
                        </CardContent>
                        <CardFooter className="text-sm text-muted-foreground">
                        <p>{almacen.stats.totalItems > 0 ? `${almacen.stats.totalItems} tipos de ítems en catálogo.` : 'Sin ítems en catálogo.'}</p>
                        </CardFooter>
                    </div>
                </Card>
              );
            })}
          </div>
      )}
    </div>
  );
}

// src/app/dashboard/almacen/auditoria/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
    CheckCircle2, 
    XCircle, 
    Zap, 
    EyeOff, 
    Loader2, 
    ArrowLeft, 
    Sparkles, 
    Warehouse 
} from "lucide-react";
import Link from 'next/link';
import { getMaterialAuditReport, clearOtAudit } from '@/lib/firestore';
import { db } from '@/lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import type { Alambre, Aislante } from '@/lib/types';
import { RegistrarConsumoDialog } from '@/components/registrar-consumo-alambre-dialog';
import { RegistrarConsumoAislanteDialog } from '@/components/registrar-consumo-aislante-dialog';

interface AuditItem {
    otId: string;
    cliente: string;
    equipo: string;
    tieneAlambre: boolean;
    tieneAislante: boolean;
}

export default function MaterialAuditPage() {
    const { toast } = useToast();
    const [loading, setLoading] = useState(true);
    const [report, setReport] = useState<AuditItem[]>([]);
    
    // Lists for consumption dialogs
    const [alambres, setAlambres] = useState<Alambre[]>([]);
    const [aislantes, setAislantes] = useState<Aislante[]>([]);

    // Dialog control states
    const [selectedOtId, setSelectedOtId] = useState<string | undefined>(undefined);
    const [isAlambreOpen, setIsAlambreOpen] = useState(false);
    const [isAislanteOpen, setIsAislanteOpen] = useState(false);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const [auditData, alambresSnap, aislantesSnap] = await Promise.all([
                getMaterialAuditReport(),
                getDocs(collection(db, 'almacen_alambres')),
                getDocs(collection(db, 'almacen_aislantes'))
            ]);

            setReport(auditData);
            setAlambres(alambresSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Alambre)));
            setAislantes(aislantesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Aislante)));
        } catch (error) {
            console.error("Error loading audit data:", error);
            toast({
                title: "Error al cargar datos",
                description: "No se pudieron recuperar los registros de auditoría.",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const handleClearAudit = async (otId: string) => {
        setActionLoading(otId);
        try {
            await clearOtAudit(otId);
            setReport(prev => prev.filter(item => item.otId !== otId));
            toast({
                title: "Auditoría Limpiada",
                description: `La OT ${otId} ha sido marcada como limpia.`,
            });
        } catch (error) {
            console.error("Error clearing audit:", error);
            toast({
                title: "Error",
                description: "No se pudo limpiar la alerta de la OT.",
                variant: "destructive"
            });
        } finally {
            setActionLoading(null);
        }
    };

    const handleOpenAlambre = (otId: string) => {
        setSelectedOtId(otId);
        setIsAlambreOpen(true);
    };

    const handleOpenAislante = (otId: string) => {
        setSelectedOtId(otId);
        setIsAislanteOpen(true);
    };

    // Callback when either dialog completes registration
    const handleDialogChange = (open: boolean) => {
        if (!open) {
            loadData(); // reload stats and list
        }
    };

    return (
        <div className="p-4 md:p-8 space-y-8 max-w-7xl mx-auto">
            {/* Navigation Header */}
            <div className="flex items-center justify-between">
                <Button variant="ghost" asChild className="gap-2 text-muted-foreground hover:text-primary">
                    <Link href="/dashboard/almacen">
                        <ArrowLeft className="h-4 w-4" />
                        Volver al Almacén
                    </Link>
                </Button>
                <Badge variant="outline" className="px-3 py-1 font-semibold text-primary border-primary/20 bg-primary/5 gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" /> Auditoría Activa
                </Badge>
            </div>

            {/* Title Section */}
            <div className="space-y-2">
                <div className="flex items-center gap-3">
                    <div className="bg-primary p-2.5 rounded-xl text-white shadow-md">
                        <Warehouse className="h-6 w-6" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-headline font-bold">Auditoría de Insumos Críticos</h1>
                        <p className="text-muted-foreground">
                            Control de OTs 2026+ con tareas de Bobinado/Cortado sin consumo registrado.
                        </p>
                    </div>
                </div>
            </div>

            {/* Audit Status Card */}
            <Card className="border-none shadow-md">
                <CardHeader>
                    <CardTitle className="text-xl">Inconsistencias Detectadas</CardTitle>
                    <CardDescription>
                        Revise y complete el registro de materiales o limpie la advertencia si no llevó insumos.
                    </CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="h-60 flex flex-col items-center justify-center gap-3">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                            <p className="text-sm text-muted-foreground">Analizando base de datos...</p>
                        </div>
                    ) : report.length > 0 ? (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-muted/40">
                                        <TableHead className="w-[140px] font-bold">OT</TableHead>
                                        <TableHead className="min-w-[150px] font-bold">Cliente</TableHead>
                                        <TableHead className="font-bold">Especificaciones / Equipo</TableHead>
                                        <TableHead className="w-[150px] text-center font-bold">Alambre de Cobre</TableHead>
                                        <TableHead className="w-[150px] text-center font-bold">Aislante</TableHead>
                                        <TableHead className="w-[300px] text-right font-bold">Acciones de Regularización</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {report.map((item) => (
                                        <TableRow key={item.otId} className="hover:bg-muted/30 transition-colors">
                                            <TableCell className="font-mono font-bold text-primary">{item.otId}</TableCell>
                                            <TableCell className="font-semibold">{item.cliente}</TableCell>
                                            <TableCell className="text-sm text-muted-foreground">{item.equipo}</TableCell>
                                            
                                            {/* Wire status */}
                                            <TableCell className="text-center">
                                                {item.tieneAlambre ? (
                                                    <div className="inline-flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full text-xs font-bold border border-emerald-200">
                                                        <CheckCircle2 className="h-3.5 w-3.5" /> Cargado
                                                    </div>
                                                ) : (
                                                    <div className="inline-flex items-center gap-1 text-destructive bg-destructive/10 px-2.5 py-1 rounded-full text-xs font-bold border border-destructive/20">
                                                        <XCircle className="h-3.5 w-3.5" /> Sin Cargar
                                                    </div>
                                                )}
                                            </TableCell>

                                            {/* Insulator status */}
                                            <TableCell className="text-center">
                                                {item.tieneAislante ? (
                                                    <div className="inline-flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full text-xs font-bold border border-emerald-200">
                                                        <CheckCircle2 className="h-3.5 w-3.5" /> Cargado
                                                    </div>
                                                ) : (
                                                    <div className="inline-flex items-center gap-1 text-destructive bg-destructive/10 px-2.5 py-1 rounded-full text-xs font-bold border border-destructive/20">
                                                        <XCircle className="h-3.5 w-3.5" /> Sin Cargar
                                                    </div>
                                                )}
                                            </TableCell>

                                            {/* Actions */}
                                            <TableCell className="text-right">
                                                <div className="flex justify-end items-center gap-2">
                                                    {!item.tieneAlambre && (
                                                        <Button 
                                                            size="sm" 
                                                            variant="outline" 
                                                            onClick={() => handleOpenAlambre(item.otId)}
                                                            className="h-8 text-xs font-bold hover:bg-primary/5"
                                                        >
                                                            Cargar Alambre
                                                        </Button>
                                                    )}
                                                    {!item.tieneAislante && (
                                                        <Button 
                                                            size="sm" 
                                                            variant="outline" 
                                                            onClick={() => handleOpenAislante(item.otId)}
                                                            className="h-8 text-xs font-bold hover:bg-primary/5"
                                                        >
                                                            Cargar Aislante
                                                        </Button>
                                                    )}
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => handleClearAudit(item.otId)}
                                                        disabled={actionLoading === item.otId}
                                                        className="h-8 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 font-bold gap-1"
                                                    >
                                                        {actionLoading === item.otId ? (
                                                            <Loader2 className="h-3 w-3 animate-spin" />
                                                        ) : (
                                                            <EyeOff className="h-3.5 w-3.5" />
                                                        )}
                                                        Ignorar
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    ) : (
                        <div className="text-center py-12 px-4 space-y-3">
                            <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
                            <h3 className="text-lg font-bold">¡Auditoría al día!</h3>
                            <p className="text-muted-foreground max-w-md mx-auto text-sm">
                                Todas las OTs del periodo cuentan con el registro correcto de materiales.
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Consumption Dialogs */}
            {selectedOtId && (
                <>
                    <RegistrarConsumoDialog
                        isOpen={isAlambreOpen}
                        onOpenChange={(open) => {
                            setIsAlambreOpen(open);
                            handleDialogChange(open);
                        }}
                        alambres={alambres}
                        defaultOtId={selectedOtId}
                    />

                    <RegistrarConsumoAislanteDialog
                        isOpen={isAislanteOpen}
                        onOpenChange={(open) => {
                            setIsAislanteOpen(open);
                            handleDialogChange(open);
                        }}
                        aislantes={aislantes}
                        defaultOtId={selectedOtId}
                    />
                </>
            )}
        </div>
    );
}

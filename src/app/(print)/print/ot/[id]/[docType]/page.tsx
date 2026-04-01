// src/app/(print)/print/ot/[id]/[docType]/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import type { OT, AppSettings } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import { 
    InspectionSheet, 
    GeneratorSheet, 
    WeldingSheet, 
    WindingVoucher, 
    MachiningVoucher,
    EntryReceipt 
} from '@/components/print-templates';
import { getAppSettings } from '@/lib/firestore';

export default function PrintRouterPage({ params }: { params: { id: string, docType: string } }) {
    const [ot, setOt] = useState<OT | null>(null);
    const [settings, setSettings] = useState<AppSettings | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            try {
                const [otSnap, appSettings] = await Promise.all([
                    getDoc(doc(db, 'ots', params.id.toUpperCase())),
                    getAppSettings()
                ]);

                if (otSnap.exists()) {
                    setOt(otSnap.data() as OT);
                }
                setSettings(appSettings);
            } catch (error) {
                console.error("Error loading data for print:", error);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [params.id]);

    if (loading) {
        return (
            <div className="flex h-screen w-full items-center justify-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="ml-4 text-lg">Preparando documento para impresión...</p>
            </div>
        );
    }

    if (!ot) {
        return <div className="p-8 text-center text-destructive">Error: La Orden de Trabajo no pudo ser encontrada.</div>;
    }

    const renderDocument = () => {
        const type = ot.type.toLowerCase();
        
        switch (params.docType) {
            case 'recibo':
                return <EntryReceipt ot={ot} costBudget={settings?.costoRevision} costAssembly={settings?.costoArmado} />;
            
            case 'inspeccion':
                if (type === 'generador') return <GeneratorSheet ot={ot} />;
                if (type === 'maquina de soldar') return <WeldingSheet ot={ot} />;
                return <InspectionSheet ot={ot} isPump={type.includes('bomba')} />;
            
            case 'bobinado':
                return <WindingVoucher ot={ot} />;
            
            case 'mecanizado':
                return <MachiningVoucher ot={ot} />;
            
            default:
                return <div className="p-8 text-center">Tipo de documento no válido.</div>;
        }
    };

    return (
        <div className="bg-white print:p-0">
            {renderDocument()}
        </div>
    );
}


// src/app/dashboard/admin/reports/page.tsx
'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
    Calendar as CalendarIcon,
    Loader2,
    PieChart,
    Download,
    RefreshCw,
    CheckCircle,
    Timer,
    Coffee,
    Skull,
    Trophy,
    ChevronsUpDown,
    Search,
    Info,
    History,
    ExternalLink,
    Filter,
    Wrench,
    TrendingUp,
    AlertTriangle,
    ClipboardList,
    Briefcase
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { format, startOfMonth, startOfToday, endOfDay, startOfDay, setDate, lastDayOfMonth } from "date-fns";
import { es } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import { cn, formatHoursAndMinutes } from '@/lib/utils';
import { userDatabase } from '@/lib/mock-data';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where, getDocs } from 'firebase/firestore';
import { getAggregatedActivityForUser, onUserMetadataChange } from '@/lib/firestore';
import type { OT, CompletedTask, AggregatedActivity, DailyBreakdownEntry } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import Link from 'next/link';
import { availableTasks } from '@/lib/constants';

type SortableColumn = 'totalInWorkshopHours' | 'operativeTimeHours' | 'productionTimeHours' | 'internalTimeHours' | 'deadTimeHours' | 'avgPerformance' | 'productivityRatio';
type SortDirection = 'asc' | 'desc';

// Paleta Pastel para Rendimiento
const getPerformanceColor = (performance: string) => {
    switch (performance) {
        case 'Eficiente': return "bg-green-200 text-green-800 hover:bg-green-200";
        case 'Normal': return "bg-yellow-100 text-yellow-800 hover:bg-yellow-100";
        case 'Lento': return "bg-red-200 text-red-800 hover:bg-red-200";
        default: return "bg-gray-200 text-gray-600";
    }
};

const getPerformanceRatio = (idealTime: number | null, actualTime: number | null) => {
    if (actualTime === null || idealTime === null || idealTime === 0) return null;
    return actualTime / idealTime;
};

const formatCurrency = (amount: number | null) => {
    if (amount === null || isNaN(amount)) return "N/A";
    return amount.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
};

const DateRangePicker = ({ dateRange, onDateRangeChange, className }: { dateRange: DateRange | undefined, onDateRangeChange: (range: DateRange | undefined) => void, className?: string }) => (
    <Popover>
        <PopoverTrigger asChild>
            <Button
                variant={"outline"}
                className={cn("w-full sm:w-[260px] justify-start text-left font-normal bg-white", className)}
            >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateRange?.from ? (
                    dateRange.to ? (
                        <>
                            {format(dateRange.from, "dd LLL", { locale: es })} - {format(dateRange.to, "dd LLL, y", { locale: es })}
                        </>
                    ) : (
                        format(dateRange.from, "dd LLL, y", { locale: es })
                    )
                ) : (
                    <span>Rango Personalizado</span>
                )}
            </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
            <Calendar
                initialFocus
                mode="range"
                defaultMonth={dateRange?.from}
                selected={dateRange}
                onSelect={onDateRangeChange}
                numberOfMonths={2}
                locale={es}
            />
        </PopoverContent>
    </Popover>
);

const WorkdayCompositionBar = ({
    production,
    internal,
    paused,
    dead
}: {
    production: number,
    internal: number,
    paused: number,
    dead: number
}) => {
    const total = production + internal + paused + dead;
    if (total === 0) return <div className="h-2 w-full bg-muted rounded-full" />;

    const pWidth = (production / total) * 100;
    const iWidth = (internal / total) * 100;
    const paWidth = (paused / total) * 100;
    const dWidth = (dead / total) * 100;

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <div className="flex h-3 w-full rounded-full overflow-hidden bg-muted shadow-inner cursor-help border" style={{ transition: 'all 0.3s' }}>
                        <div className="bg-blue-300 h-full transition-all border-r border-white/30" style={{ width: `${pWidth}%` }} />
                        <div className="bg-purple-300 h-full transition-all border-r border-white/30" style={{ width: `${iWidth}%` }} />
                        <div className="bg-orange-200 h-full transition-all border-r border-white/30" style={{ width: `${paWidth}%` }} />
                        <div className="bg-red-200 h-full transition-all" style={{ width: `${dWidth}%` }} />
                    </div>
                </TooltipTrigger>
                <TooltipContent className="p-3 space-y-1.5" side="bottom">
                    <p className="font-bold text-xs uppercase border-b pb-1 mb-1">Distribución de Jornada</p>
                    <div className="flex items-center gap-2 text-xs"><div className="w-2.5 h-2.5 rounded-sm bg-blue-300" /><span>Producción: {formatHoursAndMinutes(production)}</span></div>
                    <div className="flex items-center gap-2 text-xs"><div className="w-2.5 h-2.5 rounded-sm bg-purple-300" /><span>Interno: {formatHoursAndMinutes(internal)}</span></div>
                    <div className="flex items-center gap-2 text-xs"><div className="w-2.5 h-2.5 rounded-sm bg-orange-200" /><span>Pausas: {formatHoursAndMinutes(paused)}</span></div>
                    <div className="flex items-center gap-2 text-xs"><div className="w-2.5 h-2.5 rounded-sm bg-red-200" /><span>Muerto: {formatHoursAndMinutes(dead)}</span></div>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
};


const MONTHS = [
    { value: '0', label: 'Enero' },
    { value: '1', label: 'Febrero' },
    { value: '2', label: 'Marzo' },
    { value: '3', label: 'Abril' },
    { value: '4', label: 'Mayo' },
    { value: '5', label: 'Junio' },
    { value: '6', label: 'Julio' },
    { value: '7', label: 'Agosto' },
    { value: '8', label: 'Septiembre' },
    { value: '9', label: 'Octubre' },
    { value: '10', label: 'Noviembre' },
    { value: '11', label: 'Diciembre' },
];

export default function ReportsPage() {
    const [allOts, setAllOts] = useState<OT[]>([]);
    const [userMetadata, setUserMetadata] = useState<Record<string, any>>({});
    const { toast } = useToast();

    // Data State
    const [kpiTasks, setKpiTasks] = useState<CompletedTask[]>([]);
    const [operatorActivityData, setOperatorActivityData] = useState<Record<string, AggregatedActivity>>({});

    // UI State
    const [reportDateRange, setReportDateRange] = useState<DateRange | undefined>(undefined);
    const [performanceFilter, setPerformanceFilter] = useState<string>('all');
    const [sortConfig, setSortConfig] = useState<{ key: SortableColumn, direction: SortDirection }>({ key: 'operativeTimeHours', direction: 'desc' });
    const [isLoading, setIsLoading] = useState(true);
    const [selectedOperatorDetail, setSelectedOperatorDetail] = useState<{ id: string, name: string, breakdown: DailyBreakdownEntry[] } | null>(null);
    const [selectedPeriod, setSelectedPeriod] = useState<string>('month_to_date');
    const [selectedMonth, setSelectedMonth] = useState<string>(new Date().getMonth().toString());
    const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());

    // Modals for KPI deep-dive
    const [isTasksModalOpen, setIsTasksModalOpen] = useState(false);
    const [isOtsModalOpen, setIsOtsModalOpen] = useState(false);
    const [isWarrantyModalOpen, setIsWarrantyModalOpen] = useState(false);

    // Initial setup
    useEffect(() => {
        const today = startOfToday();
        const firstDayOfMonth = startOfMonth(today);
        setReportDateRange({ from: firstDayOfMonth, to: today });

        const otsUnsubscribe = onSnapshot(query(collection(db, 'ots')), (snapshot) => {
            setAllOts(snapshot.docs.map(doc => doc.data() as OT));
        });

        const metadataUnsub = onUserMetadataChange((metadata) => {
            setUserMetadata(metadata);
        });

        return () => {
            otsUnsubscribe();
            metadataUnsub();
        };
    }, []);

    const activeOperators = useMemo(() => {
        return userDatabase.users.filter(user => {
            if (user.role !== 'Operario') return false;
            const meta = userMetadata[user.id];
            if (meta?.visibleEnTotem !== undefined) return meta.visibleEnTotem;
            return user.visibleEnTotem ?? false;
        });
    }, [userMetadata]);

    const fetchData = useCallback(async () => {
        if (!reportDateRange?.from) return;
        setIsLoading(true);

        const from = startOfDay(reportDateRange.from);
        const to = endOfDay(reportDateRange.to || reportDateRange.from);

        try {
            const tasksQuery = query(collection(db, 'tasks'),
                where('completionTimestamp', '>=', from.getTime()),
                where('completionTimestamp', '<=', to.getTime()),
                where('status', '==', 'Finalizada')
            );
            const tasksSnap = await getDocs(tasksQuery);
            const finalizedTasks = tasksSnap.docs.map(doc => doc.data() as CompletedTask);
            setKpiTasks(finalizedTasks);

            const activityPromises = activeOperators.map(op => getAggregatedActivityForUser(op.id, { from, to }));
            const activityResults = await Promise.all(activityPromises);

            const activityMap: Record<string, AggregatedActivity> = {};
            activityResults.forEach((res, index) => {
                activityMap[activeOperators[index].id] = res;
            });
            setOperatorActivityData(activityMap);

        } catch (error) {
            console.error("Error loading reports data:", error);
            toast({ title: "Error", description: "No se pudieron cargar los datos del reporte.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [reportDateRange, activeOperators, toast]);

    useEffect(() => {
        if (reportDateRange?.from && activeOperators.length > 0) {
            fetchData();
        }
    }, [fetchData, reportDateRange, activeOperators.length]);

    const operatorPerformance = useMemo(() => {
        const performanceByOperator = activeOperators.map(user => {
            const activity = operatorActivityData[user.id];
            if (!activity) {
                return {
                    id: user.id,
                    name: user.name,
                    avgPerformance: 'N/A' as const,
                    totalInWorkshopHours: 0,
                    operativeTimeHours: 0,
                    productionTimeHours: 0,
                    internalTimeHours: 0,
                    pausedTimeHours: 0,
                    deadTimeHours: 0,
                    productivityRatio: 0
                };
            }

            const operativeHours = activity.operativeTimeHours + activity.internalTimeHours + activity.pausedTimeHours;
            const totalInWorkshop = operativeHours + activity.deadTimeHours;
            const ratio = totalInWorkshop > 0 ? (activity.operativeTimeHours / totalInWorkshop) * 100 : 0;

            return {
                id: user.id,
                name: user.name,
                avgPerformance: activity.avgPerformance,
                totalInWorkshopHours: totalInWorkshop,
                operativeTimeHours: operativeHours,
                productionTimeHours: activity.operativeTimeHours,
                internalTimeHours: activity.internalTimeHours,
                pausedTimeHours: activity.pausedTimeHours,
                deadTimeHours: activity.deadTimeHours,
                productivityRatio: ratio
            };
        });

        return [...performanceByOperator]
            .filter(op => performanceFilter === 'all' || op.avgPerformance === performanceFilter)
            .sort((a, b) => {
                const aValue = a[sortConfig.key as keyof typeof a];
                const bValue = b[sortConfig.key as keyof typeof b];

                if (sortConfig.key === 'avgPerformance') {
                    const score = { 'Eficiente': 1, 'Normal': 2, 'Lento': 3, 'N/A': 4 };
                    const comparison = (score[aValue as keyof typeof score] || 5) - (score[bValue as keyof typeof score] || 5);
                    return sortConfig.direction === 'asc' ? comparison : -comparison;
                }

                if ((aValue as number) < (bValue as number)) return sortConfig.direction === 'asc' ? -1 : 1;
                if ((aValue as number) > (bValue as number)) return sortConfig.direction === 'asc' ? 1 : -1;
                return 0;
            });
    }, [operatorActivityData, performanceFilter, sortConfig, activeOperators]);

    const summaryData = useMemo(() => {
        const from = reportDateRange?.from ? startOfDay(reportDateRange.from).getTime() : 0;
        const to = reportDateRange?.to ? endOfDay(reportDateRange.to).getTime() : Date.now();

        // 1. Garantías ingresadas en el periodo
        const warrantyOtsInPeriod = allOts.filter(ot =>
            ot.isWarranty &&
            ot.milestones?.ingreso &&
            ot.milestones.ingreso >= from &&
            ot.milestones.ingreso <= to
        );

        // 2. Producción Activa (Lógica Corregida: Finalizado + Aprobado + Fecha Reparación en rango)
        const activeProductionOts = allOts.filter(ot => 
            ot.status === 'Finalizado' &&
            ot.milestones?.aprobacion && typeof ot.milestones.aprobacion === 'number' &&
            ot.milestones?.reparacion && typeof ot.milestones.reparacion === 'number' &&
            ot.milestones.reparacion >= from &&
            ot.milestones.reparacion <= to
        ).sort((a, b) => (b.milestones?.reparacion || 0) - (a.milestones?.reparacion || 0));

        if (kpiTasks.length === 0) {
            return {
                performance: 'N/A',
                completedOts: activeProductionOts.length,
                activeProductionOtsList: activeProductionOts,
                laborCost: 0,
                criticalSector: 'N/A',
                worstRatio: 0,
                warrantyOtsCount: warrantyOtsInPeriod.length,
                warrantyOtsList: warrantyOtsInPeriod
            };
        }

        const productionTasks = kpiTasks.filter(t => t.otId !== 'TAREA-INTERNA');
        const ratios = productionTasks.map(t => getPerformanceRatio(t.suggestedTime, t.actualTime / 3600)).filter((r): r is number => r !== null);
        const avgRatio = ratios.length > 0 ? ratios.reduce((a, b) => a + b, 0) / ratios.length : 1;
        const performance = avgRatio < 0.9 ? 'Eficiente' : avgRatio <= 1.1 ? 'Normal' : 'Lento';

        let totalLaborCost = 0;
        kpiTasks.forEach(task => {
            const user = userDatabase.users.find(u => u.id === task.userId);
            if (user?.ratePerHour) {
                totalLaborCost += (task.actualTime / 3600) * user.ratePerHour;
            }
        });

        // Calculate Critical Sector (Bottleneck)
        const categoryStats: Record<string, { real: number, ideal: number }> = {};
        productionTasks.forEach(t => {
            const taskId = t.details.task;
            const label = availableTasks.find(at => at.id === taskId)?.label || 'Otros';
            if (!categoryStats[label]) categoryStats[label] = { real: 0, ideal: 0 };

            if (t.suggestedTime && t.suggestedTime > 0) {
                categoryStats[label].real += (t.actualTime / 3600);
                categoryStats[label].ideal += t.suggestedTime;
            }
        });

        let worstSector = 'N/A';
        let maxRatio = 0;

        Object.entries(categoryStats).forEach(([label, stats]) => {
            if (stats.ideal > 0) {
                const ratio = stats.real / stats.ideal;
                if (ratio > maxRatio) {
                    maxRatio = ratio;
                    worstSector = label;
                }
            }
        });

        return {
            performance,
            completedOts: activeProductionOts.length,
            activeProductionOtsList: activeProductionOts,
            laborCost: totalLaborCost,
            criticalSector: worstSector,
            worstRatio: (maxRatio - 1) * 100,
            warrantyOtsCount: warrantyOtsInPeriod.length,
            warrantyOtsList: warrantyOtsInPeriod
        };
    }, [kpiTasks, allOts, reportDateRange]);

    const handleSort = (key: SortableColumn) => {
        setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }));
    };

    const handlePeriodChange = (periodId: string, monthStr?: string, yearStr?: string) => {
        const m = monthStr !== undefined ? parseInt(monthStr) : parseInt(selectedMonth);
        const y = yearStr !== undefined ? parseInt(yearStr) : parseInt(selectedYear);
        
        setSelectedPeriod(periodId);
        
        const baseDate = new Date(y, m, 1);
        const start = startOfMonth(baseDate);
        let from = start;
        let to = endOfDay(lastDayOfMonth(baseDate));

        const isCurrentMonth = m === new Date().getMonth() && y === new Date().getFullYear();

        switch (periodId) {
            case 'week_1':
                from = startOfMonth(baseDate);
                to = endOfDay(setDate(new Date(start), 7));
                break;
            case 'week_2':
                from = startOfDay(setDate(new Date(start), 8));
                to = endOfDay(setDate(new Date(start), 14));
                break;
            case 'week_3':
                from = startOfDay(setDate(new Date(start), 15));
                to = endOfDay(setDate(new Date(start), 21));
                break;
            case 'week_4':
                from = startOfDay(setDate(new Date(start), 22));
                to = endOfDay(lastDayOfMonth(baseDate));
                break;
            case 'month_to_date':
            default:
                from = startOfMonth(baseDate);
                to = isCurrentMonth ? endOfDay(new Date()) : endOfDay(lastDayOfMonth(baseDate));
                break;
        }
        setReportDateRange({ from, to });
    };

    const getProfileUrl = (opId: string) => {
        const params = new URLSearchParams();
        if (selectedPeriod) params.set('period', selectedPeriod);
        if (reportDateRange?.from) params.set('from', reportDateRange.from.getTime().toString());
        if (reportDateRange?.to) params.set('to', reportDateRange.to.getTime().toString());
        return `/dashboard/admin/users/${opId}?${params.toString()}`;
    };

    const generatePieChartImage = (data: { label: string; value: number; color: string }[], centerLabel: string, centerValue: number) => {
        if (typeof document === 'undefined') return null;
        const canvas = document.createElement('canvas');
        canvas.width = 400; canvas.height = 400;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        const total = data.reduce((sum, item) => sum + item.value, 0);
        if (total === 0) {
            ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 20;
            ctx.beginPath(); ctx.arc(200, 200, 150, 0, 2 * Math.PI); ctx.stroke();
            return canvas.toDataURL('image/png');
        }

        let startAngle = -Math.PI / 2;
        const centerX = 200; const centerY = 200; const radius = 160;

        data.forEach((item) => {
            if (item.value === 0) return;
            const sliceAngle = (2 * Math.PI * item.value) / total;
            ctx.fillStyle = item.color;
            ctx.beginPath(); ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4; ctx.stroke();
            startAngle += sliceAngle;
        });

        ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(centerX, centerY, radius * 0.6, 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = '#3a444a'; ctx.font = 'bold 60px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(centerValue.toString(), centerX, centerY - 10);
        ctx.font = 'bold 24px Arial'; ctx.fillText(centerLabel.toUpperCase(), centerX, centerY + 30);

        return canvas.toDataURL('image/png');
    };

    const handleExportPDF = async () => {
        const { default: jsPDF } = await import('jspdf');
        const { default: autoTable } = await import('jspdf-autotable');
        const doc = new jsPDF();

        doc.setFontSize(18); doc.setTextColor(58, 68, 74);
        doc.text("Informe de Rendimiento Global - ALB Manager", 14, 20);
        doc.setFontSize(10); doc.setTextColor(100, 116, 139);
        const dateRangeStr = `${format(reportDateRange?.from || new Date(), 'dd/MM/yyyy')} - ${format(reportDateRange?.to || new Date(), 'dd/MM/yyyy')}`;
        doc.text(`Período: ${dateRangeStr}`, 14, 28);

        autoTable(doc, {
            startY: 35,
            head: [['Operario', 'T. Operativo', 'T. Producción', 'T. Interno', 'T. Muerto', '% Eficacia']],
            body: operatorPerformance.map(op => [
                op.name,
                formatHoursAndMinutes(op.operativeTimeHours),
                formatHoursAndMinutes(op.productionTimeHours),
                formatHoursAndMinutes(op.internalTimeHours),
                formatHoursAndMinutes(op.deadTimeHours),
                `${op.productivityRatio.toFixed(1)}%`
            ]),
            headStyles: { fillColor: [58, 68, 74] }, styles: { fontSize: 9 }
        });

        operatorPerformance.forEach(op => {
            const activity = operatorActivityData[op.id];
            if (!activity) return;

            doc.addPage();
            doc.setTextColor(58, 68, 74); doc.setFontSize(16); doc.text(`Anexo de Auditoría: ${op.name}`, 14, 20);
            doc.setFontSize(10); doc.setTextColor(100, 116, 139); doc.text(`Período: ${dateRangeStr}`, 14, 28);
            doc.setTextColor(58, 68, 74); doc.text(`Total Acumulado: ${formatHoursAndMinutes(op.productionTimeHours)} Producción | ${formatHoursAndMinutes(op.internalTimeHours)} Interno | ${formatHoursAndMinutes(op.deadTimeHours)} Muerto`, 14, 34);

            const opTasks = kpiTasks.filter(t => t.userId === op.id);
            const productionTasks = opTasks.filter(t => t.otId !== 'TAREA-INTERNA');
            const internalTasks = opTasks.filter(t => t.otId === 'TAREA-INTERNA');

            const compositionData = [
                { label: 'Producción', value: productionTasks.length, color: '#93c5fd' },
                { label: 'Interno', value: internalTasks.length, color: '#d8b4fe' },
            ];
            const chartA = generatePieChartImage(compositionData, 'Tareas', opTasks.length);

            const counts = { Eficiente: 0, Normal: 0, Lento: 0, NA: 0 };
            productionTasks.forEach(t => {
                const ratio = getPerformanceRatio(t.suggestedTime, t.actualTime / 3600);
                if (ratio === null) counts.NA++;
                else if (ratio < 0.9) counts.Eficiente++;
                else if (ratio <= 1.1) counts.Normal++;
                else counts.Lento++;
            });

            const qualityData = [
                { label: 'Eficiente', value: counts.Eficiente, color: '#bbf7d0' },
                { label: 'Normal', value: counts.Normal, color: '#fef08a' },
                { label: 'Lento', value: counts.Lento, color: '#fecaca' },
                { label: 'N/A', value: counts.NA, color: '#e5e7eb' },
            ];
            const chartB = generatePieChartImage(qualityData, 'Producción', productionTasks.length);

            if (chartA && chartB) {
                doc.setFontSize(9); doc.setFont('helvetica', 'bold');
                doc.text("DISTRIBUCIÓN DE TRABAJO", 14, 45); doc.text("CALIFICACIÓN TÉCNICA", 110, 45);
                doc.addImage(chartA, 'PNG', 14, 48, 50, 50); doc.addImage(chartB, 'PNG', 110, 48, 50, 50);
                doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
                let legendAY = 105;
                compositionData.forEach(item => {
                    if (item.value > 0) { doc.setFillColor(item.color); doc.rect(14, legendAY - 2.5, 3, 3, 'F'); doc.text(`${item.label}: ${item.value}`, 19, legendAY); legendAY += 5; }
                });
                let legendBY = 105;
                qualityData.forEach(item => {
                    if (item.value > 0) { doc.setFillColor(item.color); doc.rect(110, legendBY - 2.5, 3, 3, 'F'); doc.text(`${item.label}: ${item.value}`, 115, legendBY); legendBY += 5; }
                });
            }

            autoTable(doc, {
                startY: 125,
                head: [['Fecha', 'T. Producción', 'T. Interno', 'T. Muerto', 'Calificación']],
                body: activity.dailyBreakdown.map(d => [
                    format(new Date(d.date + 'T12:00:00'), 'dd/MM/yyyy'),
                    formatHoursAndMinutes(d.operativeHours),
                    formatHoursAndMinutes(d.internalHours),
                    formatHoursAndMinutes(d.deadHours),
                    d.performance
                ]),
                styles: { fontSize: 8 }, headStyles: { fillColor: [58, 68, 74] }
            });
        });

        doc.save(`rendimiento_planta_${format(new Date(), 'yyyyMMdd')}.pdf`);
    };

    return (
        <TooltipProvider>
            <div className="space-y-8 p-4 md:p-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-headline font-bold flex items-center gap-3">
                            <PieChart className="h-8 w-8 text-primary" />
                            Reportes de Rendimiento Planta
                        </h1>
                        <p className="text-muted-foreground">Analítica de eficiencia basada en días con actividad registrada.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Select 
                            value={selectedMonth} 
                            onValueChange={(val) => {
                                setSelectedMonth(val);
                                handlePeriodChange(selectedPeriod, val);
                            }}
                        >
                            <SelectTrigger className="w-[130px] bg-white shadow-sm">
                                <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                                <SelectValue placeholder="Mes" />
                            </SelectTrigger>
                            <SelectContent>
                                {MONTHS.map(m => (
                                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select 
                            value={selectedYear} 
                            onValueChange={(val) => {
                                setSelectedYear(val);
                                handlePeriodChange(selectedPeriod, undefined, val);
                            }}
                        >
                            <SelectTrigger className="w-[100px] bg-white shadow-sm">
                                <SelectValue placeholder="Año" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={new Date().getFullYear().toString()}>{new Date().getFullYear()}</SelectItem>
                                <SelectItem value={(new Date().getFullYear() - 1).toString()}>{new Date().getFullYear() - 1}</SelectItem>
                            </SelectContent>
                        </Select>

                        <Select value={selectedPeriod} onValueChange={(val) => handlePeriodChange(val)}>
                            <SelectTrigger className="w-[160px] bg-white shadow-sm">
                                <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                                <SelectValue placeholder="Período" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="month_to_date">Mes Completo</SelectItem>
                                <SelectItem value="week_1">Semana 1 (01-07)</SelectItem>
                                <SelectItem value="week_2">Semana 2 (08-14)</SelectItem>
                                <SelectItem value="week_3">Semana 3 (15-21)</SelectItem>
                                <SelectItem value="week_4">Semana 4/Cierre (22+)</SelectItem>
                            </SelectContent>
                        </Select>
                        <DateRangePicker
                            dateRange={reportDateRange}
                            onDateRangeChange={(range) => {
                                setReportDateRange(range);
                                setSelectedPeriod('');
                            }}
                        />
                        <Button variant="outline" onClick={() => fetchData()} disabled={isLoading}>
                            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                        </Button>
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card className="bg-primary text-primary-foreground relative group overflow-hidden">
                        <CardHeader className="pb-2">
                            <div className="flex justify-between items-start">
                                <CardDescription className="text-primary-foreground/70 uppercase text-[10px] font-black">Rendimiento Planta</CardDescription>
                                <Tooltip>
                                    <TooltipTrigger asChild><Info className="h-4 w-4 opacity-50 cursor-help" /></TooltipTrigger>
                                    <TooltipContent className="max-w-xs"><p>Calificación cualitativa promedio del taller basada en la velocidad de ejecución de todas las tareas del periodo.</p></TooltipContent>
                                </Tooltip>
                            </div>
                            <CardTitle className="text-3xl font-black">{summaryData.performance}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Button variant="link" className="p-0 h-auto text-primary-foreground/80 text-xs flex items-center gap-1 hover:text-white" onClick={() => setIsTasksModalOpen(true)}>
                                Ver sábana de tareas <ExternalLink className="h-3 w-3" />
                            </Button>
                        </CardContent>
                    </Card>

                    <Card className="relative group">
                        <CardHeader className="pb-2">
                            <div className="flex justify-between items-start">
                                <CardDescription className="uppercase text-[10px] font-black">Producción Activa</CardDescription>
                                <Tooltip>
                                    <TooltipTrigger asChild><Info className="h-4 w-4 opacity-30 cursor-help" /></TooltipTrigger>
                                    <TooltipContent className="max-w-xs"><p>Equipos reparados en el período (OTs en estado Finalizado, autorizadas por el cliente y con cierre técnico en estas fechas).</p></TooltipContent>
                                </Tooltip>
                            </div>
                            <CardTitle className="text-3xl font-black">{summaryData.completedOts}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Button variant="link" className="p-0 h-auto text-muted-foreground text-xs flex items-center gap-1" onClick={() => setIsOtsModalOpen(true)}>
                                Listado de salidas <ExternalLink className="h-3 w-3" />
                            </Button>
                        </CardContent>
                    </Card>

                    <Card className={cn(summaryData.warrantyOtsCount > 0 ? "border-amber-200 bg-amber-50/30 shadow-sm" : "")}>
                        <CardHeader className="pb-2">
                            <div className="flex justify-between items-start">
                                <CardDescription className="uppercase text-[10px] font-black">Garantías / Reingresos</CardDescription>
                                <Tooltip>
                                    <TooltipTrigger asChild><Info className="h-4 w-4 opacity-30 cursor-help" /></TooltipTrigger>
                                    <TooltipContent className="max-w-xs"><p>Cantidad de OTs marcadas como garantía que ingresaron en el periodo seleccionado.</p></TooltipContent>
                                </Tooltip>
                            </div>
                            <CardTitle className="text-3xl font-black">{summaryData.warrantyOtsCount}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Button variant="link" className="p-0 h-auto text-muted-foreground text-xs flex items-center gap-1" onClick={() => setIsWarrantyModalOpen(true)}>
                                Listado de garantías <ExternalLink className="h-3 w-3" />
                            </Button>
                        </CardContent>
                    </Card>

                    <Card className={cn(summaryData.worstRatio > 0 ? "border-red-200 bg-red-50/30" : "")}>
                        <CardHeader className="pb-2">
                            <div className="flex justify-between items-start">
                                <CardDescription className="uppercase text-[10px] font-black">Sector Crítico</CardDescription>
                                <Tooltip>
                                    <TooltipTrigger asChild><Info className="h-4 w-4 opacity-30 cursor-help" /></TooltipTrigger>
                                    <TooltipContent className="max-w-xs"><p>Identifica el área de trabajo con mayor desvío negativo respecto al tiempo ideal. Un ratio positivo indica demora.</p></TooltipContent>
                                </Tooltip>
                            </div>
                            <CardTitle className={cn("text-xl font-black truncate", summaryData.worstRatio > 0 ? "text-red-600" : "")}>
                                {summaryData.criticalSector}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center gap-2">
                                {summaryData.worstRatio > 0 ? (
                                    <><AlertTriangle className="h-4 w-4 text-red-600" /><span className="text-sm font-bold text-red-600">+{summaryData.worstRatio.toFixed(1)}% Desvío</span></>
                                ) : <span className="text-sm text-green-600 font-bold">Sin desvíos críticos</span>}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card className="shadow-xl border-none">
                    <CardHeader className="border-b bg-muted/10">
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                            <div>
                                <CardTitle>Rendimiento por Operario (Días Activos)</CardTitle>
                                <CardDescription>Analice la composición de jornada y el ratio de productividad.</CardDescription>
                            </div>
                            <div className="flex gap-2">
                                <Select value={performanceFilter} onValueChange={setPerformanceFilter}>
                                    <SelectTrigger className="w-[160px] bg-background"><SelectValue placeholder="Calificación" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Todas</SelectItem>
                                        <SelectItem value="Eficiente">Eficiente</SelectItem>
                                        <SelectItem value="Normal">Normal</SelectItem>
                                        <SelectItem value="Lento">Lento</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Button variant="outline" onClick={handleExportPDF}>
                                    <Download className="mr-2 h-4 w-4" /> PDF con Auditoría
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0 overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="pl-6">Operario</TableHead>
                                    <TableHead className="cursor-pointer" onClick={() => handleSort('avgPerformance')}>Rendimiento <ChevronsUpDown className="inline h-3 w-3" /></TableHead>
                                    <TableHead className="w-[200px]">Composición Jornada</TableHead>
                                    <TableHead className="cursor-pointer" onClick={() => handleSort('totalInWorkshopHours')}>T. Operativo <ChevronsUpDown className="inline h-3 w-3" /></TableHead>
                                    <TableHead className="cursor-pointer" onClick={() => handleSort('productivityRatio')}>% Eficacia <ChevronsUpDown className="inline h-3 w-3" /></TableHead>
                                    <TableHead className="cursor-pointer" onClick={() => handleSort('productionTimeHours')}>T. Producción <ChevronsUpDown className="inline h-3 w-3" /></TableHead>
                                    <TableHead className="cursor-pointer" onClick={() => handleSort('internalTimeHours')}>T. Interno <ChevronsUpDown className="inline h-3 w-3" /></TableHead>
                                    <TableHead className="cursor-pointer" onClick={() => handleSort('deadTimeHours')}>T. Muerto <ChevronsUpDown className="inline h-3 w-3" /></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    <TableRow><TableCell colSpan={8} className="h-48 text-center"><Loader2 className="animate-spin mx-auto text-primary" /></TableCell></TableRow>
                                ) : operatorPerformance.length > 0 ? (
                                    operatorPerformance.map(op => {
                                        const activity = operatorActivityData[op.id];
                                        return (
                                            <TableRow key={op.id} className="hover:bg-muted/30 h-16 group">
                                                <TableCell className="pl-6">
                                                    <Link href={getProfileUrl(op.id)} className="font-bold text-base hover:text-primary hover:underline transition-colors">{op.name}</Link>
                                                </TableCell>
                                                <TableCell><Badge className={cn("h-7 px-4", getPerformanceColor(op.avgPerformance))}>{op.avgPerformance}</Badge></TableCell>
                                                <TableCell>
                                                    <WorkdayCompositionBar production={op.productionTimeHours} internal={op.internalTimeHours} paused={op.pausedTimeHours} dead={op.deadTimeHours} />
                                                </TableCell>
                                                <TableCell>
                                                    <Button variant="ghost" className="h-8 font-bold text-primary hover:bg-primary/10" onClick={() => setSelectedOperatorDetail({ id: op.id, name: op.name, breakdown: activity?.dailyBreakdown || [] })}>
                                                        {formatHoursAndMinutes(op.totalInWorkshopHours - op.deadTimeHours)}
                                                    </Button>
                                                </TableCell>
                                                <TableCell><span className={cn("font-black", op.productivityRatio > 70 ? "text-green-600" : op.productivityRatio > 40 ? "text-yellow-600" : "text-red-600")}>{op.productivityRatio.toFixed(1)}%</span></TableCell>
                                                <TableCell className="text-sm">{formatHoursAndMinutes(op.productionTimeHours)}</TableCell>
                                                <TableCell className="text-sm">{formatHoursAndMinutes(op.internalTimeHours)}</TableCell>
                                                <TableCell className={cn("text-sm", op.deadTimeHours > 1 ? "text-red-600 font-bold" : "text-muted-foreground")}>{formatHoursAndMinutes(op.deadTimeHours)}</TableCell>
                                            </TableRow>
                                        )
                                    })
                                ) : (
                                    <TableRow><TableCell colSpan={8} className="h-24 text-center text-muted-foreground">No hay operarios activos en este período.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                {/* MODAL: Sábana de Tareas (Auditoría de Rendimiento) */}
                <Dialog open={isTasksModalOpen} onOpenChange={setIsTasksModalOpen}>
                    <DialogContent className="max-w-4xl">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2"><History /> Sábana de Auditoría de Tareas</DialogTitle>
                            <DialogDescription>Listado completo de bolillas técnicas finalizadas en el periodo para el cálculo de rendimiento.</DialogDescription>
                        </DialogHeader>
                        <div className="max-h-[60vh] overflow-y-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Fecha</TableHead>
                                        <TableHead>OT / Tarea</TableHead>
                                        <TableHead>Operario</TableHead>
                                        <TableHead>T. Real</TableHead>
                                        <TableHead>T. Ideal</TableHead>
                                        <TableHead className="text-right">Ratio</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {kpiTasks.filter(t => t.otId !== 'TAREA-INTERNA').sort((a, b) => b.completionTimestamp - a.completionTimestamp).map(t => {
                                        const ratio = getPerformanceRatio(t.suggestedTime, t.actualTime / 3600);
                                        return (
                                            <TableRow key={t.uniqueId}>
                                                <TableCell className="text-xs">{format(new Date(t.completionTimestamp), 'dd/MM HH:mm')}</TableCell>
                                                <TableCell>
                                                    <p className="font-mono text-xs">{t.otId}</p>
                                                    <p className="text-xs font-bold">{t.taskName}</p>
                                                </TableCell>
                                                <TableCell className="text-xs">{userDatabase.users.find(u => u.id === t.userId)?.name}</TableCell>
                                                <TableCell className="text-xs">{formatHoursAndMinutes(t.actualTime / 3600)}</TableCell>
                                                <TableCell className="text-xs">{formatHoursAndMinutes(t.suggestedTime)}</TableCell>
                                                <TableCell className="text-right">
                                                    <Badge variant="outline" className={cn("text-[10px]", ratio && ratio > 1.1 ? "border-red-500 text-red-600" : "border-green-500 text-green-600")}>
                                                        {ratio ? `${(ratio * 100).toFixed(0)}%` : '-'}
                                                    </Badge>
                                                </TableCell>
                                            </TableRow>
                                        )
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    </DialogContent>
                </Dialog>

                {/* MODAL: Listado de Salidas (Producción Activa Corregida) */}
                <Dialog open={isOtsModalOpen} onOpenChange={setIsOtsModalOpen}>
                    <DialogContent className="max-w-3xl">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2"><Briefcase /> Equipos Finalizados y Entregados</DialogTitle>
                            <DialogDescription>Listado de OTs que completaron la reparación y cuentan con aprobación comercial en este periodo.</DialogDescription>
                        </DialogHeader>
                        <div className="max-h-[60vh] overflow-y-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Nº OT</TableHead>
                                        <TableHead>Cliente</TableHead>
                                        <TableHead>Especificación</TableHead>
                                        <TableHead className="text-right">Fecha Reparado</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {(summaryData.activeProductionOtsList || []).length > 0 ? (summaryData.activeProductionOtsList || []).map(ot => (
                                        <TableRow key={ot.id}>
                                            <TableCell className="font-mono font-bold text-primary">{ot.id}</TableCell>
                                            <TableCell className="text-sm">{ot.cliente}</TableCell>
                                            <TableCell className="text-xs text-muted-foreground">{ot.type} {ot.power}</TableCell>
                                            <TableCell className="text-right text-xs">
                                                {ot.milestones?.reparacion ? format(new Date(ot.milestones.reparacion), 'dd/MM/yyyy') : '-'}
                                            </TableCell>
                                        </TableRow>
                                    )) : (
                                        <TableRow>
                                            <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">No hay equipos entregados en este rango de fechas.</TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </DialogContent>
                </Dialog>

                {/* MODAL: Listado de Garantías */}
                <Dialog open={isWarrantyModalOpen} onOpenChange={setIsWarrantyModalOpen}>
                    <DialogContent className="max-w-3xl">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2"><AlertTriangle className="text-amber-500" /> Garantías Ingresadas en el Periodo</DialogTitle>
                            <DialogDescription>Listado de reingresos por queja o falla técnica registrados en este rango de fechas.</DialogDescription>
                        </DialogHeader>
                        <div className="max-h-[60vh] overflow-y-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Nº OT</TableHead>
                                        <TableHead>Cliente</TableHead>
                                        <TableHead>OT Original</TableHead>
                                        <TableHead className="text-right">Fecha Ingreso</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {summaryData.warrantyOtsList.length > 0 ? summaryData.warrantyOtsList.map(ot => (
                                        <TableRow key={ot.id}>
                                            <TableCell className="font-mono font-bold text-amber-600">{ot.id}</TableCell>
                                            <TableCell className="text-sm">{ot.cliente}</TableCell>
                                            <TableCell className="text-xs font-mono">{ot.originalOtId || '-'}</TableCell>
                                            <TableCell className="text-right text-xs">
                                                {ot.milestones?.ingreso ? format(new Date(ot.milestones.ingreso), 'dd/MM/yyyy') : '-'}
                                            </TableCell>
                                        </TableRow>
                                    )) : (
                                        <TableRow>
                                            <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">No hay garantías registradas en este periodo.</TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </DialogContent>
                </Dialog>

                <Dialog open={!!selectedOperatorDetail} onOpenChange={(open) => !open && setSelectedOperatorDetail(null)}>
                    <DialogContent className="sm:max-w-3xl">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2"><History className="h-5 w-5 text-primary" /> Detalle de Auditoría: {selectedOperatorDetail?.name}</DialogTitle>
                            <DialogDescription>Respaldo de actividad diaria del período seleccionado.</DialogDescription>
                        </DialogHeader>
                        <div className="max-h-[60vh] overflow-y-auto pr-2">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Fecha</TableHead>
                                        <TableHead>T. Producción</TableHead>
                                        <TableHead>T. Interno</TableHead>
                                        <TableHead>T. Muerto</TableHead>
                                        <TableHead>Calificación</TableHead>
                                        <TableHead className="text-right">Análisis</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {selectedOperatorDetail?.breakdown.map((day) => (
                                        <TableRow key={day.date}>
                                            <TableCell className="font-medium capitalize">{format(new Date(day.date + 'T12:00:00'), 'EEE dd/MM', { locale: es })}</TableCell>
                                            <TableCell>{formatHoursAndMinutes(day.operativeHours)}</TableCell>
                                            <TableCell>{formatHoursAndMinutes(day.internalHours)}</TableCell>
                                            <TableCell className={cn(day.deadHours > 1 ? "text-red-600 font-bold" : "text-muted-foreground")}>{formatHoursAndMinutes(day.deadHours)}</TableCell>
                                            <TableCell><Badge variant="outline" className={cn(getPerformanceColor(day.performance), "bg-transparent")}>{day.performance}</Badge></TableCell>
                                            <TableCell className="text-right">
                                                <Button asChild variant="ghost" size="sm" className="h-8 gap-2 text-primary hover:text-primary hover:bg-primary/10">
                                                    <Link href={`/dashboard/admin/records-editor-operator?operatorId=${selectedOperatorDetail.id}&date=${day.date}`}><ExternalLink className="h-3 w-3" /> Línea de Tiempo</Link>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                        <DialogFooter><Button variant="outline" onClick={() => setSelectedOperatorDetail(null)}>Cerrar Detalle</Button></DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </TooltipProvider>
    );
}

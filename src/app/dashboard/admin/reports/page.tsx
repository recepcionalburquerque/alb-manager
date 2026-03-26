// src/app/dashboard/admin/reports/page.tsx
'use client';

import { useState, useEffect, useMemo, useTransition } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
    ArrowUp, 
    ArrowDown, 
    TrendingUp, 
    TrendingDown, 
    Star, 
    Trophy, 
    Clock, 
    Calendar as CalendarIcon, 
    ServerCrash, 
    ChevronsUpDown, 
    FileDown, 
    DollarSign, 
    Search, 
    Loader2,
    PieChart,
    Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format, startOfMonth, startOfToday, endOfDay, startOfDay } from "date-fns";
import { es } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import { cn, formatHoursAndMinutes } from '@/lib/utils';
import { userDatabase } from '@/lib/mock-data';
import Link from 'next/link';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { availableTasks } from '@/lib/constants';
import { Input } from '@/components/ui/input';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where, getDocs } from 'firebase/firestore';
import { getAggregatedActivityForUser } from '@/lib/firestore';
import type { OT, CompletedTask, AggregatedActivity } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

const AVATAR_STORAGE_KEY = 'user_avatars_data';
const COST_OTS_PER_PAGE = 10;

const operators = userDatabase.users.filter(u => u.role === 'Operario');

type SortableColumn = 'tasksCompleted' | 'operativeTimeHours' | 'deadTimeHours' | 'avgPerformance';
type SortDirection = 'asc' | 'desc';

const getPerformanceColor = (performance: string) => {
    switch (performance) {
        case 'Eficiente': return "bg-green-500 hover:bg-green-500 text-white";
        case 'Normal': return "bg-yellow-500 hover:bg-yellow-500 text-white";
        case 'Lento': return "bg-red-500 hover:bg-red-500 text-white";
        default: return "bg-gray-400";
    }
};

const getStatusColor = (status: string) => {
    switch (status) {
        case 'En Proceso': return "bg-blue-500 text-white hover:bg-blue-500";
        case 'Finalizado': return "bg-green-700 text-white hover:bg-green-700";
        case 'Ingresado': return "bg-gray-700 text-white hover:bg-gray-700";
        default: return "bg-gray-400";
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
                className={cn("w-full sm:w-[300px] justify-start text-left font-normal bg-white", className)}
            >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateRange?.from ? (
                    dateRange.to ? (
                    <>
                        {format(dateRange.from, "dd LLL, y", { locale: es })} -{" "}
                        {format(dateRange.to, "dd LLL, y", { locale: es })}
                    </>
                    ) : (
                    format(dateRange.from, "dd LLL, y", { locale: es })
                    )
                ) : (
                    <span>Seleccione un rango de fechas</span>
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


export default function ReportsPage() {
    const [allOts, setAllOts] = useState<OT[]>([]);
    const [avatars, setAvatars] = useState<Record<string, string>>({});
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();

    // Data State
    const [kpiTasks, setKpiTasks] = useState<CompletedTask[]>([]);
    const [operatorActivityData, setOperatorActivityData] = useState<Record<string, AggregatedActivity>>({});
    const [costOts, setCostOts] = useState<OT[]>([]);
    const [costTasksForOts, setCostTasksForOts] = useState<Record<string, CompletedTask[]>>({});
    
    // UI State
    const [reportDateRange, setReportDateRange] = useState<DateRange | undefined>(undefined);
    const [performanceFilter, setPerformanceFilter] = useState<string>('all');
    const [sortConfig, setSortConfig] = useState<{ key: SortableColumn, direction: SortDirection }>({ key: 'avgPerformance', direction: 'asc' });
    const [costSearchQuery, setCostSearchQuery] = useState('');
    const [costCurrentPage, setCostCurrentPage] = useState(1);
    const [isLoading, setIsLoading] = useState(true);

    // Initial setup
    useEffect(() => {
        const today = startOfToday();
        const firstDayOfMonth = startOfMonth(today);
        setReportDateRange({ from: firstDayOfMonth, to: today });

        const otsUnsubscribe = onSnapshot(query(collection(db, 'ots')), (snapshot) => {
            setAllOts(snapshot.docs.map(doc => doc.data() as OT));
        });

        try {
            const storedAvatars = localStorage.getItem(AVATAR_STORAGE_KEY);
            if (storedAvatars) setAvatars(JSON.parse(storedAvatars));
        } catch (e) { console.error(e); }

        return () => otsUnsubscribe();
    }, []);

    // Main Data Fetcher (Escalón 5: Parallel High-Speed fetching from user_sessions)
    const fetchData = useCallback(async () => {
        if (!reportDateRange?.from) return;
        setIsLoading(true);

        const from = startOfDay(reportDateRange.from);
        const to = endOfDay(reportDateRange.to || reportDateRange.from);

        try {
            // 1. Fetch all finalized tasks in period for OT/KPI metrics
            const tasksQuery = query(collection(db, 'tasks'), 
                where('completionTimestamp', '>=', from.getTime()),
                where('completionTimestamp', '<=', to.getTime()),
                where('status', '==', 'Finalizada')
            );
            const tasksSnap = await getDocs(tasksQuery);
            const finalizedTasks = tasksSnap.docs.map(doc => doc.data() as CompletedTask);
            setKpiTasks(finalizedTasks);

            // 2. Fetch Aggregated Activity for ALL operators in parallel (Using optimized user_sessions)
            const operatorIds = operators.map(op => op.id);
            const activityPromises = operatorIds.map(id => getAggregatedActivityForUser(id, reportDateRange as { from: Date, to: Date }));
            const activityResults = await Promise.all(activityPromises);
            
            const activityMap: Record<string, AggregatedActivity> = {};
            activityResults.forEach((res, index) => {
                activityMap[operatorIds[index]] = res;
            });
            setOperatorActivityData(activityMap);

            // 3. Prepare Cost Analysis data
            const otIdsInPeriod = [...new Set(finalizedTasks.map(t => t.otId))];
            if (otIdsInPeriod.length > 0) {
                const otsInPeriod = allOts.filter(ot => otIdsInPeriod.includes(ot.id));
                setCostOts(otsInPeriod);

                const tasksByOt: Record<string, CompletedTask[]> = {};
                finalizedTasks.forEach(t => {
                    if (!tasksByOt[t.otId]) tasksByOt[t.otId] = [];
                    tasksByOt[t.otId].push(t);
                });
                setCostTasksForOts(tasksByOt);
            } else {
                setCostOts([]);
                setCostTasksForOts({});
            }

        } catch (error) {
            console.error("Error loading reports data:", error);
            toast({ title: "Error", description: "No se pudieron cargar los datos del reporte.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [reportDateRange, allOts, toast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Sorting and Filtering logic
    const operatorPerformance = useMemo(() => {
        const performanceByOperator = operators.map(user => {
            const activity = operatorActivityData[user.id];
            if (!activity) {
                return { id: user.id, name: user.name, tasksCompleted: 0, avgPerformance: 'N/A', operativeTimeHours: 0, pausedTimeHours: 0, deadTimeHours: 0 };
            }

            return { 
                id: user.id, 
                name: user.name, 
                tasksCompleted: activity.totalTasks, 
                avgPerformance: activity.avgPerformance, 
                operativeTimeHours: activity.operativeTimeHours, 
                pausedTimeHours: activity.pausedTimeHours, 
                deadTimeHours: activity.deadTimeHours 
            };
        });

        return [...performanceByOperator]
            .filter(op => performanceFilter === 'all' || op.avgPerformance === performanceFilter)
            .sort((a, b) => {
                const aValue = a[sortConfig.key];
                const bValue = b[sortConfig.key];
                
                if (sortConfig.key === 'avgPerformance') {
                    const score = { 'Eficiente': 1, 'Normal': 2, 'Lento': 3, 'N/A': 4 };
                    const comparison = (score[aValue as keyof typeof score] || 5) - (score[bValue as keyof typeof score] || 5);
                    return sortConfig.direction === 'asc' ? comparison : -comparison;
                }

                if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
                return 0;
            });
    }, [operatorActivityData, performanceFilter, sortConfig]);

    // Summary KPIs
    const summaryData = useMemo(() => {
        if (kpiTasks.length === 0) {
            return { performance: 'N/A', completedOts: 0, laborCost: 0, efficiency: 0 };
        }

        const ratios = kpiTasks.map(t => getPerformanceRatio(t.suggestedTime, t.actualTime / 3600)).filter((r): r is number => r !== null);
        const avgRatio = ratios.length > 0 ? ratios.reduce((a, b) => a + b, 0) / ratios.length : 1;
        const performance = avgRatio < 0.9 ? 'Eficiente' : avgRatio <= 1.1 ? 'Normal' : 'Lento';

        const completedOtsCount = new Set(kpiTasks.map(t => t.otId)).size;

        let totalLaborCost = 0;
        kpiTasks.forEach(task => {
            const user = userDatabase.users.find(u => u.id === task.userId);
            if (user?.ratePerHour) {
                totalLaborCost += (task.actualTime / 3600) * user.ratePerHour;
            }
        });

        return { performance, completedOts: completedOtsCount, laborCost: totalLaborCost, efficiency: avgRatio > 0 ? (1 / avgRatio) * 100 : 0 };
    }, [kpiTasks]);

    const costAnalysisData = useMemo(() => {
        return costOts
            .filter(ot => {
                if (!costSearchQuery) return true;
                const q = costSearchQuery.toLowerCase();
                return ot.id.toLowerCase().includes(q) || ot.cliente?.toLowerCase().includes(q);
            })
            .map(ot => {
                const tasks = costTasksForOts[ot.id] || [];
                const totals = tasks.reduce((acc, task) => {
                    const user = userDatabase.users.find(u => u.id === task.userId);
                    const rate = user?.ratePerHour || 0;
                    acc.realTime += task.actualTime / 3600;
                    acc.idealTime += task.suggestedTime || 0;
                    acc.realCost += (task.actualTime / 3600) * rate;
                    acc.idealCost += (task.suggestedTime || 0) * rate;
                    return acc;
                }, { realTime: 0, idealTime: 0, realCost: 0, idealCost: 0 });

                return { ...ot, ...totals, tasksCount: tasks.length };
            });
    }, [costOts, costTasksForOts, costSearchQuery]);

    // Handlers
    const handleSort = (key: SortableColumn) => {
        setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }));
    };

    const handleExportPDF = async () => {
        const { default: jsPDF } = await import('jspdf');
        const { default: autoTable } = await import('jspdf-autotable');
        const doc = new jsPDF();
        
        doc.setFontSize(18);
        doc.text("Informe de Rendimiento Global - ALB Manager", 14, 20);
        doc.setFontSize(10);
        doc.text(`Período: ${format(reportDateRange?.from || new Date(), 'dd/MM/yyyy')} - ${format(reportDateRange?.to || new Date(), 'dd/MM/yyyy')}`, 14, 28);

        autoTable(doc, {
            startY: 35,
            head: [['Operario', 'Tareas', 'T. Operativo', 'T. Muerto', 'Calificación']],
            body: operatorPerformance.map(op => [
                op.name,
                op.tasksCompleted,
                formatHoursAndMinutes(op.operativeTimeHours),
                formatHoursAndMinutes(op.deadTimeHours),
                op.avgPerformance
            ])
        });

        doc.save(`rendimiento_planta_${format(new Date(), 'yyyyMMdd')}.pdf`);
    };

    const handleExportExcel = async () => {
        const XLSX = await import('xlsx');
        const data = costAnalysisData.map(ot => ({
            'OT Nº': ot.id,
            'Cliente': ot.cliente,
            'Tareas': ot.tasksCount,
            'Tiempo Real (hs)': ot.realTime.toFixed(2),
            'Tiempo Ideal (hs)': ot.idealTime.toFixed(2),
            'Costo Real ($)': ot.realCost.toFixed(2),
            'Costo Ideal ($)': ot.idealCost.toFixed(2),
            'Desviación ($)': (ot.realCost - ot.idealCost).toFixed(2)
        }));

        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Costos");
        XLSX.writeFile(wb, `analisis_costos_${format(new Date(), 'yyyyMMdd')}.xlsx`);
    };

    return (
        <div className="space-y-8 p-4 md:p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-3">
                        <PieChart className="h-8 w-8 text-primary" />
                        Reportes de Rendimiento Planta
                    </h1>
                    <p className="text-muted-foreground">Analítica avanzada basada en sesiones planas de actividad.</p>
                </div>
                <div className="flex items-center gap-2">
                    <DateRangePicker dateRange={reportDateRange} onDateRangeChange={setReportDateRange} />
                    <Button variant="outline" onClick={() => fetchData()} disabled={isLoading}>
                        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                    </Button>
                </div>
            </div>

            {/* KPIs Principales */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card className="bg-primary text-primary-foreground">
                    <CardHeader className="pb-2">
                        <CardDescription className="text-primary-foreground/70 uppercase text-[10px] font-black">Rendimiento Planta</CardDescription>
                        <CardTitle className="text-3xl font-black">{summaryData.performance}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs opacity-80">Calificación promedio del período</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardDescription className="uppercase text-[10px] font-black">OTs con Actividad</CardDescription>
                        <CardTitle className="text-3xl font-black">{summaryData.completedOts}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Trophy className="h-3 w-3" /> {kpiTasks.length} tareas procesadas
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardDescription className="uppercase text-[10px] font-black">Costo Mano de Obra</CardDescription>
                        <CardTitle className="text-2xl font-black">{formatCurrency(summaryData.laborCost)}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-xs text-muted-foreground">Inversión en tiempo operativo</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardDescription className="uppercase text-[10px] font-black">Eficiencia Global</CardDescription>
                        <CardTitle className="text-3xl font-black">{summaryData.efficiency.toFixed(1)}%</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="w-full bg-muted h-1.5 rounded-full mt-2">
                            <div className="bg-primary h-full rounded-full" style={{ width: `${Math.min(100, summaryData.efficiency)}%` }} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Tabla Maestra de Operarios */}
            <Card className="shadow-xl border-none">
                <CardHeader className="border-b bg-muted/10">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                        <div>
                            <CardTitle>Rendimiento por Operario</CardTitle>
                            <CardDescription>Comparativa de tiempos productivos y eficiencia.</CardDescription>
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
                                <Download className="mr-2 h-4 w-4" /> PDF
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Operario</TableHead>
                                <TableHead className="cursor-pointer" onClick={() => handleSort('tasksCompleted')}>Tareas <ChevronsUpDown className="inline h-3 w-3" /></TableHead>
                                <TableHead className="cursor-pointer" onClick={() => handleSort('operativeTimeHours')}>T. Operativo <ChevronsUpDown className="inline h-3 w-3" /></TableHead>
                                <TableHead className="cursor-pointer" onClick={() => handleSort('deadTimeHours')}>T. Muerto <ChevronsUpDown className="inline h-3 w-3" /></TableHead>
                                <TableHead className="cursor-pointer" onClick={() => handleSort('avgPerformance')}>Rendimiento <ChevronsUpDown className="inline h-3 w-3" /></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow><TableCell colSpan={5} className="h-48 text-center"><Loader2 className="animate-spin mx-auto" /></TableCell></TableRow>
                            ) : operatorPerformance.map(op => (
                                <TableRow key={op.id} className="hover:bg-muted/30">
                                    <TableCell className="font-bold">{op.name}</TableCell>
                                    <TableCell>{op.tasksCompleted}</TableCell>
                                    <TableCell>{formatHoursAndMinutes(op.operativeTimeHours)}</TableCell>
                                    <TableCell className="text-destructive font-medium">{formatHoursAndMinutes(op.deadTimeHours)}</TableCell>
                                    <TableCell><Badge className={cn(getPerformanceColor(op.avgPerformance))}>{op.avgPerformance}</Badge></TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Análisis de Costos por OT */}
            <Card>
                <CardHeader>
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                        <div>
                            <CardTitle>Análisis de Desviación de Costos</CardTitle>
                            <CardDescription>Comparativa de costo real de mano de obra vs. presupuesto ideal.</CardDescription>
                        </div>
                        <div className="flex gap-2">
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input placeholder="Buscar OT o Cliente..." className="pl-8 w-[250px]" value={costSearchQuery} onChange={e => setCostSearchQuery(e.target.value)} />
                            </div>
                            <Button variant="outline" onClick={handleExportExcel}>
                                <Download className="mr-2 h-4 w-4" /> Excel
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Accordion type="single" collapsible className="w-full">
                        {costAnalysisData.length > 0 ? costAnalysisData.slice(0, 20).map(ot => {
                            const deviation = ot.realCost - ot.idealCost;
                            return (
                                <AccordionItem key={ot.id} value={ot.id}>
                                    <AccordionTrigger className="hover:no-underline">
                                        <div className="grid grid-cols-2 md:grid-cols-4 w-full pr-4 text-left gap-4">
                                            <div className="space-y-1">
                                                <p className="font-mono font-bold text-primary">{ot.id}</p>
                                                <p className="text-xs text-muted-foreground truncate">{ot.cliente}</p>
                                            </div>
                                            <div className="hidden md:block">
                                                <p className="text-[10px] uppercase font-black opacity-50">Costo Real</p>
                                                <p className="font-bold">{formatCurrency(ot.realCost)}</p>
                                            </div>
                                            <div className="hidden md:block">
                                                <p className="text-[10px] uppercase font-black opacity-50">Costo Ideal</p>
                                                <p className="font-bold text-muted-foreground">{formatCurrency(ot.idealCost)}</p>
                                            </div>
                                            <div className="text-right md:text-left">
                                                <p className="text-[10px] uppercase font-black opacity-50">Desviación</p>
                                                <Badge className={cn("font-bold", deviation > 0 ? "bg-red-500" : "bg-green-600")}>
                                                    {deviation > 0 ? "+" : ""}{formatCurrency(deviation)}
                                                </Badge>
                                            </div>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="bg-muted/30 p-4 rounded-lg">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Operario</TableHead>
                                                    <TableHead>T. Real</TableHead>
                                                    <TableHead>T. Ideal</TableHead>
                                                    <TableHead>Costo Real</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {(costTasksForOts[ot.id] || []).map((task, idx) => {
                                                    const user = userDatabase.users.find(u => u.id === task.userId);
                                                    return (
                                                        <TableRow key={idx}>
                                                            <TableCell className="text-xs">{user?.name || 'N/A'}</TableCell>
                                                            <TableCell className="text-xs">{formatHoursAndMinutes(task.actualTime / 3600)}</TableCell>
                                                            <TableCell className="text-xs">{formatHoursAndMinutes(task.suggestedTime)}</TableCell>
                                                            <TableCell className="text-xs font-mono">{formatCurrency((task.actualTime / 3600) * (user?.ratePerHour || 0))}</TableCell>
                                                        </TableRow>
                                                    );
                                                })}
                                            </TableBody>
                                        </Table>
                                    </AccordionContent>
                                </AccordionItem>
                            );
                        }) : (
                            <div className="py-12 text-center text-muted-foreground italic">No hay datos de costos para el período seleccionado.</div>
                        )}
                    </Accordion>
                </CardContent>
            </Card>
        </div>
    );
}

const RefreshCw = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/></svg>
);


'use client';

import { useState, useEffect, useMemo, useCallback, useTransition } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowUp, ArrowDown, TrendingUp, TrendingDown, Star, Trophy, Clock, Calendar as CalendarIcon, ServerCrash, ChevronsUpDown, FileDown, DollarSign, Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format, isWithinInterval, startOfMonth, startOfToday, endOfDay, startOfDay } from "date-fns";
import { es } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import { cn, formatHoursAndMinutes } from '@/lib/utils';
import { userDatabase } from '@/lib/mock-data';
import type { OT } from '../../ots/page';
import type { CompletedTask } from '../../tasks/page';
import Link from 'next/link';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { availableTasks } from '@/lib/constants';
import { Input } from '@/components/ui/input';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where, getDocs, Timestamp } from 'firebase/firestore';
import type { DailyActivity } from '@/lib/firestore';

const AVATAR_STORAGE_KEY = 'user_avatars_data';
const WORKDAY_HOURS = 9;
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

const getPerformanceFromTimes = (idealTime: number | null, actualTime: number | null) => {
    if (actualTime === null || idealTime === null || idealTime === 0) return 'N/A';
    
    const ratio = actualTime / idealTime;
    if (ratio < 0.90) return 'Eficiente';
    if (ratio <= 1.10) return 'Normal';
    return 'Lento';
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
                className={cn("w-full sm:w-[280px] justify-start text-left font-normal", className)}
            >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateRange?.from ? (
                    dateRange.to ? (
                    <>
                        {format(dateRange.from, "dd 'de' LLL, y", { locale: es })} -{" "}
                        {format(dateRange.to, "dd 'de' LLL, y", { locale: es })}
                    </>
                    ) : (
                    format(dateRange.from, "dd 'de' LLL, y", { locale: es })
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
    const today = startOfToday();
    const firstDayOfMonth = startOfMonth(today);
    
    const [allOts, setAllOts] = useState<OT[]>([]);
    const [avatars, setAvatars] = useState<Record<string, string>>({});
    const [isPending, startTransition] = useTransition();

    // State for data fetched based on date ranges
    const [kpiTasks, setKpiTasks] = useState<CompletedTask[]>([]);
    const [operatorTasks, setOperatorTasks] = useState<CompletedTask[]>([]);
    const [operatorActivity, setOperatorActivity] = useState<DailyActivity[]>([]);
    const [otHighlightsTasks, setOtHighlightsTasks] = useState<CompletedTask[]>([]);
    
    // **NEW** State for Cost Analysis
    const [costOts, setCostOts] = useState<OT[]>([]);
    const [costTasksForOts, setCostTasksForOts] = useState<Record<string, CompletedTask[]>>({});
    const [isCostLoading, setIsCostLoading] = useState(true);
    const [costCurrentPage, setCostCurrentPage] = useState(1);
    const [totalCostOts, setTotalCostOts] = useState(0);

    const [kpiDateRange, setKpiDateRange] = useState<DateRange | undefined>({ from: firstDayOfMonth, to: today });
    const [operatorDateRange, setOperatorDateRange] = useState<DateRange | undefined>({ from: firstDayOfMonth, to: today });
    const [performanceFilter, setPerformanceFilter] = useState<string>('all');
    const [sortConfig, setSortConfig] = useState<{ key: SortableColumn, direction: SortDirection }>({ key: 'avgPerformance', direction: 'asc' });
    const [costDateRange, setCostDateRange] = useState<DateRange | undefined>({ from: firstDayOfMonth, to: today });
    const [costStatusFilter, setCostStatusFilter] = useState<string>('all');
    const [costSearchQuery, setCostSearchQuery] = useState('');
    const [otHighlightsDateRange, setOtHighlightsDateRange] = useState<DateRange | undefined>({ from: firstDayOfMonth, to: today });

    useEffect(() => {
        const otsQuery = query(collection(db, 'ots'));
        const otsUnsubscribe = onSnapshot(otsQuery, (snapshot) => {
            const firestoreOts = snapshot.docs.map(doc => doc.data() as OT);
            setAllOts(firestoreOts);
        });

        try {
            const storedAvatars = localStorage.getItem(AVATAR_STORAGE_KEY);
            if (storedAvatars) setAvatars(JSON.parse(storedAvatars));
        } catch (e) { console.error(e); }

        return () => {
            otsUnsubscribe();
        };
    }, []);

    const createDateRangeQuery = (
        collectionName: string,
        dateRange: DateRange | undefined,
        setData: React.Dispatch<React.SetStateAction<any[]>>
    ) => {
        if (!dateRange?.from) return () => {};

        const from = startOfDay(dateRange.from);
        const to = endOfDay(dateRange.to || dateRange.from);
        
        const q = query(collection(db, collectionName), 
            where('timestamp', '>=', from),
            where('timestamp', '<=', to)
        );

        return onSnapshot(q, (snapshot) => {
            setData(snapshot.docs.map(doc => doc.data()));
        }, (error) => {
            console.error(`Error fetching ${collectionName}:`, error);
        });
    };

    const createTasksDateRangeQuery = (
        dateRange: DateRange | undefined,
        setData: React.Dispatch<React.SetStateAction<any[]>>
    ) => {
        if (!dateRange?.from) return () => {};

        const from = startOfDay(dateRange.from);
        const to = endOfDay(dateRange.to || dateRange.from);
        
        // **FIXED QUERY**: Only query by timestamp to avoid needing a composite index.
        const q = query(collection(db, 'tasks'), 
            where('completionTimestamp', '>=', from.getTime()),
            where('completionTimestamp', '<=', to.getTime())
        );

        return onSnapshot(q, (snapshot) => {
            // Filter for 'Finalizada' status on the client-side.
            const finalizedTasks = snapshot.docs
                .map(doc => doc.data() as CompletedTask)
                .filter(task => task.status === 'Finalizada');
            setData(finalizedTasks);
        }, (error) => {
            console.error(`Error fetching tasks:`, error);
        });
    };
    
    useEffect(() => {
        const unsub = createTasksDateRangeQuery(kpiDateRange, setKpiTasks);
        return () => unsub();
    }, [kpiDateRange]);

    useEffect(() => {
        const unsubTasks = createTasksDateRangeQuery(operatorDateRange, setOperatorTasks);
        const unsubActivity = createDateRangeQuery('daily_activity', operatorDateRange, setOperatorActivity);
        return () => {
            unsubTasks();
            unsubActivity();
        };
    }, [operatorDateRange]);

    useEffect(() => {
        const unsub = createTasksDateRangeQuery(otHighlightsDateRange, setOtHighlightsTasks);
        return () => unsub();
    }, [otHighlightsDateRange]);

    useEffect(() => {
        const fetchCostData = async () => {
            setIsCostLoading(true);
            if (!costDateRange?.from) {
                setCostOts([]);
                setCostTasksForOts({});
                setTotalCostOts(0);
                setIsCostLoading(false);
                return;
            }
    
            const from = startOfDay(costDateRange.from);
            const to = endOfDay(costDateRange.to || costDateRange.from);
    
            // **FIXED QUERY**: Step 1: Find all tasks completed in the date range (WITHOUT status filter in DB query).
            const tasksInDateRangeQuery = query(collection(db, 'tasks'),
                where('completionTimestamp', '>=', from.getTime()),
                where('completionTimestamp', '<=', to.getTime())
            );
            const tasksSnapshot = await getDocs(tasksInDateRangeQuery);
            // Client-side filter for 'Finalizada' status
            const tasksInPeriod = tasksSnapshot.docs
                .map(doc => doc.data() as CompletedTask)
                .filter(task => task.status === 'Finalizada');
    
            const otIdsWithActivity = [...new Set(tasksInPeriod.map(task => task.otId))];
            
            if (otIdsWithActivity.length === 0) {
                setCostOts([]);
                setCostTasksForOts({});
                setTotalCostOts(0);
                setIsCostLoading(false);
                return;
            }
            
            // Step 2: Query the 'ots' collection for those specific OTs, in chunks of 30.
            let otsInPeriod: OT[] = [];
            const chunkSize = 30;
            for (let i = 0; i < otIdsWithActivity.length; i += chunkSize) {
                const chunk = otIdsWithActivity.slice(i, i + chunkSize);
                const otQuery = query(collection(db, 'ots'), where('id', 'in', chunk));
                const otsSnapshot = await getDocs(otQuery);
                otsInPeriod.push(...otsSnapshot.docs.map(doc => doc.data() as OT));
            }
    
            // Step 3: Apply client-side filters (status, search).
            if (costStatusFilter !== 'all') {
                otsInPeriod = otsInPeriod.filter(ot => ot.status === costStatusFilter);
            }
            if (costSearchQuery) {
                const query = costSearchQuery.toLowerCase();
                otsInPeriod = otsInPeriod.filter(ot =>
                    ot.id.toLowerCase().includes(query) ||
                    ot.cliente?.toLowerCase().includes(query)
                );
            }
    
            setTotalCostOts(otsInPeriod.length);
    
            // Step 4: Paginate the filtered OTs.
            const startIndex = (costCurrentPage - 1) * COST_OTS_PER_PAGE;
            const paginatedOts = otsInPeriod.slice(startIndex, startIndex + COST_OTS_PER_PAGE);
            setCostOts(paginatedOts);
    
            // Step 5: Fetch tasks ONLY for the paginated OTs.
            if (paginatedOts.length > 0) {
                const paginatedOtIds = paginatedOts.map(ot => ot.id);
                const tasksForPaginatedOtsQuery = query(collection(db, 'tasks'), where('otId', 'in', paginatedOtIds));
                
                const tasksForOtsSnapshot = await getDocs(tasksForPaginatedOtsQuery);
                const tasksByOt: Record<string, CompletedTask[]> = {};
                tasksForOtsSnapshot.docs.forEach(doc => {
                    const task = doc.data() as CompletedTask;
                    if (task.status === 'Finalizada') { // ensure we only use finalized tasks for costs
                        if (!tasksByOt[task.otId]) tasksByOt[task.otId] = [];
                        tasksByOt[task.otId].push(task);
                    }
                });
                setCostTasksForOts(tasksByOt);
            } else {
                setCostTasksForOts({});
            }
            
            setIsCostLoading(false);
        };
    
        fetchCostData();
    }, [costDateRange, costStatusFilter, costSearchQuery, costCurrentPage]);
    
    useEffect(() => {
        setCostCurrentPage(1);
    }, [costDateRange, costStatusFilter, costSearchQuery]);


    const operatorPerformance = useMemo(() => {
        const performanceByOperator = operators.map(user => {
            const userTasks = operatorTasks.filter(t => t.userId === user.id);
            const userActivity = operatorActivity.filter(a => a.userId === user.id);

            if (userTasks.length === 0) {
                return { id: user.id, name: user.name, tasksCompleted: 0, avgPerformance: 'N/A', operativeTimeHours: 0, pausedTimeHours: 0, deadTimeHours: 0 };
            }

            const operativeTimeSeconds = userTasks.reduce((acc, task) => acc + task.actualTime, 0);
            const pausedTimeSeconds = userActivity.filter(p => p.type === 'pause').reduce((acc, p) => acc + (p.duration || 0), 0);
            const lunchTimeSeconds = userActivity.filter(p => p.type === 'lunch').reduce((acc, p) => acc + (p.duration || 0), 0);
            
            const workDays = new Set(userTasks.map(t => new Date(t.completionTimestamp).toDateString())).size;

            const totalWorkSeconds = workDays * WORKDAY_HOURS * 3600;
            const totalAccountedTime = operativeTimeSeconds + pausedTimeSeconds + lunchTimeSeconds;
            const deadTimeSeconds = Math.max(0, totalWorkSeconds - totalAccountedTime);
            
            const performanceScores: number[] = userTasks.map(task => getPerformanceRatio(task.suggestedTime, task.actualTime / 3600))
                .filter((r): r is number => r !== null);
            
            let avgPerformance = 'N/A';
            if (performanceScores.length > 0) {
                const avgRatio = performanceScores.reduce((acc, r) => acc + r, 0) / performanceScores.length;
                if (avgRatio < 0.90) avgPerformance = 'Eficiente';
                else if (avgRatio <= 1.10) avgPerformance = 'Normal';
                else avgPerformance = 'Lento';
            }

            return { 
                id: user.id, 
                name: user.name, 
                avatarUrl: user.avatarUrl, 
                tasksCompleted: userTasks.length, 
                avgPerformance, 
                operativeTimeHours: operativeTimeSeconds / 3600, 
                pausedTimeHours: (pausedTimeSeconds + lunchTimeSeconds) / 3600, 
                deadTimeHours: deadTimeSeconds / 3600 
            };
        });

        const sortedData = [...performanceByOperator].sort((a, b) => {
            const aValue = a[sortConfig.key];
            const bValue = b[sortConfig.key];
            
            if (sortConfig.key === 'avgPerformance') {
                 const score = { 'Eficiente': 1, 'Normal': 2, 'Lento': 3, 'N/A': 4 };
                 const comparison = score[aValue as keyof typeof score] - score[bValue as keyof typeof score];
                 return sortConfig.direction === 'asc' ? comparison : -comparison;
            }

            if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });

        return sortedData.filter(op => {
            if (performanceFilter === 'all') return true;
            return op.avgPerformance === performanceFilter;
        });

    }, [operatorTasks, operatorActivity, performanceFilter, sortConfig]);

     const handleSort = (key: SortableColumn) => {
        startTransition(() => {
            setSortConfig(prev => ({
                key,
                direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
            }));
        });
    };

    const handleExportPDF = () => {
        const doc = new jsPDF();
        
        const fromDate = operatorDateRange?.from ? format(operatorDateRange.from, "dd/MM/yyyy") : 'N/A';
        const toDate = operatorDateRange?.to ? format(operatorDateRange.to, "dd/MM/yyyy") : 'N/A';

        doc.setFontSize(18);
        doc.text("Informe de Rendimiento por Operario", 14, 22);
        doc.setFontSize(11);
        doc.setTextColor(100);
        doc.text(`Período analizado: ${fromDate} - ${toDate}`, 14, 30);

        const tableColumn = ["Operario", "Tareas Completadas", "T. Operativo", "T. en Pausa", "T. Muerto", "Rendimiento"];
        const tableRows: (string|number)[][] = [];

        operatorPerformance.forEach(op => {
            const opData = [
                op.name,
                op.tasksCompleted,
                formatHoursAndMinutes(op.operativeTimeHours),
                formatHoursAndMinutes(op.pausedTimeHours),
                formatHoursAndMinutes(op.deadTimeHours),
                op.avgPerformance
            ];
            tableRows.push(opData);
        });

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 35,
        });

        doc.save('informe-rendimiento-operarios.pdf');
    };

    const SortableHeader = ({ columnKey, label, className }: { columnKey: SortableColumn, label: string, className?: string }) => {
        const isSorted = sortConfig.key === columnKey;
        return (
            <TableHead className={cn("cursor-pointer hover:bg-muted/50", className)} onClick={() => handleSort(columnKey)}>
                <div className="flex items-center gap-2">
                    {label}
                    {isSorted ? (
                        sortConfig.direction === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />
                    ) : <ChevronsUpDown className="h-4 w-4 opacity-50" />}
                </div>
            </TableHead>
        );
    };

    const summaryData = useMemo(() => {
        if (kpiTasks.length === 0) {
            return {
                overallPerformance: "N/A", mostEfficient: { name: "N/A" }, leastEfficient: { name: "N/A" },
                completedOts: 0, totalOtsInPeriod: 0,
            };
        }

        const performanceRatios = kpiTasks.map(t => getPerformanceRatio(t.suggestedTime, t.actualTime/3600)).filter((r): r is number => r !== null);
        const avgRatio = performanceRatios.length > 0 ? performanceRatios.reduce((a, b) => a + b, 0) / performanceRatios.length : 1;
        const overallPerformance = avgRatio < 0.9 ? 'Eficiente' : avgRatio <= 1.1 ? 'Normal' : 'Lento';

        const perfByOp = operators.map(user => {
            const userTasks = kpiTasks.filter(t => t.userId === user.id);
            if (userTasks.length === 0) return null;
            const perfScores = userTasks.map(task => getPerformanceRatio(task.suggestedTime, task.actualTime/3600)).filter((r): r is number => r !== null);
            if (perfScores.length === 0) return null;
            const avgRatio = perfScores.reduce((acc, r) => acc + r, 0) / perfScores.length;
            return { name: user.name, avgRatio };
        }).filter((op): op is NonNullable<typeof op> => op !== null);
        perfByOp.sort((a,b) => a.avgRatio - b.avgRatio);

        const otsInPeriodIds = [...new Set(kpiTasks.map(t => t.otId))];
        const otsInPeriod = allOts.filter(ot => otsInPeriodIds.includes(ot.id));

        const completedOtsCount = otsInPeriod.filter(ot => ot.status === 'Finalizado').length;

        return {
            overallPerformance,
            mostEfficient: perfByOp.length > 0 ? perfByOp[0] : { name: "N/A" },
            leastEfficient: perfByOp.length > 0 ? perfByOp[perfByOp.length - 1] : { name: "N/A" },
            completedOts: completedOtsCount,
            totalOtsInPeriod: otsInPeriod.length,
        }

    }, [kpiTasks, allOts]);

    const otHighlightsData = useMemo(() => {
        if (otHighlightsTasks.length === 0) {
            return { topOt: null, slowestOt: null };
        }
        
        const otsInPeriod = [...new Set(otHighlightsTasks.map(t => t.otId))];
        const otPerformances = otsInPeriod.map(otId => {
            const otDetails = allOts.find(ot => ot.id === otId);
            if (!otDetails) return null;
            const tasksForOt = otHighlightsTasks.filter(t => t.otId === otId);
            const totalRealTime = tasksForOt.reduce((acc, t) => acc + (t.actualTime / 3600), 0);
            const totalExpectedTime = tasksForOt.reduce((acc, t) => acc + (t.suggestedTime ?? 0), 0);
            const ratio = getPerformanceRatio(totalExpectedTime, totalRealTime);
            if (ratio === null) return null;
            return { id: otId, cliente: otDetails.cliente, realTime: totalRealTime, expectedTime: totalExpectedTime, ratio: ratio };
        }).filter((ot): ot is NonNullable<typeof ot> => ot !== null);

        otPerformances.sort((a, b) => a.ratio - b.ratio);
        
        return {
             topOt: otPerformances.length > 0 ? otPerformances[0] : null,
             slowestOt: otPerformances.length > 0 ? otPerformances[otPerformances.length - 1] : null,
        }
    }, [otHighlightsTasks, allOts]);

    
    const costAnalysisData = useMemo(() => {
        return costOts.map(otDetails => {
            const tasksForThisOt = costTasksForOts[otDetails.id] || [];
            if (tasksForThisOt.length === 0) return { ...otDetails, breakdown: [], totalActualTime: 0, totalActualCost: 0, totalIdealTime: 0, totalIdealCost: 0 };
            
            const breakdownByTask = tasksForThisOt.map(task => {
                 const user = userDatabase.users.find(u => u.id === task.userId);
                 if (!user) return null;

                 const actualTimeHours = Math.max(0, task.actualTime / 3600);
                 const idealTimeHours = Math.max(0, task.suggestedTime || 0);
                 const ratePerHour = Math.max(0, user.ratePerHour || 0);

                 return {
                     userName: user.name,
                     taskName: availableTasks.find(t => t.id === task.details.task)?.label || 'N/A',
                     actualTime: actualTimeHours,
                     actualCost: actualTimeHours * ratePerHour,
                     idealTime: idealTimeHours,
                     idealCost: idealTimeHours * ratePerHour,
                 }
            }).filter((item): item is NonNullable<typeof item> => item !== null);

            const totals = breakdownByTask.reduce((acc, task) => {
                acc.totalActualTime += task.actualTime;
                acc.totalActualCost += task.actualCost;
                acc.totalIdealTime += task.idealTime;
                acc.totalIdealCost += task.idealCost;
                return acc;
            }, { totalActualTime: 0, totalActualCost: 0, totalIdealTime: 0, totalIdealCost: 0 });

            return {
                ...otDetails,
                ...totals,
                breakdown: breakdownByTask,
            };
        });

    }, [costOts, costTasksForOts]);
    
    const totalCostPages = Math.ceil(totalCostOts / COST_OTS_PER_PAGE);

    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Informe de Rendimiento</h1>
                <p className="text-muted-foreground">
                    Resumen de la actividad y eficiencia de la planta.
                </p>
            </div>
            
            <Card>
                 <CardHeader>
                    <div className='flex flex-col md:flex-row md:justify-between md:items-start gap-4'>
                        <div>
                            <CardTitle>Resumen del Período</CardTitle>
                            <CardDescription>Indicadores clave de rendimiento para el rango de fechas seleccionado.</CardDescription>
                        </div>
                         <div className="flex flex-col sm:flex-row items-center gap-2">
                             <DateRangePicker dateRange={kpiDateRange} onDateRangeChange={(range) => startTransition(() => setKpiDateRange(range))} />
                         </div>
                    </div>
                 </CardHeader>
                 <CardContent>
                     {isPending ? (
                         <div className="flex justify-center items-center h-40"><Loader2 className="h-8 w-8 animate-spin" /></div>
                     ) : (
                         <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Rendimiento General</CardTitle>
                                    <Badge variant="default" className={getPerformanceColor(summaryData.overallPerformance)}>{summaryData.overallPerformance}</Badge>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{summaryData.overallPerformance}</div>
                                    <p className="text-xs text-muted-foreground">Promedio del período</p>
                                </CardContent>
                            </Card>
                             <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">OTs Finalizadas</CardTitle>
                                    <Trophy className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{summaryData.completedOts} / {summaryData.totalOtsInPeriod}</div>
                                    <p className="text-xs text-muted-foreground">
                                       {summaryData.totalOtsInPeriod > 0 ? `${((summaryData.completedOts/summaryData.totalOtsInPeriod)*100).toFixed(0)}% completadas en período` : 'Sin datos'}
                                    </p>
                                </CardContent>
                            </Card>
                             <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Top Rendimiento</CardTitle>
                                    <Star className="h-4 w-4 text-yellow-400" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold truncate">{summaryData.mostEfficient.name}</div>
                                    <p className="text-xs text-muted-foreground">Más eficiente del período</p>
                                </CardContent>
                            </Card>
                             <Card>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">A Mejorar</CardTitle>
                                    <TrendingDown className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold truncate">{summaryData.leastEfficient.name}</div>
                                    <p className="text-xs text-muted-foreground">Con mayor tiempo promedio</p>
                                </CardContent>
                            </Card>
                        </div>
                     )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row gap-4 justify-between items-start">
                        <div>
                            <CardTitle>Rendimiento por Operario</CardTitle>
                            <CardDescription>Análisis individual de eficiencia en el período seleccionado.</CardDescription>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                            <Select value={performanceFilter} onValueChange={(value) => startTransition(() => setPerformanceFilter(value))}>
                                <SelectTrigger className="w-full sm:w-[180px]">
                                    <SelectValue placeholder="Filtrar por rendimiento" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos</SelectItem>
                                    <SelectItem value="Eficiente">Eficiente</SelectItem>
                                    <SelectItem value="Normal">Normal</SelectItem>
                                    <SelectItem value="Lento">Lento</SelectItem>
                                </SelectContent>
                            </Select>
                            <DateRangePicker dateRange={operatorDateRange} onDateRangeChange={(range) => startTransition(() => setOperatorDateRange(range))} />
                            <Button variant="outline" size="sm" onClick={handleExportPDF} className="h-10">
                                <FileDown className="mr-2 h-4 w-4" />
                                Exportar
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {isPending ? (
                        <div className="flex justify-center items-center h-40"><Loader2 className="h-8 w-8 animate-spin" /></div>
                    ) : (
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Operario</TableHead>
                                    <SortableHeader columnKey="tasksCompleted" label="Tareas" />
                                    <SortableHeader columnKey="operativeTimeHours" label="T. Operativo" />
                                    <TableHead className="hidden md:table-cell">T. en Pausa</TableHead>
                                    <SortableHeader columnKey="deadTimeHours" label="T. Muerto" className="hidden md:table-cell" />
                                    <SortableHeader columnKey="avgPerformance" label="Rendimiento" />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {operatorPerformance.length > 0 ? operatorPerformance.map(op => (
                                    <TableRow key={op.id}>
                                        <TableCell>
                                            <Link href={`/dashboard/admin/users/${op.id}`} className="flex items-center gap-2 hover:underline">
                                                <Avatar className="h-8 w-8">
                                                    <AvatarImage src={op.avatarUrl || `https://placehold.co/150x150/CCCCCC/FFFFFF.png?text=${op.name.substring(0, 2)}`} data-ai-hint="user avatar" />
                                                    <AvatarFallback>{op.name.substring(0, 2)}</AvatarFallback>
                                                </Avatar>
                                                <span className="font-medium">{op.name}</span>
                                            </Link>
                                        </TableCell>
                                        <TableCell>{op.tasksCompleted}</TableCell>
                                        <TableCell>{formatHoursAndMinutes(op.operativeTimeHours)}</TableCell>
                                        <TableCell className="hidden md:table-cell">{formatHoursAndMinutes(op.pausedTimeHours)}</TableCell>
                                        <TableCell className="hidden md:table-cell">{formatHoursAndMinutes(op.deadTimeHours)}</TableCell>
                                        <TableCell>
                                            {op.avgPerformance !== 'N/A' ? (
                                                <Badge className={getPerformanceColor(op.avgPerformance)}>{op.avgPerformance}</Badge>
                                            ) : ( <span className="text-muted-foreground">N/A</span> )}
                                        </TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center">
                                            No hay datos para el período o filtros seleccionados.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                    )}
                </CardContent>
            </Card>

             <Card>
                <CardHeader>
                    <div className='flex flex-col md:flex-row md:justify-between md:items-start gap-4'>
                        <div>
                            <CardTitle>Órdenes de Trabajo Destacadas</CardTitle>
                            <CardDescription>Las OTs con mejor y peor rendimiento del período seleccionado.</CardDescription>
                        </div>
                        <DateRangePicker dateRange={otHighlightsDateRange} onDateRangeChange={(range) => startTransition(() => setOtHighlightsDateRange(range))} />
                    </div>
                </CardHeader>
                 <CardContent className="grid md:grid-cols-2 gap-6">
                     {isPending ? (
                         <div className="md:col-span-2 flex justify-center items-center h-24"><Loader2 className="h-8 w-8 animate-spin" /></div>
                     ) : (
                         <>
                             {otHighlightsData.topOt ? (
                                 <div className="p-4 rounded-lg bg-green-50 border border-green-200">
                                     <h4 className="font-semibold text-green-800 flex items-center gap-2"><TrendingUp />OT más eficiente: {otHighlightsData.topOt.id} ({otHighlightsData.topOt.cliente})</h4>
                                     <div className="flex items-center gap-4 text-sm mt-2">
                                         <span><Clock className="inline h-4 w-4 mr-1" />{formatHoursAndMinutes(otHighlightsData.topOt.realTime)} / {formatHoursAndMinutes(otHighlightsData.topOt.expectedTime)}</span>
                                         <Badge variant="default" className={getPerformanceColor('Eficiente')}>Eficiente</Badge>
                                     </div>
                                 </div>
                             ) : (
                                 <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center text-muted-foreground">
                                    <ServerCrash className="mr-2 h-4 w-4" /> Sin datos para OT eficiente.
                                 </div>
                             )}
                              {otHighlightsData.slowestOt ? (
                                 <div className="p-4 rounded-lg bg-red-50 border border-red-200">
                                     <h4 className="font-semibold text-red-800 flex items-center gap-2"><TrendingDown />OT con mayor demora: {otHighlightsData.slowestOt.id} ({otHighlightsData.slowestOt.cliente})</h4>
                                     <div className="flex items-center gap-4 text-sm mt-2">
                                         <span><Clock className="inline h-4 w-4 mr-1" />{formatHoursAndMinutes(otHighlightsData.slowestOt.realTime)} / {formatHoursAndMinutes(otHighlightsData.slowestOt.expectedTime)}</span>
                                         <Badge variant="default" className={getPerformanceColor('Lento')}>Lento</Badge>
                                     </div>
                                 </div>
                              ) : (
                                  <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center text-muted-foreground">
                                     <ServerCrash className="mr-2 h-4 w-4" /> Sin datos para OT con demora.
                                 </div>
                              )}
                         </>
                     )}
                 </CardContent>
            </Card>

             <Card>
                <CardHeader>
                     <div className="flex flex-col md:flex-row gap-4 justify-between items-start">
                        <div>
                            <CardTitle>Análisis de Costos por OT</CardTitle>
                            <CardDescription>Comparación de costos y tiempos reales vs. ideales para cada OT.</CardDescription>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                            <div className="relative w-full sm:w-auto">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="search"
                                    placeholder="Buscar OT o cliente..."
                                    className="pl-8 sm:w-[200px]"
                                    value={costSearchQuery}
                                    onChange={(e) => setCostSearchQuery(e.target.value)}
                                />
                            </div>
                           <Select value={costStatusFilter} onValueChange={(value) => setCostStatusFilter(value)}>
                                <SelectTrigger className="w-full sm:w-[180px]">
                                    <SelectValue placeholder="Filtrar por estado" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todos los estados</SelectItem>
                                    <SelectItem value="Ingresado">Ingresado</SelectItem>
                                    <SelectItem value="En Proceso">En Proceso</SelectItem>
                                    <SelectItem value="Finalizado">Finalizado</SelectItem>
                                </SelectContent>
                            </Select>
                            <DateRangePicker dateRange={costDateRange} onDateRangeChange={(range) => setCostDateRange(range)} />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                     {(isCostLoading || isPending) ? (
                         <div className="flex justify-center items-center h-40"><Loader2 className="h-8 w-8 animate-spin" /></div>
                     ) : (
                         <Accordion type="single" collapsible className="w-full">
                            {costAnalysisData.length > 0 ? costAnalysisData.map(ot => (
                                <AccordionItem value={ot.id} key={ot.id}>
                                    <AccordionTrigger>
                                        <div className="grid grid-cols-2 md:grid-cols-5 items-center w-full pr-4 text-sm text-left">
                                            <div className="font-mono font-semibold col-span-2 md:col-span-1 space-y-1">
                                                <div className='flex items-center gap-2 flex-wrap'>
                                                    {ot.id} 
                                                    <Badge variant="outline" className={cn("ml-2", getStatusColor(ot.status))}>{ot.status}</Badge>
                                                </div>
                                                <div className="text-muted-foreground font-sans font-normal truncate">
                                                    {ot.cliente}
                                                </div>
                                                <div className="text-muted-foreground font-sans text-xs font-normal hidden sm:block">
                                                    {ot.type} - {ot.power} - {ot.rpm} RPM
                                                </div>
                                            </div>
                                            <div className="hidden md:block text-center"><span className='text-muted-foreground'>T. Real</span><br/>{formatHoursAndMinutes(ot.totalActualTime)}</div>
                                            <div className="hidden md:block text-center"><span className='text-muted-foreground'>C. Real</span><br/>{formatCurrency(ot.totalActualCost)}</div>
                                            <div className="hidden md:block text-center"><span className='text-muted-foreground'>T. Ideal</span><br/>{formatHoursAndMinutes(ot.totalIdealTime)}</div>
                                            <div className="hidden md:block text-center"><span className='text-muted-foreground'>C. Ideal</span><br/>{formatCurrency(ot.totalIdealCost)}</div>
                                            <div className='block md:hidden col-span-2 text-left mt-2'>
                                                <p><strong>Costo Real:</strong> {formatCurrency(ot.totalActualCost)} ({formatHoursAndMinutes(ot.totalActualTime)})</p>
                                                <p><strong>Costo Ideal:</strong> {formatCurrency(ot.totalIdealCost)} ({formatHoursAndMinutes(ot.totalIdealTime)})</p>
                                            </div>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-2 bg-muted/50 rounded-md">
                                        <div className="overflow-x-auto">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Operario</TableHead>
                                                        <TableHead>Tarea</TableHead>
                                                        <TableHead>T. Empleado</TableHead>
                                                        <TableHead>Costo</TableHead>
                                                        <TableHead>T. Ideal</TableHead>
                                                        <TableHead>Costo Ideal</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {ot.breakdown.map((task, index) => (
                                                        <TableRow key={index}>
                                                            <TableCell>{task.userName}</TableCell>
                                                            <TableCell>{task.taskName}</TableCell>
                                                            <TableCell>{formatHoursAndMinutes(task.actualTime)}</TableCell>
                                                            <TableCell>{formatCurrency(task.actualCost)}</TableCell>
                                                            <TableCell>{formatHoursAndMinutes(task.idealTime)}</TableCell>
                                                            <TableCell>{formatCurrency(task.idealCost)}</TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </AccordionContent>
                                </AccordionItem>
                            )) : (
                                <div className="text-center text-muted-foreground py-10">
                                    No hay datos de costos para el período o filtros seleccionados.
                                </div>
                            )}
                         </Accordion>
                     )}
                </CardContent>
                 {totalCostPages > 1 && (
                    <CardFooter className="flex items-center justify-end space-x-2 py-4 border-t">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCostCurrentPage(prev => Math.max(prev - 1, 1))}
                            disabled={costCurrentPage === 1}
                        >
                            Anterior
                        </Button>
                        <span className="text-sm text-muted-foreground">
                            Página {costCurrentPage} de {totalCostPages}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCostCurrentPage(prev => Math.min(prev + 1, totalCostPages))}
                            disabled={costCurrentPage === totalCostPages}
                        >
                            Siguiente
                        </Button>
                    </CardFooter>
                )}
            </Card>

        </div>
    )
}

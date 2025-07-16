
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Clock, Edit, Users, Building, Briefcase, User, FileUp, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { formatHoursAndMinutes } from '@/lib/utils';
import { availableTasks, hpOptions } from '@/lib/constants';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { IdealTimeImporter } from '@/components/ideal-time-importer';
import type { OT } from '../ots/page';
import { initialOts } from '@/lib/mock-data';

// --- START: MOCK DATA (re-using some logic from other pages for consistency) ---
const operatorNames = [
    'PAEZ ALBERTO', 'PAEZ GABRIEL', 'OSCARI LUIS', 'PEDERNERA WALTER', 'SANCHEZ GONZALO',
    'CORONEL DANIEL', 'NUÑEZ VICTOR', 'FIGUEROA EMMANUEL', 'LEGUIZAMON GONZALO', 'GRAMAJO MATIAS',
    'PEDERNERA MATIAS', 'ARROYO JONATHAN', 'PEDERNERA FERMIN', 'RODRIGUEZ LEANDRO', 'MIANA GABRIEL'
];

const users = [
    { id: 'admin01', name: 'Admin', role: 'Administrador' },
    ...operatorNames.map((name, i) => ({
        id: `user${String(i + 1).padStart(2, '0')}`,
        name: name,
        role: 'Operario',
    })),
];

// --- END: MOCK DATA ---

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
        case 'En Proceso': return "bg-blue-500 text-white";
        case 'Pausada': return "bg-orange-500 text-white";
        case 'Finalizado': return "bg-green-700 text-white";
        case 'Ingresado': return "bg-gray-700 text-white";
        default: return "bg-gray-400";
    }
};

const getPerformanceFromTimes = (idealTime: number | null, actualTime: number | null) => {
    if (actualTime === null || idealTime === null || idealTime === 0) return 'N/A';
    
    const ratio = actualTime / idealTime;
    if (ratio < 0.90) return 'Eficiente';
    if (ratio <= 1.10) return 'Normal';
    return 'Lento';
}

type LiveViewFilter = 'general' | 'sector' | 'ot' | 'usuario';

const OT_STORAGE_KEY = 'ots_data';


const LiveTaskCard = ({ task }: { task: any }) => {
    return (
        <Card key={task.userId} className="flex flex-col justify-between">
            <CardHeader className="flex flex-row items-center gap-4 pb-2">
                <Avatar>
                    <AvatarImage src={`https://i.pravatar.cc/40?u=${task.userId}`} data-ai-hint="user avatar" />
                    <AvatarFallback>{task.userName.substring(0, 2)}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="font-semibold">{task.userName}</p>
                    <p className="text-xs text-muted-foreground">{task.otNumber} - {task.clientName}</p>
                </div>
            </CardHeader>
            <CardContent className="space-y-2">
                    <p className="font-medium">{task.taskName}</p>
                    <div className="flex items-center justify-between text-sm">
                        <Badge variant="default" className={getStatusColor(task.status)}>{task.status}</Badge>
                        <Badge variant="default" className={getPerformanceColor(task.performance)}>{task.performance}</Badge>
                    </div>
            </CardContent>
        </Card>
    )
}

export default function AdminDashboardPage() {
    const [ots, setOts] = useState<OT[]>([]);
    const [completedTasks, setCompletedTasks] = useState<any[]>([]); // Assuming completed tasks would come from a data source
    const [idealTimesData, setIdealTimesData] = useState<any[]>([]);

    const [filter, setFilter] = useState<LiveViewFilter>('general');
    const [importDialogOpen, setImportDialogOpen] = useState(false);
    const [liveSearchQuery, setLiveSearchQuery] = useState('');

     // Load OTs from localStorage on initial render
    useEffect(() => {
        try {
            const storedOts = localStorage.getItem(OT_STORAGE_KEY);
            const loadedOts = storedOts ? JSON.parse(storedOts) : initialOts;
            setOts(loadedOts);

            // TODO: In a real app, completed tasks and ideal times would be fetched from a DB.
            // For now, we'll generate some mock data based on loaded OTs.
            const { generatedTasks, generatedIdealTimes } = generateMockDataForAdmin(loadedOts);
            setCompletedTasks(generatedTasks);
            setIdealTimesData(generatedIdealTimes);

        } catch (error) {
            console.error("Failed to access localStorage:", error);
            setOts(initialOts);
             const { generatedTasks, generatedIdealTimes } = generateMockDataForAdmin(initialOts);
            setCompletedTasks(generatedTasks);
            setIdealTimesData(generatedIdealTimes);
        }
    }, []);

    const enrichedLiveTasks = ots.filter(ot => ot.status === 'En Proceso').map(ot => {
        // This is a placeholder for a real live task system.
        // We'll randomly assign a user and a task from the OT.
        const user = users[Math.floor(Math.random() * users.length)];
        const taskLabel = availableTasks.find(t => t.id === ot.tasks?.[0])?.label || 'Tarea no definida';
        return {
            userId: user.id,
            userName: user.name,
            otNumber: ot.id,
            clientName: ot.cliente,
            taskName: taskLabel,
            status: 'En curso',
            performance: 'Normal', // Placeholder
            startTime: '08:03', // Placeholder
            sector: taskLabel.includes('Bobinado') ? 'Bobinado' : 'Mecánica', // Placeholder
        };
    });


    const filteredLiveTasks = enrichedLiveTasks.filter(task => {
        if (!liveSearchQuery) return true;
        const query = liveSearchQuery.toLowerCase();
        return (
            task.otNumber.toLowerCase().includes(query) ||
            task.userName.toLowerCase().includes(query) ||
            task.clientName?.toLowerCase().includes(query)
        );
    });

    const workOrders = ots.map(ot => {
        // This is a simplified calculation. A real app would aggregate completed task data.
        const totalExpectedTime = (ot.tasks?.length || 0) * 4; // Placeholder
        const totalRealTime = totalExpectedTime * (0.8 + Math.random() * 0.4); // Placeholder
        const ratio = totalRealTime / totalExpectedTime;
        let performance;
        if (ratio < 0.9) {
            performance = 'Eficiente';
        } else if (ratio <= 1.1) {
            performance = 'Normal';
        } else {
            performance = 'Lento';
        }
        
        return {
            id: ot.id,
            tasks: [], // Placeholder for real task data
            totalExpectedTime,
            totalRealTime,
            performance,
            status: ot.status,
            interventions: [users[1].name, users[2].name] // Placeholder
        };
    });

    const renderLiveView = () => {
        const liveTasks = filteredLiveTasks;
        switch (filter) {
            case 'sector':
                const tasksBySector: Record<string, typeof liveTasks> = liveTasks.reduce((acc, task) => {
                    (acc[task.sector] = acc[task.sector] || []).push(task);
                    return acc;
                }, {});
                return (
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {Object.entries(tasksBySector).map(([sector, tasks]) => (
                            <div key={sector}>
                                <h3 className="text-lg font-semibold mb-3">{sector}</h3>
                                <div className="space-y-4">
                                    {tasks.map(task => <LiveTaskCard key={`${task.userId}-${task.otNumber}`} task={task} />)}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            case 'ot':
                const tasksByOt: Record<string, typeof liveTasks> = liveTasks.reduce((acc, task) => {
                    (acc[task.otNumber] = acc[task.otNumber] || []).push(task);
                    return acc;
                }, {});
                return (
                     <div className="space-y-6">
                        {Object.entries(tasksByOt).map(([ot, tasks]) => (
                            <div key={ot}>
                                <h3 className="text-lg font-semibold mb-3 font-mono">{ot}</h3>
                                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {tasks.map(task => <LiveTaskCard key={`${task.userId}-${task.otNumber}`} task={task} />)}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            case 'usuario':
                 const tasksByUser: Record<string, typeof liveTasks> = liveTasks.reduce((acc, task) => {
                    (acc[task.userName] = acc[task.userName] || []).push(task);
                    return acc;
                }, {});
                 return (
                     <div className="space-y-6">
                        {Object.entries(tasksByUser).map(([userName, tasks]) => (
                            <div key={userName}>
                                <h3 className="text-lg font-semibold mb-3">{userName}</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                    {tasks.map(task => <LiveTaskCard key={`${task.userId}-${task.otNumber}`} task={task} />)}
                                </div>
                            </div>
                        ))}
                    </div>
                );
            case 'general':
            default:
                if (liveTasks.length === 0) {
                    return (
                        <div className="text-center text-muted-foreground py-10">
                            <p>{liveSearchQuery ? "No se encontraron tareas con el criterio de búsqueda." : "No hay tareas en curso."}</p>
                        </div>
                    );
                }
                return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {liveTasks.map(task => <LiveTaskCard key={`${task.userId}-${task.otNumber}`} task={task} />)}
                        <Card className="border-dashed flex items-center justify-center">
                            <div className="text-center text-muted-foreground">
                                <Users className="mx-auto h-8 w-8 mb-2" />
                                <p>{users.length - 1 - liveTasks.length} operarios inactivos o en tareas no registradas.</p>
                            </div>
                        </Card>
                    </div>
                );
        }
    };


    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div>
                <h1 className="text-3xl font-headline font-bold">Panel de Administrador</h1>
                <p className="text-muted-foreground">
                    Supervisión en tiempo real y gestión general de la planta.
                </p>
            </div>

            {/* Live Status Panel */}
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div>
                            <CardTitle>Plano en Vivo de la Empresa</CardTitle>
                            <CardDescription>Estado actual de los operarios y tareas en curso.</CardDescription>
                        </div>
                         <div className="flex flex-col sm:flex-row gap-2">
                             <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="search"
                                    placeholder="Buscar OT, operario, cliente..."
                                    className="pl-8 sm:w-[300px]"
                                    value={liveSearchQuery}
                                    onChange={(e) => setLiveSearchQuery(e.target.value)}
                                />
                            </div>
                            <Select onValueChange={(value) => setFilter(value as LiveViewFilter)} defaultValue="general">
                                <SelectTrigger className="w-full md:w-[200px]">
                                    <SelectValue placeholder="Filtrar vista..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="general"><Building className="inline h-4 w-4 mr-2"/>Vista General</SelectItem>
                                    <SelectItem value="sector"><Briefcase className="inline h-4 w-4 mr-2"/>Por Sector</SelectItem>
                                    <SelectItem value="ot"><Briefcase className="inline h-4 w-4 mr-2"/>Por OT</SelectItem>
                                    <SelectItem value="usuario"><User className="inline h-4 w-4 mr-2"/>Por Usuario</SelectItem>
                                </SelectContent>
                            </Select>
                         </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {renderLiveView()}
                </CardContent>
            </Card>
            
            {/* Work Orders Summary */}
            <Card>
                <CardHeader>
                    <CardTitle>Resumen de Órdenes de Trabajo</CardTitle>
                    <CardDescription>Seguimiento del progreso y rendimiento general por OT.</CardDescription>
                </CardHeader>
                <CardContent>
                     <Accordion type="single" collapsible className="w-full">
                        {workOrders.map(ot => ot && (
                            <AccordionItem value={ot.id} key={ot.id}>
                                <AccordionTrigger>
                                    <div className="flex items-center justify-between w-full pr-4">
                                        <div className="flex items-center gap-4">
                                            <span className="font-mono font-semibold">{ot.id}</span>
                                            <Badge variant="outline" className={getStatusColor(ot.status)}>{ot.status}</Badge>
                                        </div>
                                        <div className="flex items-center gap-4 text-sm">
                                            <span><Clock className="inline h-4 w-4 mr-1" />{formatHoursAndMinutes(ot.totalRealTime)} / {formatHoursAndMinutes(ot.totalExpectedTime)}</span>
                                            <Badge variant="default" className={getPerformanceColor(ot.performance)}>{ot.performance}</Badge>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="p-4 bg-muted/50 rounded-md">
                                    <h4 className="font-semibold mb-2">Detalles de la OT:</h4>
                                    <div className='mb-4'>
                                        <p className='text-sm'><Users className="inline h-4 w-4 mr-1" /> <strong>Intervinieron:</strong> {ot.interventions.join(', ')}</p>
                                         <p className='text-sm'><Clock className="inline h-4 w-4 mr-1" /> <strong>Estado:</strong> <Badge variant="outline" className={getStatusColor(ot.status)}>{ot.status}</Badge></p>
                                    </div>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Tarea</TableHead>
                                                <TableHead>Usuario</TableHead>
                                                <TableHead>T. Real</TableHead>
                                                <TableHead>T. Esperado</TableHead>
                                                <TableHead>Rendimiento</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {ot.tasks.map((task: any) => (
                                                <TableRow key={task.id}>
                                                    <TableCell>{task.taskName}</TableCell>
                                                    <TableCell>{task.userName}</TableCell>
                                                    <TableCell>{formatHoursAndMinutes(task.realTime)}</TableCell>
                                                    <TableCell>{formatHoursAndMinutes(task.expectedTime)}</TableCell>
                                                    <TableCell><Badge variant="default" className={getPerformanceColor(task.performance)}>{task.performance}</Badge></TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                     </Accordion>
                </CardContent>
            </Card>

            {/* Ideal Times Table */}
             <Card>
                <CardHeader className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div>
                        <CardTitle>Gestión de Tiempos Ideales</CardTitle>
                        <CardDescription>Modificar los tiempos de trabajo sugeridos y comparar con promedios reales.</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
                            <DialogTrigger asChild>
                                <Button variant="outline"><FileUp className="mr-2 h-4 w-4" /> Importar Tiempos</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Importar Tiempos Ideales desde Excel</DialogTitle>
                                    <DialogDescription>
                                        Suba un archivo .xlsx para cargar o actualizar los tiempos ideales en lote.
                                    </DialogDescription>
                                </DialogHeader>
                                <IdealTimeImporter onImport={() => {
                                    // In a real app, you would re-fetch or update the state.
                                    // For now, we just close the dialog.
                                    setImportDialogOpen(false);
                                }}/>
                            </DialogContent>
                        </Dialog>
                         <Button>Agregar Nuevo Tiempo</Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Potencia (HP)</TableHead>
                                <TableHead>Tarea</TableHead>
                                <TableHead>Tiempo Sugerido</TableHead>
                                <TableHead>Promedio Real</TableHead>
                                <TableHead className="text-right">Acción</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                           {idealTimesData.map((item, index) => {
                               const avgPerformance = getPerformanceFromTimes(item.time, item.averageTime);
                               return (
                                <TableRow key={index}>
                                   <TableCell>{item.hp}</TableCell>
                                   <TableCell>{item.task}</TableCell>
                                   <TableCell><Input className="max-w-[120px]" defaultValue={formatHoursAndMinutes(item.time)} /></TableCell>
                                   <TableCell>
                                        {item.averageTime !== null ? (
                                             <div className="flex items-center gap-2">
                                                <span>{formatHoursAndMinutes(item.averageTime)}</span>
                                                <Badge variant="default" className={getPerformanceColor(avgPerformance)}>{avgPerformance}</Badge>
                                             </div>
                                        ) : (
                                            <span className="text-muted-foreground">N/A</span>
                                        )}
                                   </TableCell>
                                   <TableCell className="text-right">
                                       <Button variant="ghost" size="sm"><Edit className="h-4 w-4 mr-2" />Guardar</Button>
                                   </TableCell>
                               </TableRow>
                           );
                        })}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

        </div>
    );
}


function generateMockDataForAdmin(ots: OT[]) {
    // Function to generate random tasks for users
    const generateUserTasks = () => {
        let allTasks: any[] = [];
        users.slice(1).forEach(user => { // All users except admin
            for (let i = 0; i < 5; i++) { // Generate a few tasks per user for demo
                const taskDef = availableTasks[Math.floor(Math.random() * availableTasks.length)];
                const ot = ots[Math.floor(Math.random() * ots.length)];
                const expectedTime = Math.random() * 8 + 1; // 1 to 9 hours (decimal)
                const performanceFactor = 0.7 + Math.random() * 0.8; // 0.7 to 1.5
                const realTime = expectedTime * performanceFactor;
                const ratio = realTime / expectedTime;
                let performance;
                if (ratio < 0.9) {
                    performance = 'Eficiente';
                } else if (ratio <= 1.1) {
                    performance = 'Normal';
                } else {
                    performance = 'Lento';
                }
                
                allTasks.push({
                    id: `${user.id}-task-${i}`,
                    userId: user.id,
                    userName: user.name,
                    otNumber: ot.id,
                    hp: ot.power,
                    taskName: taskDef.label,
                    expectedTime,
                    realTime,
                    performance,
                    status: 'Finalizada',
                    date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toLocaleDateString('es-AR')
                });
            }
        });
        return allTasks;
    };

    const completedTasks = generateUserTasks();

    const idealTimesRaw: Record<string, Record<string, number>> = {
      '0.5 HP': { 'Desarmado y presupuesto': 0.5, 'Cortado y Aislado': 1.5, 'Bobinado': 3.5, 'Armado / ensayos': 1.5, 'Raspado y Armado Bornera': 0.58, 'Pintura': 0.5, 'Barnizado': 0.25 },
      '10 HP': { 'Desarmado y presupuesto': 1.0, 'Cortado y Aislado': 2.5, 'Bobinado': 5.0, 'Armado / ensayos': 2.5, 'Raspado y Armado Bornera': 0.75, 'Pintura': 0.67, 'Barnizado': 0.5 },
      '25 HP': { 'Desarmado y presupuesto': 1.5, 'Cortado y Aislado': 3.5, 'Bobinado': 9.0, 'Armado / ensayos': 3.5, 'Raspado y Armado Bornera': 1.0, 'Pintura': 1.0, 'Barnizado': 0.67 },
      '7.5 HP': { 'Desarmado y presupuesto': 1.0, 'Cortado y Aislado': 2.0, 'Bobinado': 5.0, 'Armado / ensayos': 2.5, 'Raspado y Armado Bornera': 0.75, 'Pintura': 0.67, 'Barnizado': 0.5 },
    };

    const idealTimesData = hpOptions.flatMap(hp => 
        availableTasks.map(task => {
            const time = idealTimesRaw[hp]?.[task.label] ?? null;
            return {
                hp,
                task: task.label,
                time
            };
        })
    );

    const idealTimesWithAverages = idealTimesData.map(idealTime => {
        const matchingTasks = completedTasks.filter(
            completed => completed.hp === idealTime.hp && completed.taskName === idealTime.task
        );
        
        if (matchingTasks.length === 0) {
            return { ...idealTime, averageTime: null };
        }

        const totalRealTime = matchingTasks.reduce((acc, task) => acc + task.realTime, 0);
        const averageTime = totalRealTime / matchingTasks.length;

        return { ...idealTime, averageTime: averageTime };
    });

    return { generatedTasks: completedTasks, generatedIdealTimes: idealTimesWithAverages };
}

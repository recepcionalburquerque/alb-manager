
'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { FileText, Printer, FileDown, CheckSquare, Square } from "lucide-react";
import { cn } from '@/lib/utils';

// --- Sub-componentes para celdas y filas ---

const LabelValue = ({ label, value, className }: { label: string, value?: string | number, className?: string }) => (
    <div className={cn("flex border-r last:border-r-0 h-full items-center px-1 py-0.5 text-[10px]", className)}>
        <span className="font-bold mr-1 uppercase shrink-0">{label}:</span>
        <span className="truncate">{value || ''}</span>
    </div>
);

const SectionHeader = ({ title, showResponsible = true }: { title: string, showResponsible?: boolean }) => (
    <div className="bg-[#BDD7EE] border-y-2 border-black flex justify-between items-center px-2 py-0.5">
        <h2 className="font-bold text-xs uppercase">{title}</h2>
        {showResponsible && (
            <div className="flex gap-4 text-[10px]">
                <div className="flex items-center gap-1"><span>RESPONSABLE:</span> <div className="w-24 border-b border-black h-3"></div></div>
                <div className="flex items-center gap-1"><span>TIEMPO:</span> <div className="w-12 border-b border-black h-3"></div></div>
            </div>
        )}
    </div>
);

const MeasurementTable = ({ title }: { title: string }) => (
    <div className="flex flex-col flex-1 border-l border-black">
        <div className="text-center font-bold text-[9px] border-b border-black py-0.5 bg-gray-50">{title}</div>
        <div className="grid grid-cols-3 text-center text-[9px]">
            <div className="border-r border-black font-bold py-0.5">L1/L2</div>
            <div className="border-r border-black font-bold py-0.5">L1/L3</div>
            <div className="py-0.5 font-bold">L3/L2</div>
            <div className="border-t border-r border-black h-5"></div>
            <div className="border-t border-r border-black h-5"></div>
            <div className="border-t border-black h-5"></div>
        </div>
    </div>
);

const MiniTable = ({ title, labels }: { title: string, labels: string[] }) => (
    <div className="flex flex-col flex-1 border-l border-black">
        <div className="text-center font-bold text-[9px] border-b border-black py-0.5 bg-gray-50">{title}</div>
        <div className="grid grid-cols-3 text-center text-[9px]">
            {labels.map(l => <div key={l} className="border-r last:border-r-0 border-black font-bold py-0.5">{l}</div>)}
            <div className="border-t border-r border-black h-5"></div>
            <div className="border-t border-r border-black h-5"></div>
            <div className="border-t border-black h-5"></div>
        </div>
    </div>
);

const CheckItem = ({ label, showExtra = false }: { label: string, showExtra?: boolean }) => (
    <div className="flex items-center justify-between border-b border-r border-black px-1 py-0.5 text-[9px] last:border-b-0">
        <span className="uppercase truncate mr-1">{label}</span>
        <div className="flex items-center gap-1 shrink-0">
            {showExtra ? (
                <>
                    <span className="text-[7px]">LM</span> <div className="w-3 h-3 border border-black"></div>
                    <span className="text-[7px]">LOM</span> <div className="w-3 h-3 border border-black"></div>
                </>
            ) : (
                <div className="w-3 h-3 border border-black"></div>
            )}
        </div>
    </div>
);

// --- Componente Principal de la Planilla ---

const GeneralInspectionSheet = () => {
    return (
        <div className="flex flex-col w-full h-full border-2 border-black text-black leading-tight bg-white">
            {/* 1. Rotulo de Identificacion */}
            <div className="grid grid-cols-2 border-b-2 border-black font-bold text-xs">
                <div className="p-1">PLANILLA PRESUPUESTO INTERNO</div>
                <div className="border-l-2 border-black p-1">FECHA PRESUPUESTO:</div>
            </div>
            <div className="grid grid-cols-3 border-b-2 border-black text-[10px]">
                <div className="p-1 border-r-2 border-black font-bold">CLIENTE: <span className="font-normal ml-2">ACINDAR S.A.</span></div>
                <div className="p-1 border-r-2 border-black font-bold">FECHA: <span className="font-normal ml-2">20/05/2026</span></div>
                <div className="p-1 font-bold uppercase">OT: <span className="font-normal ml-2 text-sm">26-4690</span></div>
            </div>

            {/* 2. Ficha Tecnica del Equipo */}
            <div className="grid grid-cols-1 border-b border-black bg-gray-50/50">
                <div className="grid grid-cols-4">
                    <LabelValue label="EQUIPO" value="MOTOR ELÉCTRICO" className="col-span-3" />
                    <LabelValue label="REMITO" value="0001-0004521" />
                </div>
                <div className="grid grid-cols-4 border-t border-black">
                    <LabelValue label="MARCA" value="WEG" className="col-span-2" />
                    <LabelValue label="CODIGO CLIENTE" value="12345" />
                    <LabelValue label="SOL" value="RECEPCIÓN" />
                </div>
                <div className="grid grid-cols-6 border-t border-black">
                    <LabelValue label="MODELO" value="W22 PREMIUM" className="col-span-2" />
                    <LabelValue label="HP" value="75" />
                    <LabelValue label="KW" value="55" />
                    <LabelValue label="RPM" value="1500" />
                    <LabelValue label="TENSION" value="380/660" />
                </div>
            </div>

            {/* 3. Diagnostico */}
            <div className="text-[9px]">
                <div className="border-b border-black p-1 flex gap-2"><span className="font-bold">OBSERVACION:</span> <div className="flex-1 border-b border-dotted border-black h-3"></div></div>
                <div className="border-b border-black p-1 flex gap-2"><span className="font-bold">FALLA APARENTE:</span> <span className="bg-yellow-100 px-1 italic">RUIDO EXCESIVO Y VIBRACIÓN</span></div>
                <div className="border-b border-black p-1 flex gap-2"><span className="font-bold">SOLICITUD/TRABAJO:</span> <span className="bg-yellow-100 px-1">REPARACIÓN INTEGRAL</span></div>
                <div className="p-1 font-bold underline text-center">POLITICA DE TRABAJO</div>
            </div>

            {/* 4. Presupuesto (Inspeccion de entrada) */}
            <div className="flex flex-col">
                <SectionHeader title="PRESUPUESTO" />
                <div className="flex border-b border-black">
                    <div className="flex-1 flex flex-col">
                        <div className="flex border-b border-black h-10"><LabelValue label="DESARMADO" className="flex-1" /></div>
                        <div className="flex h-10"><LabelValue label="CONTROL DE BOBINADO" className="flex-1" /></div>
                    </div>
                    <div className="w-[200px] flex">
                        <div className="flex flex-col flex-1">
                            <MeasurementTable title="AISLACION ENTRE FASES" />
                            <MiniTable title="AISLACION A MASA" labels={['L1','L2','L3']} />
                        </div>
                        <div className="flex flex-col flex-1">
                            <MiniTable title="CONSUMO" labels={['L1','L2','L3']} />
                            <MiniTable title="RESISTENCIA OHMICA" labels={['L1','L2','L3']} />
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-2 text-[9px] border-b border-black">
                    <div className="flex border-r border-black p-1 justify-between">
                        <span className="font-bold">BALANCEO</span>
                        <div className="flex gap-2"><span>RESP:</span> <div className="w-20 border-b border-black"></div> <span>TIEMPO:</span> <div className="w-10 border-b border-black"></div></div>
                    </div>
                    <div className="flex p-1 justify-between">
                        <span className="font-bold">VIBRACIONES</span>
                        <div className="flex gap-2"><span>RESP:</span> <div className="w-20 border-b border-black"></div> <span>TIEMPO:</span> <div className="w-10 border-b border-black"></div></div>
                    </div>
                </div>
            </div>

            {/* 5. Bobinado */}
            <div className="flex flex-col">
                <SectionHeader title="BOBINADO" showResponsible={false} />
                <div className="grid grid-cols-3 bg-[#FFFF00] border-b border-black text-[9px] font-bold">
                    <div className="p-1 border-r border-black">BOBINADO:</div>
                    <div className="p-1 border-r border-black">CLASE:</div>
                    <div className="p-1">ALUMINIO:</div>
                </div>
                <div className="flex text-[9px] border-b border-black min-h-[60px]">
                    <div className="flex-1 grid grid-cols-1 border-r border-black">
                        <div className="p-1 border-b border-black flex gap-2"><b>FALLA:</b> <div className="flex-1 border-b border-black h-3"></div></div>
                        <div className="grid grid-cols-3">
                            <LabelValue label="TERMICO" className="border-r border-black" />
                            <LabelValue label="KLIXON" className="border-r border-black" />
                            <LabelValue label="CANTIDAD" />
                        </div>
                        <div className="p-1 border-t border-black bg-yellow-50 flex justify-between">
                            <b>RESPONSABLE:</b> <div className="w-20 border-b border-black"></div> <b>TIEMPO:</b> <div className="w-10 border-b border-black"></div>
                        </div>
                    </div>
                    <div className="flex-1 flex flex-col">
                        <div className="grid grid-cols-1 flex-1">
                            <div className="p-1 border-b border-black">SACAR DATOS Y AISLAR</div>
                            <div className="p-1 border-b border-black">REPARAR RANURAS:</div>
                            <div className="p-1">CAMBIO SAL CABLE:</div>
                        </div>
                        <div className="p-1 border-t border-black bg-yellow-50 flex justify-between">
                            <b>RESPONSABLE:</b> <div className="w-20 border-b border-black"></div> <b>TIEMPO:</b> <div className="w-10 border-b border-black"></div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 6. Mecanizados */}
            <div className="flex flex-col">
                <SectionHeader title="MECANIZADOS" />
                <div className="grid grid-cols-2 text-[9px]">
                    <div className="flex flex-col border-r border-black">
                        <CheckItem label="Encamizar tapa/rod" showExtra />
                        <CheckItem label="Rellenar eje/rod" showExtra />
                        <CheckItem label="Reparar eje/reten" showExtra />
                        <CheckItem label="Reparar eje ajuste polea" />
                        <CheckItem label="Reparar eje ajuste ventilador" />
                    </div>
                    <div className="flex flex-col">
                        <CheckItem label="Soldar pata" />
                        <CheckItem label="Encamisar pta eje inox ajuste sello" />
                        <CheckItem label="Rellenar y rec pta eje inox ajuste turbina" />
                        <CheckItem label="Encamisar alojamiento sello en tapa" />
                        <CheckItem label="Otros" />
                    </div>
                </div>
            </div>

            {/* 7. Repuestos */}
            <div className="flex flex-col border-t border-black">
                <div className="bg-gray-100 border-b border-black flex justify-between items-center px-2 py-0.5 text-[10px] font-bold">
                    <span>REPUESTOS</span>
                    <div className="flex items-center gap-1"><span>RESPONSABLE:</span> <div className="w-32 border-b border-black h-3"></div></div>
                </div>
                <div className="grid grid-cols-2">
                    <div className="flex flex-col border-r border-black">
                        <CheckItem label="Cambio Bornera" />
                        <CheckItem label="Cambio Caja Conex" />
                        <CheckItem label="Rodamiento LM" />
                        <CheckItem label="Rodamiento LOM" />
                        <CheckItem label="Ventilador" />
                        <CheckItem label="Reten / VRing LM" />
                        <CheckItem label="Reten / VRing LOM" />
                    </div>
                    <div className="flex flex-col">
                        <CheckItem label="Cancamo" />
                        <CheckItem label="Capuchon" />
                        <CheckItem label="Alemites" />
                        <CheckItem label="Sello" />
                        <CheckItem label="Impulsor" />
                        <CheckItem label="Difusor" />
                        <CheckItem label="Suplemento Sello" />
                    </div>
                </div>
                <div className="p-1 border-t border-black text-[8px] italic flex gap-2"><b>OTROS:</b> <div className="flex-1 border-b border-black h-3"></div></div>
            </div>

            {/* 8. Armado y Ensayo */}
            <div className="flex flex-col border-t-2 border-black">
                <SectionHeader title="ARMADO Y ENSAYO" />
                <div className="flex border-b border-black">
                    <div className="flex-1 flex flex-col text-[9px]">
                        <div className="p-1 border-b border-black flex justify-between items-center"><span>LIMPIEZA Y ARMADO</span> <div className="w-12 h-4 border border-black"></div></div>
                        <div className="p-1 border-b border-black flex justify-between items-center"><span>LAVADO Y SECADO AL HORNO</span> <div className="w-12 h-4 border border-black"></div></div>
                        <div className="p-1 border-b border-black flex justify-between items-center"><span>SELLADO TAPAS</span> <div className="w-12 h-4 border border-black"></div></div>
                        <div className="p-1 flex justify-between items-center"><span>SELLADO SALIDA DE CABLES</span> <div className="w-12 h-4 border border-black"></div></div>
                    </div>
                    <div className="w-[200px] flex">
                        <div className="flex flex-col flex-1">
                            <MeasurementTable title="AISLACION ENTRE FASES" />
                            <MiniTable title="AISLACION A MASA" labels={['L1','L2','L3']} />
                        </div>
                        <div className="flex flex-col flex-1">
                            <MiniTable title="CONSUMO" labels={['L1','L2','L3']} />
                            <MiniTable title="RESISTENCIA OHMICA" labels={['L1','L2','L3']} />
                        </div>
                    </div>
                </div>
                <div className="p-1 border-b border-black text-[9px] flex gap-2"><b>NOTA:</b> <div className="flex-1 border-b border-black h-3"></div></div>
            </div>

            {/* 9. Control de Calidad Final */}
            <div className="flex flex-col">
                <div className="bg-gray-100 border-b border-black flex justify-between items-center px-2 py-0.5 text-[10px] font-bold uppercase">
                    <span>CONTROL DE CALIDAD AL FINAL DEL TRABAJO</span>
                    <div className="flex items-center gap-1"><span>RESPONSABLE:</span> <div className="w-32 border-b border-black h-3"></div></div>
                </div>
                <div className="grid grid-cols-2 text-[9px]">
                    <div className="flex flex-col border-r border-black">
                        <div className="bg-[#FFFF00] p-1 border-b border-black flex gap-4">
                            <div className="flex items-center gap-1"><span>ARENADO:</span> <div className="w-3 h-3 border border-black"></div></div>
                            <div className="flex items-center gap-1 flex-1"><span>PINTURA:</span> <div className="w-3 h-3 border border-black"></div></div>
                        </div>
                        <CheckItem label="Raspar Pintura" />
                        <div className="p-1 flex gap-2"><b>TIPO DE PINTURA:</b> <div className="flex-1 border-b border-black h-3"></div></div>
                    </div>
                    <div className="flex flex-col p-2 items-center justify-center text-center opacity-30 grayscale pointer-events-none">
                        <div className="w-32 h-16 border-2 border-dashed border-black rounded-lg flex items-center justify-center">
                            <span className="text-[10px] font-bold">ESPACIO PARA FIRMA DE CALIDAD</span>
                        </div>
                    </div>
                </div>
                <div className="bg-yellow-50 p-1 border-t border-black flex justify-between text-[10px]">
                    <b>RESPONSABLE:</b> <div className="w-48 border-b border-black"></div> <b>TIEMPO:</b> <div className="w-20 border-b border-black"></div>
                </div>
            </div>
        </div>
    );
};

export default function FormsMockupPage() {
    const [activeForm, setActiveForm] = useState('inspeccion');

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="p-4 md:p-8 space-y-8 bg-gray-100 min-h-screen">
            <div className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
                <div>
                    <h1 className="text-3xl font-headline font-bold flex items-center gap-2">
                        <FileText className="text-primary" /> Simulador de Documentos
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Laboratorio de diseño para planillas y vales imprimibles.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={handlePrint}><Printer className="mr-2 h-4 w-4" /> Imprimir Prueba</Button>
                    <Button variant="outline" disabled><FileDown className="mr-2 h-4 w-4" /> Exportar PDF</Button>
                </div>
            </div>

            <Card className="max-w-5xl mx-auto border-none shadow-none bg-transparent">
                <CardHeader className="border bg-white rounded-t-lg shadow-sm mb-4 print:hidden">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <CardTitle className="text-lg">Configuración de la Simulación</CardTitle>
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <span className="text-sm font-medium whitespace-nowrap">Documento:</span>
                            <Select value={activeForm} onValueChange={setActiveForm}>
                                <SelectTrigger className="w-full sm:w-[250px] bg-white">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="inspeccion">Planilla de Inspección General</SelectItem>
                                    <SelectItem value="bobinado">Vale de Autorización de Bobinado</SelectItem>
                                    <SelectItem value="mecanizado">Vale de Autorización de Mecanizado</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0 bg-gray-200 min-h-[800px] flex justify-center py-12 rounded-lg border shadow-inner print:bg-white print:py-0 print:border-none print:shadow-none">
                    {/* Contenedor Hoja A4 */}
                    <div className="bg-white w-[210mm] min-h-[297mm] shadow-2xl p-8 relative overflow-hidden flex flex-col print:shadow-none print:p-0 print:m-0 print:w-full">
                        
                        {activeForm === 'inspeccion' ? (
                            <GeneralInspectionSheet />
                        ) : (
                            /* Area de Trabajo para otros diseños */
                            <div className="flex-1 w-full border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center text-center">
                                <div className="space-y-4">
                                    <div className="h-20 w-20 bg-muted rounded-full flex items-center justify-center mx-auto">
                                        <FileText className="h-10 w-10 text-muted-foreground" />
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="text-xl font-bold text-gray-400">Diseño Pendiente: {
                                            activeForm === 'bobinado' ? 'Vale de Bobinado' : 'Vale de Mecanizado'
                                        }</h3>
                                        <p className="text-gray-400 max-w-sm mx-auto text-sm">
                                            Esperando la imagen del diseño para comenzar el maquetado de este cupón técnico.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

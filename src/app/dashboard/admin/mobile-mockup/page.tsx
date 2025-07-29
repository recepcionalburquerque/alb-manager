// src/app/dashboard/admin/mobile-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Clock, Users, MoreVertical, Play, Pause, Utensils, SkipForward, AlertTriangle } from "lucide-react";

export default function MobileMockupPage() {
  return (
    <div className="p-4 md:p-8 bg-muted min-h-screen flex flex-col items-center justify-center">
        <div className="mb-4 text-center">
            <h1 className="text-2xl font-bold">Simulación de Vista Móvil</h1>
            <p className="text-muted-foreground">Así se vería la interfaz en un dispositivo móvil. Nada aquí es funcional.</p>
        </div>
      <div className="w-[375px] h-[812px] bg-background rounded-[40px] shadow-2xl p-4 border-[8px] border-black overflow-y-auto">
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-headline font-bold">Tarea en Curso</h1>
            <p className="text-sm text-muted-foreground">
              Actualmente trabajando en Bobinado.
            </p>
          </div>
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-base">OT: OT-24001 - Acindar</CardTitle>
                  <CardDescription className="text-xs">75 HP / 1500 RPM / 380V</CardDescription>
                </div>
                <Badge className="bg-yellow-500 text-white hover:bg-yellow-500">Alto</Badge>
              </div>
            </CardHeader>
          </Card>

          {/* === Tarjeta de Tarea con la nueva UI propuesta === */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                {/* Título y Tiempo Sugerido */}
                <div>
                  <CardTitle className="font-headline text-lg">Bobinado</CardTitle>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                    <Clock className="h-3 w-3" />
                    <span>Tiempo Sugerido: 8h 0min</span>
                  </div>
                </div>
                
                {/* NUEVO MENÚ DE ACCIONES */}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreVertical className="h-5 w-5" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem disabled>
                            <Users className="mr-2 h-4 w-4" />
                            <span>Añadir Colaborador</span>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>

              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border bg-muted/50 rounded-lg p-3 flex flex-col items-center justify-center gap-4">
                <span className="text-sm font-medium">Tiempo Real de Ejecución:</span>
                <span className="text-5xl font-mono font-semibold text-primary">01:23:45</span>
                
                <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                    <Button variant="outline" className="flex-1"><Pause className="mr-2"/>Pausar</Button>
                    <Button variant="secondary" className="flex-1"><Utensils className="mr-2"/>Almuerzo</Button>
                </div>
                <Button variant="destructive" className="w-full"><SkipForward className="mr-2"/> Finalizar Tarea</Button>
              </div>
              
              <div>
                <Button variant="outline" className="w-full bg-yellow-400/20 hover:bg-yellow-400/30 text-yellow-800 border-yellow-500/50">
                    <AlertTriangle className="mr-2"/> Suspender Tarea
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

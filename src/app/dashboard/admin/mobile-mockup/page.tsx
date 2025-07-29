// src/app/dashboard/admin/mobile-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Clock, Users, MoreVertical, Play, Pause, Utensils, SkipForward, AlertTriangle, PlusCircle } from "lucide-react";

export default function MobileMockupPage() {
  return (
    <div className="p-4 md:p-8 bg-muted min-h-screen flex flex-col items-center justify-center">
        <div className="mb-4 text-center">
            <h1 className="text-2xl font-bold">Simulación Comparativa en Móvil</h1>
            <p className="text-muted-foreground">Así se verían las dos propuestas en un dispositivo. Nada aquí es funcional.</p>
        </div>
      <div className="w-[375px] h-[812px] bg-background rounded-[40px] shadow-2xl p-4 border-[8px] border-black overflow-y-auto">
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-headline font-bold">Tarea en Curso</h1>
            <p className="text-sm text-muted-foreground">
              Bobinado en OT-24001
            </p>
          </div>
          
          {/* === PROPUESTA 1: MENÚ DE ACCIONES (RECOMENDADO) === */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="font-headline text-lg">Bobinado</CardTitle>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                    <Clock className="h-3 w-3" />
                    <span>Sugerido: 8h 0min</span>
                  </div>
                </div>
                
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
            <CardContent>
                <div className="border bg-muted/50 rounded-lg p-3 text-center">
                    <span className="text-5xl font-mono font-semibold text-primary">01:23:45</span>
                </div>
            </CardContent>
          </Card>

          {/* === PROPUESTA 2: BOTÓN DIRECTO (NO RECOMENDADO PARA MÓVIL) === */}
          <Card className="border-dashed">
            <CardHeader>
               <div className="flex justify-between items-start gap-2">
                <div>
                  <CardTitle className="font-headline text-lg">Bobinado</CardTitle>
                   <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                    <Clock className="h-3 w-3" />
                    <span>Sugerido: 8h 0min</span>
                  </div>
                </div>
                <Button variant="outline" size="sm" disabled className="shrink-0">
                    <PlusCircle className="mr-2 h-4 w-4" /> Colaborador
                </Button>
              </div>
            </CardHeader>
             <CardContent>
                <div className="border bg-muted/50 rounded-lg p-3 text-center">
                    <span className="text-5xl font-mono font-semibold text-primary">01:23:45</span>
                </div>
            </CardContent>
          </Card>
          
          <div className="border bg-muted/50 rounded-lg p-3 flex flex-col items-center justify-center gap-4">
            <div className="flex flex-wrap items-center justify-center gap-2 w-full">
                <Button variant="outline" className="flex-1"><Pause className="mr-2"/>Pausar</Button>
                <Button variant="secondary" className="flex-1"><Utensils className="mr-2"/>Almuerzo</Button>
            </div>
            <Button variant="destructive" className="w-full"><SkipForward className="mr-2"/> Finalizar Tarea</Button>
            <Button variant="outline" className="w-full bg-yellow-400/20 hover:bg-yellow-400/30 text-yellow-800 border-yellow-500/50">
                <AlertTriangle className="mr-2"/> Suspender Tarea
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

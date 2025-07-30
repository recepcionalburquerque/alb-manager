// src/app/dashboard/admin/collaboration-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Users } from "lucide-react";
import { PriorityIcon } from "@/components/priority-icon";
import { Separator } from "@/components/ui/separator";

const MockCollaborationCard = ({ defaultOpen = false }) => {
    return (
        <Card className="w-full max-w-sm">
            <Collapsible defaultOpen={defaultOpen}>
                <CollapsibleTrigger asChild>
                    <div className="p-4 space-y-3 cursor-pointer hover:bg-muted/50 rounded-t-lg">
                        {/* Top section */}
                        <div className="flex justify-between items-start">
                            <div className="flex items-center gap-3">
                                <div className="flex -space-x-4">
                                    <Avatar className="h-9 w-9 border-2 border-card">
                                        <AvatarImage src="https://placehold.co/150x150/3498DB/FFFFFF.png?text=AP" data-ai-hint="user avatar" />
                                        <AvatarFallback>AP</AvatarFallback>
                                    </Avatar>
                                    <Avatar className="h-9 w-9 border-2 border-card">
                                        <AvatarImage src="https://placehold.co/150x150/3498DB/FFFFFF.png?text=GP" data-ai-hint="user avatar" />
                                        <AvatarFallback>GP</AvatarFallback>
                                    </Avatar>
                                </div>
                                <div>
                                    <p className="font-semibold text-sm">PAEZ ALBERTO +1</p>
                                    <p className="text-xs text-muted-foreground">OT-24001 - Acindar</p>
                                </div>
                            </div>
                            <Badge variant="outline" className="border-blue-500 text-blue-600 flex items-center gap-1 text-xs px-2 py-0.5">
                                <Users className="h-3 w-3" /> Colaboración
                            </Badge>
                        </div>

                        {/* Middle section */}
                        <div className="flex justify-between items-center pt-2">
                            <h3 className="text-lg font-semibold">Cortado y Aislado</h3>
                            <PriorityIcon priority="Urgente" />
                        </div>

                        {/* Bottom section */}
                        <div className="flex justify-between items-end pt-2">
                             <Badge variant="default" className="bg-blue-500 hover:bg-blue-500">En Proceso</Badge>
                             <div className="text-right">
                                <p className="font-mono font-semibold text-lg">02:45:33</p>
                                <p className="text-xs text-muted-foreground">Sugerido: 3h 0min</p>
                             </div>
                        </div>
                    </div>
                </CollapsibleTrigger>
                
                <CollapsibleContent>
                    <Separator />
                    <div className="p-4 pt-3 space-y-3 bg-muted/50 rounded-b-lg">
                        {/* Líder */}
                        <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                                <AvatarImage src="https://placehold.co/150x150/3498DB/FFFFFF.png?text=AP" data-ai-hint="user avatar" />
                                <AvatarFallback>AP</AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                                <p className="font-medium text-sm">PAEZ ALBERTO <span className="text-xs text-muted-foreground">(Líder)</span></p>
                                <Badge variant="default" size="sm" className="text-xs bg-blue-500 hover:bg-blue-500">En Proceso</Badge>
                            </div>
                            <div className="font-mono text-sm">01:30:15</div>
                        </div>
                        {/* Colaborador */}
                        <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                                <AvatarImage src="https://placehold.co/150x150/3498DB/FFFFFF.png?text=GP" data-ai-hint="user avatar" />
                                <AvatarFallback>GP</AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                                <p className="font-medium text-sm">PAEZ GABRIEL</p>
                                <Badge variant="default" size="sm" className="text-xs bg-orange-500 hover:bg-orange-500">Pausada</Badge>
                            </div>
                            <div className="font-mono text-sm text-red-500">01:15:18</div>
                        </div>
                    </div>
                </CollapsibleContent>
            </Collapsible>
        </Card>
    );
};

export default function CollaborationMockupPage() {
  return (
    <div className="p-4 md:p-8 bg-muted min-h-screen flex flex-col items-center justify-center">
        <div className="mb-8 text-center max-w-2xl">
            <h1 className="text-3xl font-bold font-headline">Simulación: Tarjeta de Colaboración (Diseño Final 5)</h1>
            <p className="text-muted-foreground mt-2">
                Esta es una simulación visual basada en la imagen de referencia. La tarjeta de la izquierda es la vista por defecto. La de la derecha muestra cómo se expande para ver el detalle. Nada aquí es funcional.
            </p>
        </div>
      <div className="flex flex-col md:flex-row gap-8 items-start">
        {/* Card colapsada */}
        <div className="flex flex-col items-center gap-2">
            <MockCollaborationCard />
            <Badge>Vista por Defecto (Colapsada)</Badge>
        </div>

        {/* Card expandida */}
         <div className="flex flex-col items-center gap-2">
            <MockCollaborationCard defaultOpen={true} />
            <Badge>Vista Expandida</Badge>
        </div>
      </div>
    </div>
  );
}

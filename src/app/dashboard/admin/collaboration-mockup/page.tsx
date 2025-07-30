// src/app/dashboard/admin/collaboration-mockup/page.tsx
// ESTE ARCHIVO ES UNA SIMULACIÓN VISUAL TEMPORAL Y NO ES FUNCIONAL

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Users, ChevronsUpDown, Clock } from "lucide-react";
import { PriorityIcon } from "@/components/priority-icon";
import { Separator } from "@/components/ui/separator";


const MockCollaborationCard = () => {
    return (
        <Card className="w-full max-w-sm">
            <Collapsible>
                <CollapsibleTrigger asChild>
                    <div className="cursor-pointer hover:bg-muted/50 rounded-t-lg">
                        <CardHeader className="pb-2">
                             <div className="flex items-start justify-between">
                                <div>
                                    <CardTitle className="text-base font-headline">Bobinado</CardTitle>
                                    <CardDescription>OT-24001 - Acindar</CardDescription>
                                </div>
                                <PriorityIcon priority="Urgente" />
                            </div>
                        </CardHeader>
                        <CardFooter className="flex items-center justify-between pt-2">
                             <div className="flex items-center">
                                <div className="flex -space-x-4">
                                    <Avatar className="h-8 w-8 border-2 border-card">
                                        <AvatarImage src="https://placehold.co/150x150/3498DB/FFFFFF.png?text=AP" data-ai-hint="user avatar" />
                                        <AvatarFallback>AP</AvatarFallback>
                                    </Avatar>
                                    <Avatar className="h-8 w-8 border-2 border-card">
                                        <AvatarImage src="https://placehold.co/150x150/3498DB/FFFFFF.png?text=GP" data-ai-hint="user avatar" />
                                        <AvatarFallback>GP</AvatarFallback>
                                    </Avatar>
                                </div>
                                <div className="ml-2 text-sm font-medium">
                                    <span>PAEZ ALBERTO +1</span>
                                </div>
                            </div>
                             <div className="text-right">
                                <Badge variant="outline" className="border-blue-500 text-blue-600 mb-1">
                                    <Users className="h-3 w-3 mr-1" /> Colaboración
                                </Badge>
                                <div className="font-mono text-sm">02:45:33</div>
                            </div>
                        </CardFooter>
                    </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                    <Separator />
                    <CardContent className="pt-4 space-y-3">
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
                    </CardContent>
                </CollapsibleContent>
            </Collapsible>
        </Card>
    )
};


export default function CollaborationMockupPage() {
  return (
    <div className="p-4 md:p-8 bg-muted min-h-screen flex flex-col items-center justify-center">
        <div className="mb-8 text-center max-w-2xl">
            <h1 className="text-3xl font-bold font-headline">Simulación: Tarjeta de Colaboración</h1>
            <p className="text-muted-foreground mt-2">
                Esta es una simulación visual para confirmar el diseño final de la tarjeta de colaboración en el Plano en Vivo. La tarjeta de la izquierda muestra el estado **colapsado** por defecto. La de la derecha muestra cómo se vería al ser **expandida** para ver el detalle. Nada aquí es funcional.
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
            <Card className="w-full max-w-sm">
                <Collapsible open={true}>
                    <CollapsibleTrigger asChild>
                         <div className="cursor-pointer hover:bg-muted/50 rounded-t-lg">
                            <CardHeader className="pb-2">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <CardTitle className="text-base font-headline">Bobinado</CardTitle>
                                        <CardDescription>OT-24001 - Acindar</CardDescription>
                                    </div>
                                    <PriorityIcon priority="Urgente" />
                                </div>
                            </CardHeader>
                             <CardFooter className="flex items-center justify-between pt-2">
                                 <div className="flex items-center">
                                    <div className="flex -space-x-4">
                                        <Avatar className="h-8 w-8 border-2 border-card">
                                            <AvatarImage src="https://placehold.co/150x150/3498DB/FFFFFF.png?text=AP" data-ai-hint="user avatar" />
                                            <AvatarFallback>AP</AvatarFallback>
                                        </Avatar>
                                        <Avatar className="h-8 w-8 border-2 border-card">
                                            <AvatarImage src="https://placehold.co/150x150/3498DB/FFFFFF.png?text=GP" data-ai-hint="user avatar" />
                                            <AvatarFallback>GP</AvatarFallback>
                                        </Avatar>
                                    </div>
                                    <div className="ml-2 text-sm font-medium">
                                        <span>PAEZ ALBERTO +1</span>
                                    </div>
                                </div>
                                 <div className="text-right">
                                    <Badge variant="outline" className="border-blue-500 text-blue-600 mb-1">
                                        <Users className="h-3 w-3 mr-1" /> Colaboración
                                    </Badge>
                                    <div className="font-mono text-sm">02:45:33</div>
                                </div>
                            </CardFooter>
                         </div>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                        <Separator />
                        <CardContent className="pt-4 space-y-3">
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
                        </CardContent>
                    </CollapsibleContent>
                </Collapsible>
            </Card>
            <Badge>Vista Expandida</Badge>
        </div>

      </div>
    </div>
  );
}

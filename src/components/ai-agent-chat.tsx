// src/components/ai-agent-chat.tsx
'use client';

import { useState, useRef, useEffect, use } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { BrainCircuit, Send, Loader2, User, Bot } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { chatWithAgent } from '@/ai/flows/agent-flow';
import { Avatar, AvatarFallback } from './ui/avatar';

interface Message {
    role: 'user' | 'model';
    content: string;
}

export function AiAgentChat() {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const scrollAreaRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTo({
                top: scrollAreaRef.current.scrollHeight,
                behavior: 'smooth',
            });
        }
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage: Message = { role: 'user', content: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const response = await chatWithAgent({
                history: messages,
                message: input,
            });
            const agentMessage: Message = { role: 'model', content: response.response };
            setMessages(prev => [...prev, agentMessage]);
        } catch (error) {
            console.error("Error chatting with agent:", error);
            const errorMessage: Message = { role: 'model', content: "Lo siento, tuve un problema al procesar tu solicitud." };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <Button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-6 right-6 h-16 w-16 rounded-full shadow-lg"
            >
                <BrainCircuit className="h-8 w-8" />
                <span className="sr-only">Abrir Asistente IA</span>
            </Button>

            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent className="sm:max-w-[625px] h-[70vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <BrainCircuit /> Asistente Inteligente de OT Manager
                        </DialogTitle>
                        <DialogDescription>
                            Haz preguntas sobre el estado del taller, operarios, o pide recomendaciones.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex-1 overflow-hidden">
                        <ScrollArea className="h-full pr-4" ref={scrollAreaRef}>
                            <div className="space-y-4">
                                {messages.map((msg, index) => (
                                    <div key={index} className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                                        {msg.role === 'model' && (
                                            <Avatar className="h-8 w-8 bg-primary text-primary-foreground">
                                                <AvatarFallback><Bot className="h-5 w-5"/></AvatarFallback>
                                            </Avatar>
                                        )}
                                        <div className={`rounded-lg p-3 max-w-[80%] ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                                            <p className="text-sm">{msg.content}</p>
                                        </div>
                                         {msg.role === 'user' && (
                                            <Avatar className="h-8 w-8 bg-secondary text-secondary-foreground">
                                                <AvatarFallback><User className="h-5 w-5"/></AvatarFallback>
                                            </Avatar>
                                        )}
                                    </div>
                                ))}
                                 {isLoading && (
                                    <div className="flex items-start gap-3">
                                        <Avatar className="h-8 w-8 bg-primary text-primary-foreground">
                                            <AvatarFallback><Bot className="h-5 w-5"/></AvatarFallback>
                                        </Avatar>
                                        <div className="rounded-lg p-3 bg-muted">
                                            <Loader2 className="h-5 w-5 animate-spin" />
                                        </div>
                                    </div>
                                 )}
                            </div>
                        </ScrollArea>
                    </div>
                    <form onSubmit={handleSendMessage} className="flex items-center gap-2 pt-4">
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Ej: ¿Qué operario tiene más tiempo muerto hoy?"
                            disabled={isLoading}
                        />
                        <Button type="submit" disabled={isLoading || !input.trim()}>
                            <Send className="h-4 w-4" />
                        </Button>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

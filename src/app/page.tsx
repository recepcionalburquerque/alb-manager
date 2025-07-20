'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useTabSession } from '@/hooks/use-tab-session';

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { login } = useTabSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();

    const user = login(email, password);

    if (user) {
      switch (user.role) {
        case 'Administrador':
          router.push('/dashboard/admin');
          break;
        case 'Coordinador':
          router.push('/dashboard/ots');
          break;
        case 'Operario':
          router.push('/dashboard/tasks');
          break;
        default:
          router.push('/dashboard/tasks');
      }
    } else {
      toast({
        title: "Error de Autenticación",
        description: "Email o contraseña incorrectos.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm mx-auto">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4 h-16 w-16">
            <svg
                width="64"
                height="64"
                viewBox="0 0 100 100"
                xmlns="http://www.w3.org/2000/svg"
                preserveAspectRatio="xMidYMid meet"
            >
                <g>
                    {/* Triángulo oscuro (detrás) */}
                    <path
                        d="M 65,45 L 75,30 L 65,25 Z"
                        style={{ fill: '#34495E' }}
                    />
                    {/* Triángulo naranja (delante) */}
                    <path
                        d="M 50,15 L 85,80 L 15,80 Z"
                        style={{ fill: '#E67E22' }}
                    />
                </g>
            </svg>
          </div>
          <CardTitle className="font-headline text-2xl">OT Manager</CardTitle>
          <CardDescription>Ingrese sus credenciales para continuar</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="m@ejemplo.com" 
                required 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center">
                <Label htmlFor="password">Contraseña</Label>
              </div>
              <Input 
                id="password" 
                type="password" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
              Ingresar
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}


'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useTabSession } from '@/hooks/use-tab-session';

const LogoSvg = () => (
  <svg
    width="64"
    height="64"
    viewBox="0 0 100 100"
    xmlns="http://www.w3.org/2000/svg"
    className="w-16 h-16 text-primary"
  >
    <defs>
      <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style={{ stopColor: '#E67E22', stopOpacity: 1 }} />
        <stop offset="100%" style={{ stopColor: '#F39C12', stopOpacity: 1 }} />
      </linearGradient>
    </defs>
    <path
      d="M10 90 L50 15 L70 50 L90 90 Z"
      fill="url(#logoGradient)"
    />
    <path
      d="M70 50 L70 30 L80 35 Z"
      fill="#34495E"
    />
  </svg>
);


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
          <div className="flex justify-center mb-4">
            <LogoSvg />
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

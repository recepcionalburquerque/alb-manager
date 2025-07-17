
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/logo';
import { useToast } from '@/hooks/use-toast';
import { initialUsers } from '@/lib/mock-data'; // Using a shared user source

const AUTH_USER_KEY = 'authenticated_user';

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();

    const user = initialUsers.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );

    if (user) {
      try {
        sessionStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));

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
      } catch (error) {
        console.error("Failed to set user in sessionStorage", error);
        toast({
            title: "Error de Aplicación",
            description: "No se pudo guardar la sesión de usuario.",
            variant: "destructive"
        });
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
            <Logo className="w-16 h-16 text-primary" />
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

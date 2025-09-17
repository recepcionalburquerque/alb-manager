
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useTabSession } from '@/hooks/use-tab-session';
import { Logo } from '@/components/logo';
import { getAuth, sendPasswordResetEmail } from 'firebase/auth';
import { LoadingLogo } from '@/components/loading-logo';

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { login, user, loadUser } = useTabSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // This effect will run once on mount to check if a user is already logged in FOR THIS TAB
  // and redirect them. This is useful for browser refreshes.
  useEffect(() => {
    const sessionUser = loadUser();
    if (sessionUser) {
        // A user is already logged in for this tab, redirect immediately.
        setIsLoading(true); // Show loading indicator during redirect
        switch (sessionUser.role) {
            case 'Administrador':
                router.replace('/dashboard/admin');
                break;
            case 'Coordinador':
                router.replace('/dashboard/admin/calendar');
                break;
            case 'Comprador':
                router.replace('/dashboard/ots');
                break;
            case 'Operario':
                router.replace('/dashboard/tasks');
                break;
            default:
                router.replace('/dashboard/tasks');
        }
    }
  }, [loadUser, router]);


  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const loggedInUser = await login(email, password);

    if (loggedInUser) {
      switch (loggedInUser.role) {
        case 'Administrador':
          router.push('/dashboard/admin');
          break;
        case 'Coordinador':
          router.push('/dashboard/admin/calendar');
          break;
        case 'Comprador':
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
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!email) {
      toast({
        title: "Campo Requerido",
        description: "Por favor, ingrese su email para restablecer la contraseña.",
        variant: "destructive",
      });
      return;
    }
    setIsLoading(true);
    try {
      const auth = getAuth();
      await sendPasswordResetEmail(auth, email);
      toast({
        title: "Correo Enviado",
        description: "Se ha enviado un enlace para restablecer su contraseña a su correo electrónico.",
      });
    } catch (error: any) {
      console.error("Error sending password reset email:", error);
      toast({
        title: "Error",
        description: "No se pudo enviar el correo de restablecimiento. Verifique el email ingresado.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm mx-auto relative">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-card/80 backdrop-blur-sm">
            <LoadingLogo />
            <p className="mt-4 text-sm text-muted-foreground animate-pulse">Verificando...</p>
          </div>
        )}
        <CardHeader className="text-center">
          <div className="flex flex-col items-center">
            <div className="mx-auto">
              <Logo className="h-[150px] w-[150px] text-accent" />
            </div>
            <CardTitle className="font-headline text-2xl">ALB Manager</CardTitle>
          </div>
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
                disabled={isLoading}
              />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Contraseña</Label>
                <button
                  type="button"
                  onClick={handlePasswordReset}
                  className="text-sm font-medium text-primary hover:underline"
                  disabled={isLoading}
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
              <Input 
                id="password" 
                type="password" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
              />
            </div>
            <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isLoading}>
              Ingresar
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

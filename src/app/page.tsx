
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useTabSession } from '@/hooks/use-tab-session';
import Image from 'next/image';

const logoDataUri = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAOEAAADhCAMAAAAJbSJIAAAAOVBMVEUAAAD/igD/igD/igD/igD/igD/igD/igD/igD/igD/igD/igD/igD/igD/igD/igD/igD/igD/igD/igD8rAYEAAAAE3RSTlMAwBCgUKBgj5+fb7/P398Qz0wo1PdvAAABiklEQVR4XuzbS26DMBAEUGMhIoqI/f8vVTxKrm0sRbozLzYnU+dM7pYkhBC6A0P38yM8w7v+P8K94FhS9/f28yPMc2b740M5l3tG7u3t/dwT/nFR3s+PML/f6V123t/Lz8/Tz88wzvV62fU2zAO+da282u9n0P/d67L7bX+P8A4PYT/D/F5+D/N5+H/s/D52f5f9r/D/f/f/H/2/t/G/v/P/p/M/u/B/m/B/3/A/t/U/h/t/H/N/G/3/I/t/F/H/H/b+D/f+P/v+H/P/F/B/0/j/y/s/C/T/y/M/H/P/H/P/b/h/x/T/f/P+3/P9v/A/n/A/n/U/r/U/v/U/3/0/1/k/1/m/1/o/1/s/1/8/1/c/1/0/1/9/1+E/1+M/1+U/1+W/1+c/1+k/1+q/1+s/1+0/1+2/1+4/1+8/1/A/2AC/YAL9gMv2Ay/YDP9gM/2Az/YDP9gM/2Az/YDP9gM/2Az/YDP9gM/2Ay/YDL9gMv2Ay/YDP9gM/2Az/YDP9gM/2Az/YDP9gM/2Ay/YDL9gMv2Ay/YDP9gM/2Az/YDP9gM/2Ay/YDL9gM/2Az/YDP9gM/2Az/YDP9gM/2Ay/YDL9gMv2Ay/YDP9gM/2Az/YDP9gM/2Ay/YDL9gMv2Ay/YDP9gM/2Ay/YDP9gM/2Ay/YDP9gM/2Ay/YDL9gMv2Ay/YDP9gM/2Ay/YDP9gM/2Ay/YDP9gM/2Az/YDP9gMv2Ay/YDP9gM/2Az/YDP9gM/2Ay/YDP9gM/2Az/YDP9gMv2Ay/YDP9gM/2Az/YDP9gM/2Az/YDP9gMv2Ay/YDL9gMv2Ay/YDP9gM/2Ay/YDP9gM/2Az/YDP9gM/2Az/YDP9gMv2Ay/YDP9gM/2Az/YDP9gM/2Az/YDP9gM/2Ay/YDP9gM/2Az/YDP9gM/2Ay/YDL9gMv2Ay/YDP9gM/2Az/YDP9gMv2Az/YDP9gM/2Ay/YDL9gMv2Ay/YDP9gM/2Az/YDP9gM/2Ay/YDP9gM/2Ay/YDL9gM/2Az/YDP9gM/2Ay/YDP9gMv2Ay/YDP9gM/2Ay/YDP9gM/2Az/YDP9gM/2Az/YDP9gM/2Az/YDP9gM/2Ay/YDP9gM/2Az/YDP9gM/2Ay/YDP9gM/2Ay/YDP9gM/2Ay/YDP9gM/2Ay/YDL9gMv2Ay/YDP9gM/2Ay/YDP9gM/2Az/YDP9gM/2Ay/YDP9gMv2Ay/YDP9gM/2Ay/YDP9gMv2Ay/YDP9gM/2Az/YDP9gM/2Ay/YDP9gM/2Az/YDP9gM/2Ay/YDP9gM/2Ay/YDP9gMv2Ay/YDP9gM/2Az/YDP9gM/2Az/YDP9gM/2Ay/YDP9gM/2Az/YDP9gM/2Ay/YDP9gM/2Ay/YDP9gM/2Ay/YDP9gM/2Az/YDP9gM/2Az/YDP9gM/2Ay/YDL9gMv2Ay/YDP9gM/2Az/YDP9gM/2Az/YDP9gM/2Ay/YDP9gM/2Ay/YDP9gMv2A6/YL5H8r7P7Pwf6f+X5n4P8P/P9P9P9/8/5P/P8T+f8T+v8X+v9n+v+X+v+X+P+P+P+P+f+f8X9P8v7P1P+v8n+f9X2v23uv9W2v+12/5Xe/Tf8+wP4HhBBCCCGEEEIIIYQQQvh/fAEqF2AlZ+z3AAAAAABJRU5ErkJggg==";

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
            <Image
              src={logoDataUri}
              alt="OT Manager Logo"
              width={64}
              height={64}
              priority
              className="w-16 h-16 text-primary"
            />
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

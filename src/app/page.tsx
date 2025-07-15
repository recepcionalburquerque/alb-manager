'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Logo } from '@/components/logo';

type Role = 'operario' | 'admin' | 'coordinador';

export default function LoginPage() {
  const [role, setRole] = useState<Role>('operario');

  const getRedirectPath = () => {
    switch (role) {
      case 'admin':
        return '/dashboard/admin';
      case 'coordinador':
        return '/dashboard/ots';
      case 'operario':
      default:
        return '/dashboard/tasks';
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
          <CardDescription>Seleccione su perfil para continuar</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="m@ejemplo.com" required />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center">
                <Label htmlFor="password">Contraseña</Label>
              </div>
              <Input id="password" type="password" required />
            </div>
             <div className="grid gap-2">
                <Label>Perfil</Label>
                <RadioGroup defaultValue="operario" onValueChange={(value: Role) => setRole(value)} className="grid grid-cols-2 gap-2">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="operario" id="r-operario" />
                    <Label htmlFor="r-operario">Operario</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="coordinador" id="r-coordinador" />
                    <Label htmlFor="r-coordinador">Coordinador</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="admin" id="r-admin" />
                    <Label htmlFor="r-admin">Administrador</Label>
                  </div>
                </RadioGroup>
              </div>
            <Link href={getRedirectPath()} passHref className="w-full">
              <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                Ingresar
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

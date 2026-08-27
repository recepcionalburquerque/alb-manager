// src/app/dashboard/admin/users/page.tsx
'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, MoreHorizontal, User as UserIcon, Trash2, Edit, Search, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { userDatabase } from '@/lib/mock-data';
import { SESSIONS_KEY, useTabSession } from '@/hooks/use-tab-session';
import type { User } from '@/lib/types';
import { Switch } from '@/components/ui/switch';
import { toggleUserTotemVisibility, onUserMetadataChange, saveUserRate } from '@/lib/firestore';

const AVATAR_STORAGE_KEY = 'user_avatars_data';

export default function UsersPage() {
    const { user: loggedInUser } = useTabSession();
    const [users, setUsers] = useState<User[]>([]);
    const [avatars, setAvatars] = useState<Record<string, string>>({});
    const [userMetadata, setUserMetadata] = useState<Record<string, any>>({});
    const [editUser, setEditUser] = useState<User | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const { toast } = useToast();
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
        setUsers(userDatabase.users);

        // Listen to metadata changes (including Totem visibility and Hourly Rate)
        const unsubMetadata = onUserMetadataChange((metadata) => {
            setUserMetadata(metadata);
        });

        return () => unsubMetadata();
    }, []);

    const loadAvatars = () => {
        try {
            const storedAvatars = localStorage.getItem(AVATAR_STORAGE_KEY);
            if (storedAvatars) {
                setAvatars(JSON.parse(storedAvatars));
            }
        } catch (e) { console.error(e) }
    };

    useEffect(() => {
        loadAvatars();
        window.addEventListener('storage', loadAvatars);
        return () => window.removeEventListener('storage', loadAvatars);
    }, []);

    const handleEditUser = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!editUser) return;

        const formData = new FormData(event.currentTarget);
        const role = formData.get('role') as User['role'];

        const userIndex = userDatabase.users.findIndex(u => u.id === editUser.id);
        if (userIndex > -1) {
            userDatabase.users[userIndex].role = role;
        }
        setUsers([...userDatabase.users]);

        // Update active sessions in localStorage
        try {
            const sessionsRaw = localStorage.getItem(SESSIONS_KEY);
            if (sessionsRaw) {
                const sessions = JSON.parse(sessionsRaw);
                Object.keys(sessions).forEach(tabId => {
                    if (sessions[tabId].id === editUser.id) {
                        sessions[tabId].role = role;
                    }
                });
                localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
                window.dispatchEvent(new StorageEvent('storage', { key: SESSIONS_KEY }));
            }
        } catch (e) {
            console.error("Failed to update sessions in localStorage", e);
        }

        toast({
            title: "Usuario Actualizado",
            description: `El rol de ${editUser.name} ha sido actualizado a ${role}.`,
        });
        setEditUser(null);
    }

    const handleDeleteUser = (userId: string) => {
        const userToDelete = users.find(u => u.id === userId);
        userDatabase.users = userDatabase.users.filter(u => u.id !== userId);
        setUsers(userDatabase.users);
        toast({
            title: "Usuario Eliminado",
            description: `El usuario ${userToDelete?.name} ha sido eliminado.`,
        });
    }

    const handleRateChange = async (userId: string, newRate: number) => {
        try {
            await saveUserRate(userId, newRate);
            toast({
                title: "Monto Guardado",
                description: `El valor $/hora se ha actualizado correctamente en la nube.`
            });
        } catch (error) {
            toast({ title: "Error", description: "No se pudo guardar el valor hora.", variant: "destructive" });
        }
    };

    const handleToggleTotem = async (userId: string, currentVisible: boolean) => {
        try {
            await toggleUserTotemVisibility(userId, !currentVisible);
            toast({
                title: !currentVisible ? "Usuario Visible" : "Usuario Oculto",
                description: `La visibilidad en el Tótem ha sido actualizada.`
            });
        } catch (error) {
            toast({ title: "Error", description: "No se pudo actualizar la visibilidad.", variant: "destructive" });
        }
    }

    const getBadgeVariant = (role: User['role']): 'default' | 'secondary' | 'outline' => {
        switch (role) {
            case 'Administrador': return 'default';
            case 'Coordinador': return 'secondary';
            case 'Comprador': return 'secondary';
            case 'Operario': return 'outline';
            case 'Totem': return 'secondary';
            default: return 'outline';
        }
    }

    const filteredAndSortedUsers = useMemo(() => {
        const roleOrder: Record<User['role'], number> = {
            'Administrador': 1,
            'Coordinador': 2,
            'Comprador': 3,
            'Operario': 4,
            'Totem': 5
        };

        return users
            .filter(user =>
                user.name.toLowerCase().includes(searchQuery.toLowerCase())
            )
            .sort((a, b) => {
                const roleComparison = roleOrder[a.role] - roleOrder[b.role];
                if (roleComparison !== 0) {
                    return roleComparison;
                }
                return a.name.localeCompare(b.name);
            });
    }, [users, searchQuery]);

    if (!isClient) {
        return null;
    }

    return (
        <div className="space-y-8 p-4 md:p-6 lg:p-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline font-bold">Gestión de Usuarios</h1>
                    <p className="text-muted-foreground">Invita, edita y gestiona los roles de los usuarios de la plataforma.</p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Buscar por nombre de usuario..."
                            className="pl-8 sm:w-[300px]"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Usuario</TableHead>
                                <TableHead>Email</TableHead>
                                {loggedInUser?.role === 'Administrador' && (
                                    <TableHead>$/hora</TableHead>
                                )}
                                <TableHead>Rol</TableHead>
                                <TableHead>Tótem</TableHead>
                                <TableHead><span className="sr-only">Acciones</span></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredAndSortedUsers.map((user) => {
                                const fallback = user.name.substring(0, 2).toUpperCase();
                                const isVisibleInTotem = userMetadata[user.id]?.visibleEnTotem ?? user.visibleEnTotem ?? false;
                                const currentRate = userMetadata[user.id]?.ratePerHour ?? user.ratePerHour ?? 0;

                                return (
                                    <TableRow key={user.id}>
                                        <TableCell>
                                            <Link href={`/dashboard/admin/users/${user.id}`} className='flex items-center gap-3 hover:underline'>
                                                <Avatar>
                                                    <AvatarImage src={avatars[user.id] || user.avatarUrl || `https://placehold.co/150x150/CCCCCC/FFFFFF.png?text=${fallback}`} data-ai-hint="user avatar" />
                                                    <AvatarFallback>{fallback}</AvatarFallback>
                                                </Avatar>
                                                <span className="font-medium">{user.name}</span>
                                            </Link>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">{user.email}</TableCell>
                                        {loggedInUser?.role === 'Administrador' && (
                                            <TableCell>
                                                <Input
                                                    type="number"
                                                    className="max-w-[100px]"
                                                    key={`${user.id}-${currentRate}`}
                                                    defaultValue={currentRate}
                                                    onBlur={(e) => handleRateChange(user.id, Number(e.target.value))}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            (e.target as HTMLInputElement).blur();
                                                        }
                                                    }}
                                                />
                                            </TableCell>
                                        )}
                                        <TableCell>
                                            <Badge variant={getBadgeVariant(user.role)}>
                                                {user.role}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            {user.role === 'Operario' && (
                                                <Switch
                                                    checked={isVisibleInTotem}
                                                    onCheckedChange={() => handleToggleTotem(user.id, isVisibleInTotem)}
                                                />
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {user.id !== 'admin01' && (
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button aria-haspopup="true" size="icon" variant="ghost">
                                                            <MoreHorizontal className="h-4 w-4" />
                                                            <span className="sr-only">Toggle menu</span>
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem onClick={() => setEditUser(user)}>
                                                            <Edit className="mr-2 h-4 w-4" />
                                                            Editar Rol
                                                        </DropdownMenuItem>
                                                        <AlertDialog>
                                                            <AlertDialogTrigger asChild>
                                                                <DropdownMenuItem
                                                                    onSelect={(e) => e.preventDefault()}
                                                                    className="text-red-600 focus:text-red-600 focus:bg-red-50"
                                                                >
                                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                                    Eliminar
                                                                </DropdownMenuItem>
                                                            </AlertDialogTrigger>
                                                            <AlertDialogContent>
                                                                <AlertDialogHeader>
                                                                    <AlertDialogTitle>¿Estás seguro de eliminar a {user.name}?</AlertDialogTitle>
                                                                    <AlertDialogDescription>
                                                                        Esta acción no se puede deshacer. Se eliminará permanentemente al usuario y todos sus datos asociados.
                                                                    </AlertDialogDescription>
                                                                </AlertDialogHeader>
                                                                <AlertDialogFooter>
                                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                                    <AlertDialogAction onClick={() => handleDeleteUser(user.id)} className="bg-destructive hover:bg-destructive/90">Sí, eliminar</AlertDialogAction>
                                                                </AlertDialogFooter>
                                                            </AlertDialogContent>
                                                        </AlertDialog>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Dialog open={!!editUser} onOpenChange={(open) => !open && setEditUser(null)}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Editar Usuario</DialogTitle>
                        <DialogDescription>
                            Cambia el rol de {editUser?.name}.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleEditUser} className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label className="text-right">Email</Label>
                            <Input readOnly disabled value={editUser?.email || ''} className="col-span-3" />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="role-edit" className="text-right">Rol</Label>
                            <Select name="role" defaultValue={editUser?.role}>
                                <SelectTrigger id="role-edit" className="col-span-3">
                                    <SelectValue placeholder="Selecciona un rol" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Operario">Operario</SelectItem>
                                    <SelectItem value="Coordinador">Coordinador</SelectItem>
                                    <SelectItem value="Comprador">Comprador</SelectItem>
                                    <SelectItem value="Administrador">Administrador</SelectItem>
                                    <SelectItem value="Totem">Tótem</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <Button type="submit" className="w-full mt-4">Guardar Cambios</Button>
                    </form>
                </DialogContent>
            </Dialog>

        </div>
    );
}

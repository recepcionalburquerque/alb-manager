// src/lib/mock-data.ts
import type { User } from '@/lib/types';

const initialUsers: User[] = [
    { id: 'admin01', name: 'Admin Principal', email: 'albur1987@gmail.com', role: 'Administrador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/2C3E50/FFFFFF.png?text=AP' },
    { id: 'admin03', name: 'Roberto Alburquerque', email: 'roberto.o@alburquerquesrl.com.ar', role: 'Coordinador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/2C3E50/FFFFFF.png?text=RA' },
    { id: 'admin04', name: 'Analia Alburquerque', email: 'analia@alburquerquesrl.com.ar', role: 'Administrador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/E67E22/FFFFFF.png?text=AA' },
    { id: 'admin05', name: 'Fernando Alburquerque', email: 'fernando@alburquerquesrl.com.ar', role: 'Administrador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/2C3E50/FFFFFF.png?text=FA' },
    { id: 'admin06', name: 'Bruno Acevedo', email: 'administracion@alburquerquesrl.com.ar', role: 'Administrador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/2C3E50/FFFFFF.png?text=BA' },
    { id: 'coord01', name: 'Gabriel Miana', email: 'coordinador@taller.com', role: 'Coordinador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/95A5A6/FFFFFF.png?text=GM' },
    { id: 'coord02', name: 'Rafael Nuñez', email: 'recepcion@alburquerquesrl.com.ar', role: 'Administrador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/2C3E50/FFFFFF.png?text=RN' },
    { id: 'coord03', name: 'Test Coordinador', email: 'test.coordinador@taller.com', role: 'Coordinador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/7f8c8d/FFFFFF.png?text=TC' },
    { id: 'buyer01', name: 'Pablo Romano', email: 'compras@alburquerquesrl.com.ar', role: 'Comprador', password: '123456', ratePerHour: 0 },
    { id: 'buyer02', name: 'Test Comprador', email: 'test.comprador@taller.com', role: 'Comprador', password: '123456', ratePerHour: 0, avatarUrl: 'https://placehold.co/150x150/1ABC9C/FFFFFF.png?text=TC' },
    { id: 'totem01', name: 'Terminal Tótem Taller', email: 'totem@taller.com', role: 'Totem', password: '123456' },
    {
        id: 'user01',
        name: 'PAEZ ALBERTO',
        email: 'paez.alberto@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=AP',
        visibleEnTotem: true
    },
    {
        id: 'user02',
        name: 'PAEZ GABRIEL',
        email: 'paez.gabriel@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=GP',
        visibleEnTotem: true
    },
    {
        id: 'user03',
        name: 'OSCARI LUIS',
        email: 'oscari.luis@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=LO',
        visibleEnTotem: true
    },
    {
        id: 'user04',
        name: 'PEDERNERA WALTER',
        email: 'pedernera.walter@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=WP',
        visibleEnTotem: true
    },
    {
        id: 'user05',
        name: 'SANCHEZ GONZALO',
        email: 'sanchez.gonzalo@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=GS',
        visibleEnTotem: true
    },
    {
        id: 'user06',
        name: 'CORONEL DANIEL',
        email: 'coronel.daniel@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=DC',
        visibleEnTotem: true
    },
    {
        id: 'user07',
        name: 'NUÑEZ VICTOR',
        email: 'nunez.victor@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=VN',
        visibleEnTotem: true
    },
    {
        id: 'user08',
        name: 'FIGUEROA EMMANUEL',
        email: 'figueroa.emmanuel@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=EF',
        visibleEnTotem: true
    },
    {
        id: 'user09',
        name: 'LEGUIZAMON GONZALO',
        email: 'leguizamon.gonzalo@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=GL',
        visibleEnTotem: true
    },
    {
        id: 'user10',
        name: 'GRAMAJO MATIAS',
        email: 'gramajo.matias@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=MG',
        visibleEnTotem: true
    },
    {
        id: 'user11',
        name: 'PEDERNERA MATIAS',
        email: 'pedernera.matias@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=MP',
        visibleEnTotem: true
    },
    {
        id: 'user12',
        name: 'ARROYO JONATHAN',
        email: 'arroyo.jonathan@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=JA',
        visibleEnTotem: true
    },
    {
        id: 'user13',
        name: 'PEDERNERA FERMIN',
        email: 'pedernera.fermin@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=FP',
        visibleEnTotem: true
    },
    {
        id: 'user14',
        name: 'RODRIGUEZ LEANDRO',
        email: 'rodriguez.leandro@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=LR',
        visibleEnTotem: true
    },
    {
        id: 'user15',
        name: 'MIANA GABRIEL',
        email: 'miana.gabriel@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=GM',
        visibleEnTotem: true
    },
    { 
        id: 'user16', 
        name: 'Test Operario', 
        email: 'test.operario@taller.com', 
        role: 'Operario', 
        password: '123456', 
        ratePerHour: 0, 
        avatarUrl: 'https://placehold.co/150x150/7f8c8d/FFFFFF.png?text=TO',
        visibleEnTotem: false
    },
    {
        id: 'user17',
        name: 'ESTEBAN MONTEROS',
        email: 'montero.esteban@taller.com',
        role: 'Operario',
        password: '123456',
        ratePerHour: 0,
        avatarUrl: 'https://placehold.co/150x150/3498DB/FFFFFF.png?text=EM',
        visibleEnTotem: true
    },
];

export const userDatabase = {
  users: initialUsers,
};

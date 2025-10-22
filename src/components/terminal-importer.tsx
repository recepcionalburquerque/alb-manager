// src/components/terminal-importer.tsx
'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import * as XLSX from 'xlsx';
import { Button } from './ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { UploadCloud, FileText, CheckCircle, Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { useToast } from '@/hooks/use-toast';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Terminal } from '@/lib/types';

interface TerminalImporterProps {
  onImport: () => void;
}

const requiredHeaders = ['Tipo', 'Cantidad', 'Stock Mínimo', 'Costo Unitario (AR$)'];

export function TerminalImporter({ onImport }: TerminalImporterProps) {
  const [importedData, setImportedData] = useState<Partial<Terminal>[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const { toast } = useToast();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setFileName(file.name);
    setError(null);
    setImportedData([]);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = event.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet) as any[];

        if (json.length === 0) {
            setError('El archivo está vacío.');
            return;
        }

        const headers = Object.keys(json[0]).map(h => h.trim());
        const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));

        if (missingHeaders.length > 0) {
            setError(`Faltan columnas requeridas: ${missingHeaders.join(', ')}`);
            return;
        }
        
        const formattedData: Partial<Terminal>[] = json.map(row => {
            const tipoRaw = String(row['Tipo'] || '').trim();
            let tipo: 'Ojal' | 'Pala' | 'Tubo de Empalme' | undefined = undefined;
            if (['Ojal', 'Pala', 'Tubo de Empalme'].includes(tipoRaw)) {
                tipo = tipoRaw as 'Ojal' | 'Pala' | 'Tubo de Empalme';
            }

            const subtipoRaw = String(row['Subtipo (Pala)'] || '').trim();
            const subtipo: 'Macho' | 'Hembra' | undefined = ['Macho', 'Hembra'].includes(subtipoRaw) ? subtipoRaw as 'Macho' | 'Hembra' : undefined;

            return {
                tipo: tipo,
                seccion: String(row['Sección (mm²)'] || ''),
                diametroOjal: String(row['Ø Ojal (pulgadas)'] || ''),
                subtipo: subtipo,
                ancho: Number(String(row['Ancho Pala (mm)'] || '0').replace(',', '.')),
                cantidad: parseInt(String(row['Cantidad'] || '0'), 10),
                costoUnitario: Number(String(row['Costo Unitario (AR$)'] || '0').replace(',', '.')),
                stockMinimo: parseInt(String(row['Stock Mínimo'] || '0'), 10),
            }
        });
        
        setImportedData(formattedData);
      } catch (e) {
        setError('Error al procesar el archivo. Verifique que sea un .xlsx válido.');
        console.error(e);
      }
    };
    reader.readAsBinaryString(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] },
    maxFiles: 1
  });

  const processAndSaveData = async (dataToSave: Partial<Terminal>[]) => {
      try {
        let processedCount = 0;
        let skippedCount = 0;

        const promises = dataToSave.map(item => {
            if (!item.tipo) {
                skippedCount++;
                return Promise.resolve();
            }
            
            let id: string;
            const cleanItem: any = { tipo: item.tipo };

            switch (item.tipo) {
                case 'Ojal': {
                    if (!item.seccion || !item.diametroOjal) { skippedCount++; return Promise.resolve(); }
                    const sanitizedDiametro = item.diametroOjal.replace(/\//g, '-');
                    id = `${item.tipo}-${item.seccion}-${sanitizedDiametro}`.replace(/\s/g, '_').toUpperCase();
                    cleanItem.seccion = item.seccion;
                    cleanItem.diametroOjal = item.diametroOjal;
                    break;
                }
                case 'Pala': {
                    if (!item.subtipo || !item.ancho) { skippedCount++; return Promise.resolve(); }
                    id = `${item.tipo}-${item.subtipo}-${item.ancho}`.replace(/\s/g, '_').toUpperCase();
                    cleanItem.subtipo = item.subtipo;
                    cleanItem.ancho = item.ancho;
                    break;
                }
                case 'Tubo de Empalme': {
                    if (!item.seccion) { skippedCount++; return Promise.resolve(); }
                    id = `${item.tipo}-${item.seccion}`.replace(/\s/g, '_').toUpperCase();
                    cleanItem.seccion = item.seccion;
                    break;
                }
                default:
                    skippedCount++;
                    return Promise.resolve();
            }

            const terminalDoc: Terminal = {
                ...cleanItem,
                id: id,
                cantidad: item.cantidad || 0,
                costoUnitario: item.costoUnitario || 0,
                stockMinimo: item.stockMinimo || 0,
                ultimaActualizacion: Timestamp.now(),
            };
            
            const docRef = doc(db, 'almacen_terminales', terminalDoc.id);
            processedCount++;
            return setDoc(docRef, terminalDoc, { merge: true });
        });
        
        await Promise.all(promises);
        
        toast({
            title: "Importación Finalizada",
            description: `${processedCount} registros de terminales guardados. ${skippedCount > 0 ? `${skippedCount} filas fueron omitidas por datos incompletos.` : ''}`,
        });

        onImport();
      } catch (e) {
         console.error("Error saving terminales:", e);
         toast({ title: "Error de Importación", description: "No se pudieron guardar los datos.", variant: "destructive" });
      }
  };

  const handleConfirmImport = () => {
    if (importedData.length > 0) {
       processAndSaveData(importedData);
    }
  };

  const downloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
        { 
            'Tipo': 'Ojal',
            'Sección (mm²)': '2.5mm²',
            'Ø Ojal (pulgadas)': '5/32',
            'Subtipo (Pala)': '',
            'Ancho Pala (mm)': '',
            'Cantidad': 100,
            'Stock Mínimo': 20,
            'Costo Unitario (AR$)': 50.75,
        },
        { 
            'Tipo': 'Pala',
            'Sección (mm²)': '', // Este campo puede estar vacío para 'Pala'
            'Ø Ojal (pulgadas)': '',
            'Subtipo (Pala)': 'Hembra',
            'Ancho Pala (mm)': 6.3,
            'Cantidad': 50,
            'Stock Mínimo': 10,
            'Costo Unitario (AR$)': 65.00,
        },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Plantilla Terminales");
    XLSX.writeFile(wb, "plantilla_importacion_terminales.xlsx");
  };

  return (
    <div className="space-y-4">
        <Alert>
            <FileText className="h-4 w-4" />
            <AlertTitle>Formato del Archivo</AlertTitle>
            <AlertDescription className="flex flex-col sm:flex-row justify-between sm:items-center">
                <span>El Excel debe tener las columnas requeridas para cada tipo.</span>
                 <Button variant="link" size="sm" onClick={downloadTemplate} className="p-0 h-auto self-start sm:self-center">Descargar Plantilla</Button>
            </AlertDescription>
        </Alert>
        
        <Alert variant="default" className="bg-blue-50 border-blue-200 text-blue-800 [&>svg]:text-blue-600">
            <Info className="h-4 w-4" />
            <AlertTitle>Reglas de Importación</AlertTitle>
            <AlertDescription>
                 <ul className="list-disc list-inside text-xs space-y-1 mt-1">
                    <li><b>Actualización:</b> Si un terminal ya existe, sus datos serán <strong>actualizados</strong>.</li>
                    <li><b>Nuevos Ítems:</b> Si no existe, será <strong>añadido</strong> como nuevo.</li>
                    <li><b>Validación:</b> Las filas con datos incompletos para su 'Tipo' serán <strong>omitidas</strong>.</li>
                    <li><b>Sin Eliminaciones:</b> La importación <strong>no elimina</strong> ítems del sistema.</li>
                </ul>
            </AlertDescription>
        </Alert>
    
      {!fileName && (
         <div {...getRootProps()} className={`p-10 border-2 border-dashed rounded-lg text-center cursor-pointer transition-colors ${isDragActive ? 'border-primary bg-primary/10' : 'border-input hover:border-primary/50'}`}>
            <input {...getInputProps()} />
            <UploadCloud className="mx-auto h-12 w-12 text-muted-foreground" />
            {isDragActive ?
              <p className="mt-2 text-primary">Suelta el archivo aquí...</p> :
              <p className="mt-2 text-muted-foreground">Arrastra y suelta un archivo .xlsx aquí</p>
            }
        </div>
      )}

      {fileName && (
          <div className="p-4 border rounded-lg bg-muted/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="h-6 w-6 text-primary"/>
                <div>
                    <p className="font-semibold">{fileName}</p>
                    <p className="text-sm text-muted-foreground">{importedData.length} terminales encontrados.</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => { setFileName(null); setImportedData([]); setError(null); }}>Cambiar Archivo</Button>
          </div>
      )}
      
      {error && <p className="text-sm text-destructive">{error}</p>}
      
      {importedData.length > 0 && (
        <div className="space-y-4">
          <h4 className="font-semibold">Vista Previa de la Importación</h4>
          <div className="max-h-60 overflow-auto rounded-md border">
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Sección</TableHead>
                    <TableHead>Ø Ojal</TableHead>
                    <TableHead>Subtipo</TableHead>
                    <TableHead>Ancho</TableHead>
                    <TableHead>Cantidad</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {importedData.slice(0, 100).map((item, index) => (
                    <TableRow key={index}>
                        <TableCell>{item.tipo}</TableCell>
                        <TableCell>{item.seccion}</TableCell>
                        <TableCell>{item.diametroOjal}</TableCell>
                        <TableCell>{item.subtipo}</TableCell>
                        <TableCell>{item.ancho}</TableCell>
                        <TableCell>{item.cantidad}</TableCell>
                    </TableRow>
                ))}
                </TableBody>
            </Table>
          </div>
           <Button onClick={handleConfirmImport} className="w-full">
               <CheckCircle className="mr-2 h-4 w-4" />
               Confirmar e Importar {importedData.length} Terminales
            </Button>
        </div>
      )}
    </div>
  );
}

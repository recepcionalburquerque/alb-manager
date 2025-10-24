// src/components/aislante-importer.tsx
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
import type { Aislante } from '@/lib/types';

interface AislanteImporterProps {
  onImport: () => void;
}

const requiredHeaders = ['Tipo', 'Espesor (mm)', 'Proveedor', 'Cantidad (Kg)', 'Stock Mínimo (Kg)', 'Costo por Kg (AR$)'];

export function AislanteImporter({ onImport }: AislanteImporterProps) {
  const [importedData, setImportedData] = useState<Omit<Aislante, 'id' | 'ultimaActualizacion'>[]>([]);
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
            setError('El archivo está vacío o no tiene datos en la primera hoja.');
            return;
        }

        const headers = Object.keys(json[0]).map(h => h.trim());
        const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));

        if (missingHeaders.length > 0) {
            setError(`Faltan las siguientes columnas requeridas: ${missingHeaders.join(', ')}`);
            return;
        }
        
        const formattedData: Omit<Aislante, 'id' | 'ultimaActualizacion'>[] = json.map(row => {
          const tipoRaw = String(row['Tipo'] || '').trim().toUpperCase();
          let tipo: 'NPN' | 'DMD' | 'NOMEX' = 'NPN'; // Default
          if (['NPN', 'DMD', 'NOMEX'].includes(tipoRaw)) {
              tipo = tipoRaw as 'NPN' | 'DMD' | 'NOMEX';
          }
            
          return {
              tipo: tipo,
              espesor: Number(String(row['Espesor (mm)'] || '0').replace(',', '.')),
              proveedor: String(row['Proveedor'] || '').toUpperCase().trim(),
              cantidad: Number(String(row['Cantidad (Kg)'] || '0').replace(',', '.')),
              costoUnitario: Number(String(row['Costo por Kg (AR$)'] || '0').replace(',', '.')),
              stockMinimo: Number(String(row['Stock Mínimo (Kg)'] || '0').replace(',', '.')),
          }
        });
        
        setImportedData(formattedData);
      } catch (e) {
        setError('Hubo un error al procesar el archivo. Asegúrese de que sea un archivo .xlsx válido.');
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

  const processAndSaveData = async (dataToSave: Omit<Aislante, 'id' | 'ultimaActualizacion'>[]) => {
      try {
        let processedCount = 0;
        const promises = dataToSave.map(item => {
            if (!item.tipo || !item.espesor || !item.proveedor) return Promise.resolve();

            const aislanteDoc: Aislante = {
                id: `${item.tipo}-${item.espesor}-${item.proveedor}`,
                tipo: item.tipo,
                espesor: item.espesor,
                proveedor: item.proveedor,
                cantidad: item.cantidad,
                costoUnitario: item.costoUnitario,
                stockMinimo: item.stockMinimo,
                ultimaActualizacion: Timestamp.now(),
            };
            
            const docRef = doc(db, 'almacen_aislantes', aislanteDoc.id);
            processedCount++;
            return setDoc(docRef, aislanteDoc, { merge: true });
        });
        
        await Promise.all(promises);
        
        toast({
            title: "Importación Exitosa",
            description: `${processedCount} registros de aislantes han sido guardados.`,
        });

        onImport();
      } catch (e) {
         console.error("Error saving aislantes:", e);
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
            'Tipo': 'NPN',
            'Espesor (mm)': '0.25',
            'Proveedor': 'IMS',
            'Cantidad (Kg)': 20,
            'Stock Mínimo (Kg)': 5,
            'Costo por Kg (AR$)': 30000.00,
        },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Plantilla Aislantes");
    XLSX.writeFile(wb, "plantilla_importacion_aislantes.xlsx");
  };

  return (
    <div className="space-y-4">
        <Alert>
            <FileText className="h-4 w-4" />
            <AlertTitle>Formato del Archivo</AlertTitle>
            <AlertDescription className="flex flex-col sm:flex-row justify-between sm:items-center">
                <span>El Excel debe tener las columnas requeridas.</span>
                 <Button variant="link" size="sm" onClick={downloadTemplate} className="p-0 h-auto self-start sm:self-center">Descargar Plantilla</Button>
            </AlertDescription>
        </Alert>
        
        <Alert variant="default" className="bg-blue-50 border-blue-200 text-blue-800 [&>svg]:text-blue-600">
            <Info className="h-4 w-4" />
            <AlertTitle>Reglas de Importación</AlertTitle>
            <AlertDescription>
                 <ul className="list-disc list-inside text-xs space-y-1 mt-1">
                    <li><b>Actualización:</b> Si un ítem del Excel ya existe (mismo Tipo, Espesor y Proveedor), sus datos serán <strong>actualizados</strong>.</li>
                    <li><b>Nuevos Ítems:</b> Si un ítem no existe, será <strong>añadido</strong> como nuevo.</li>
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
              <p className="mt-2 text-muted-foreground">Arrastra y suelta un archivo .xlsx aquí, o haz clic para seleccionar</p>
            }
        </div>
      )}

      {fileName && (
          <div className="p-4 border rounded-lg bg-muted/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="h-6 w-6 text-primary"/>
                <div>
                    <p className="font-semibold">{fileName}</p>
                    <p className="text-sm text-muted-foreground">{importedData.length} aislantes encontrados.</p>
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
                    <TableHead>Espesor</TableHead>
                    <TableHead>Proveedor</TableHead>
                    <TableHead>Cantidad</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {importedData.slice(0, 100).map((item, index) => (
                    <TableRow key={index}>
                        <TableCell>{item.tipo}</TableCell>
                        <TableCell>{item.espesor}</TableCell>
                        <TableCell>{item.proveedor}</TableCell>
                        <TableCell>{item.cantidad}</TableCell>
                    </TableRow>
                ))}
                </TableBody>
            </Table>
          </div>
           <Button onClick={handleConfirmImport} className="w-full">
               <CheckCircle className="mr-2 h-4 w-4" />
               Confirmar e Importar {importedData.length} Aislantes
            </Button>
        </div>
      )}
    </div>
  );
}

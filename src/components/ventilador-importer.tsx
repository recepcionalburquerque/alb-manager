// src/components/ventilador-importer.tsx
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
import type { Ventilador } from '@/lib/types';

interface VentiladorImporterProps {
  onImport: () => void;
}

const requiredHeaders = ['Medidas (ØEje x ØExt)', 'Marca', 'Cantidad', 'Stock Mínimo', 'Costo Unitario (AR$)'];

export function VentiladorImporter({ onImport }: VentiladorImporterProps) {
  const [importedData, setImportedData] = useState<Omit<Ventilador, 'id' | 'ultimaActualizacion'>[]>([]);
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
        
        const formattedData: Omit<Ventilador, 'id' | 'ultimaActualizacion'>[] = json.map(row => {
          const marcaRaw = String(row['Marca'] || '').trim().toLowerCase();
          const marca: 'WEG' | 'Genérica' = marcaRaw === 'weg' ? 'WEG' : 'Genérica';

          const medidas = String(row['Medidas (ØEje x ØExt)'] || '').toLowerCase().trim();
          const [eje, ext] = medidas.split('x').map(p => parseFloat(p.replace(',', '.')));

          return {
            diametroEje: eje || 0,
            diametroExterior: ext || 0,
            marca: marca,
            cantidad: Number(String(row['Cantidad'] || '0').replace(',', '.')),
            costoUnitario: Number(String(row['Costo Unitario (AR$)'] || '0').replace(',', '.')),
            stockMinimo: Number(String(row['Stock Mínimo'] || '0').replace(',', '.')),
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

  const processAndSaveData = async (dataToSave: Omit<Ventilador, 'id' | 'ultimaActualizacion'>[]) => {
      try {
        let processedCount = 0;
        const promises = dataToSave.map(item => {
            if (!item.diametroEje || !item.diametroExterior || !item.marca) return Promise.resolve();
            
            const ventiladorDoc: Ventilador = {
                id: `${item.diametroEje}x${item.diametroExterior}-${item.marca}`,
                diametroEje: item.diametroEje,
                diametroExterior: item.diametroExterior,
                marca: item.marca,
                cantidad: item.cantidad,
                costoUnitario: item.costoUnitario,
                stockMinimo: item.stockMinimo,
                ultimaActualizacion: Timestamp.now(),
            };
            
            const docRef = doc(db, 'almacen_ventiladores', ventiladorDoc.id);
            processedCount++;
            return setDoc(docRef, ventiladorDoc, { merge: true });
        });
        
        await Promise.all(promises);
        
        toast({
            title: "Importación Exitosa",
            description: `${processedCount} registros de ventiladores han sido guardados.`,
        });

        onImport();
      } catch (e) {
         console.error("Error saving ventiladores:", e);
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
            'Medidas (ØEje x ØExt)': '25x180',
            'Marca': 'Genérica',
            'Cantidad': 10,
            'Stock Mínimo': 2,
            'Costo Unitario (AR$)': 3200.00,
        },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Plantilla Ventiladores");
    XLSX.writeFile(wb, "plantilla_importacion_ventiladores.xlsx");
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
                    <li><b>Actualización:</b> Si un ventilador ya existe (mismas Medidas y Marca), sus datos serán <strong>actualizados</strong>.</li>
                    <li><b>Nuevos Ítems:</b> Si no existe, será <strong>añadido</strong> como nuevo.</li>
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
                    <p className="text-sm text-muted-foreground">{importedData.length} ventiladores encontrados.</p>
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
                    <TableHead>ØEje</TableHead>
                    <TableHead>ØExt</TableHead>
                    <TableHead>Marca</TableHead>
                    <TableHead>Cantidad</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {importedData.slice(0, 100).map((item, index) => (
                    <TableRow key={index}>
                        <TableCell>{item.diametroEje}</TableCell>
                        <TableCell>{item.diametroExterior}</TableCell>
                        <TableCell>{item.marca}</TableCell>
                        <TableCell>{item.cantidad}</TableCell>
                    </TableRow>
                ))}
                </TableBody>
            </Table>
          </div>
           <Button onClick={handleConfirmImport} className="w-full">
               <CheckCircle className="mr-2 h-4 w-4" />
               Confirmar e Importar {importedData.length} Ventiladores
            </Button>
        </div>
      )}
    </div>
  );
}

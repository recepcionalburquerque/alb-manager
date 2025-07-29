// src/components/ideal-time-importer.tsx
'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import * as XLSX from 'xlsx';
import { Button } from './ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { UploadCloud, FileText, CheckCircle, Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { useToast } from '@/hooks/use-toast';
import { availableTasks } from '@/lib/constants';
import { upsertIdealTime, IdealTime } from '@/lib/firestore';

interface ExcelRow {
    'Potencia': string;
    'Tarea': string;
    'Tiempo (horas)': number | null;
}

interface IdealTimeImporterProps {
  onImport: () => void;
}

const requiredHeaders = ['Potencia', 'Tarea', 'Tiempo (horas)'];

export function IdealTimeImporter({ onImport }: IdealTimeImporterProps) {
  const [importedData, setImportedData] = useState<ExcelRow[]>([]);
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

        const headers = Object.keys(json[0]);
        const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));

        if (missingHeaders.length > 0) {
            setError(`Faltan las siguientes columnas requeridas: ${missingHeaders.join(', ')}`);
            return;
        }
        
        const formattedData: ExcelRow[] = json.map(row => {
          const timeValue = row['Tiempo (horas)'];
          let time: number | null = null;
          if (timeValue !== null && timeValue !== undefined && String(timeValue).trim() !== '') {
              const parsedTime = Number(String(timeValue).replace(',', '.'));
              if (!isNaN(parsedTime)) {
                  time = parsedTime;
              }
          }
          
          const potenciaValue = String(row['Potencia'] || '').replace(',', '.');

          return {
            'Potencia': potenciaValue,
            'Tarea': String(row['Tarea']),
            'Tiempo (horas)': time,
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
  
  const processAndSaveData = async (dataToSave: ExcelRow[]) => {
      try {
        let processedCount = 0;

        const promises = dataToSave.map(item => {
            const power = item['Potencia'];
            const taskLabel = item['Tarea']; 
            const time = item['Tiempo (horas)'];

            if (!power || !taskLabel || typeof time !== 'number') return Promise.resolve();
            
            const task = availableTasks.find(t => t.label === taskLabel);
            
            if (!task) {
                console.warn(`Tarea "${taskLabel}" no encontrada en availableTasks. Saltando...`);
                return Promise.resolve();
            }

            const idealTimeDoc: IdealTime = {
                id: `${power}-${task.id}`,
                power,
                task: task.label,
                time,
            };
            processedCount++;
            return upsertIdealTime(idealTimeDoc);
        });
        
        await Promise.all(promises);
        
        toast({
            title: (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <span className="font-semibold">Importación Exitosa</span>
                  </div>
              ),
            description: `${processedCount} registros de tiempo ideal han sido guardados.`,
        });

        onImport();
      } catch (e) {
         console.error("Error saving ideal times:", e);
         toast({ title: "Error de Importación", description: "No se pudieron guardar los tiempos en la base de datos.", variant: "destructive" });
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
            'Potencia': '10 HP', 
            'Tarea': 'Bobinado',
            'Tiempo (horas)': '5,0'
        },
        { 
            'Potencia': '10 HP', 
            'Tarea': 'Mecanizado y tornería',
            'Tiempo (horas)': '2,5'
        },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Plantilla Tiempos");
    XLSX.writeFile(wb, "plantilla_tiempos_ideales.xlsx");
  };

  return (
    <div className="space-y-3">
        <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
                <span>El Excel debe tener las columnas requeridas.</span>
                <Button variant="link" size="sm" onClick={downloadTemplate} className="p-0 h-auto">Descargar Plantilla</Button>
            </div>
             <p className="text-muted-foreground">
                Puede usar comas (,) o puntos (.) para los decimales. El sistema los unificará automáticamente.
             </p>
        </div>
    
        {!fileName && (
         <div {...getRootProps()} className={`p-8 border-2 border-dashed rounded-lg text-center cursor-pointer transition-colors ${isDragActive ? 'border-primary bg-primary/10' : 'border-input hover:border-primary/50'}`}>
            <input {...getInputProps()} />
            <UploadCloud className="mx-auto h-10 w-10 text-muted-foreground" />
            {isDragActive ?
              <p className="mt-2 text-primary">Suelta el archivo aquí...</p> :
              <p className="mt-2 text-sm text-muted-foreground">Arrastra y suelta un archivo .xlsx, o haz clic para seleccionar</p>
            }
        </div>
      )}

      {fileName && (
          <div className="p-3 border rounded-lg bg-muted/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-primary"/>
                <div>
                    <p className="font-semibold text-sm">{fileName}</p>
                    <p className="text-xs text-muted-foreground">{importedData.length} registros encontrados.</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => { setFileName(null); setImportedData([]); setError(null); }}>Cambiar Archivo</Button>
          </div>
      )}
      
      {error && <p className="text-sm text-destructive">{error}</p>}
      
      {importedData.length > 0 && (
        <div className="space-y-3">
          <h4 className="font-semibold text-sm">Vista Previa</h4>
          <div className="max-h-40 overflow-auto rounded-md border">
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>Potencia</TableHead>
                    <TableHead>Tarea</TableHead>
                    <TableHead>Tiempo</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {importedData.slice(0, 100).map((item, index) => ( // Show up to 100 rows in preview
                    <TableRow key={index}>
                        <TableCell>{item.Potencia}</TableCell>
                        <TableCell>{item.Tarea}</TableCell>
                        <TableCell>{item['Tiempo (horas)'] !== null ? String(item['Tiempo (horas)']).replace('.', ',') : ''}</TableCell>
                    </TableRow>
                ))}
                </TableBody>
            </Table>
          </div>
           <Button onClick={handleConfirmImport} className="w-full">
               <CheckCircle className="mr-2 h-4 w-4" />
               Confirmar e Importar {importedData.length} Tiempos
            </Button>
        </div>
      )}
    </div>
  );
}

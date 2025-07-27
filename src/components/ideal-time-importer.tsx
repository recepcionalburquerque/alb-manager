// src/components/ideal-time-importer.tsx
'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import * as XLSX from 'xlsx';
import { Button } from './ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { UploadCloud, FileText, CheckCircle, DatabaseZap } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { useToast } from '@/hooks/use-toast';
import { suggestedTimes as hardcodedSuggestedTimes, clearSuggestedTimes, availableTasks } from '@/lib/constants';
import { upsertIdealTime, IdealTime, clearIdealTimes } from '@/lib/firestore';
import { Separator } from './ui/separator';

interface ExcelRow {
    'Potencia': string;
    'Tarea': string;
    'Tiempo (horas)': number;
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
        
        const formattedData: ExcelRow[] = json.map(row => ({
          'Potencia': String(row['Potencia']),
          'Tarea': String(row['Tarea']),
          'Tiempo (horas)': Number(String(row['Tiempo (horas)']).replace(',', '.')),
        }));
        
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
  
  const processAndSaveData = async (dataToSave: ExcelRow[], isInitialLoad = false) => {
      try {
        if (isInitialLoad) {
            await clearIdealTimes();
        }

        const promises = dataToSave.map(item => {
            const power = item['Potencia'];
            const taskIdentifier = item['Tarea']; 
            const time = item['Tiempo (horas)'];

            if (!power || !taskIdentifier || isNaN(time)) return Promise.resolve();
            
            const task = availableTasks.find(t => t.id === taskIdentifier);
            if (!task) {
                console.warn(`Tarea con ID "${taskIdentifier}" no encontrada en availableTasks. Saltando...`);
                return Promise.resolve();
            }

            const idealTimeDoc: IdealTime = {
                id: `${power}-${task.id}`,
                power,
                task: task.label, // Store the human-readable label
                time,
            };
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
            description: `${dataToSave.length} registros de tiempo ideal han sido guardados en la base de datos.`,
        });
        
        if (isInitialLoad) {
            clearSuggestedTimes();
        }

        onImport(); // This closes the dialog
      } catch (e) {
         console.error("Error saving ideal times:", e);
         toast({ title: "Error de Importación", description: "No se pudieron guardar los tiempos en la base de datos.", variant: "destructive" });
      }
  };

  const handleConfirmImport = () => {
    if (importedData.length > 0) {
       const dataToProcess = importedData.map(item => {
           const task = availableTasks.find(t => t.label === item.Tarea);
           return {
               ...item,
               Tarea: task ? task.id : item.Tarea, // Convert label to ID
           };
       });
       processAndSaveData(dataToProcess);
    }
  };
  
  const handleInitialLoad = () => {
    const dataFromConstants: ExcelRow[] = [];
    Object.entries(hardcodedSuggestedTimes).forEach(([power, tasks]) => {
        Object.entries(tasks).forEach(([taskId, time]) => {
            dataFromConstants.push({
                'Potencia': power,
                'Tarea': taskId, // Use task ID from constants
                'Tiempo (horas)': time,
            });
        });
    });
    
    if (dataFromConstants.length > 0) {
        processAndSaveData(dataFromConstants, true);
    } else {
        toast({ title: "Sin Datos", description: "No se encontraron tiempos para cargar desde las constantes.", variant: "destructive"});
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
    <div className="space-y-4">
        <div className="space-y-2">
            <h4 className="font-semibold text-center">Opción 1: Carga Inicial (Recomendado)</h4>
            <p className="text-sm text-muted-foreground text-center">
                Cargue la base de datos con los tiempos sugeridos predefinidos en la aplicación. Esto borrará los datos anteriores.
            </p>
            <Button onClick={handleInitialLoad} className="w-full">
                <DatabaseZap className="mr-2 h-4 w-4" />
                Cargar Tiempos Ideales Iniciales
            </Button>
        </div>

        <Separator />

        <div className="space-y-2">
            <h4 className="font-semibold text-center">Opción 2: Importar desde Excel</h4>
            <Alert>
                <FileText className="h-4 w-4" />
                <AlertTitle>Formato del Archivo</AlertTitle>
                <AlertDescription className="flex flex-col sm:flex-row justify-between sm:items-center">
                    <span>El Excel debe tener las columnas requeridas.</span>
                     <Button variant="link" size="sm" onClick={downloadTemplate} className="p-0 h-auto self-start sm:self-center">Descargar Plantilla</Button>
                </AlertDescription>
            </Alert>
        
            {!fileName && (
             <div {...getRootProps()} className={`mt-2 p-10 border-2 border-dashed rounded-lg text-center cursor-pointer transition-colors ${isDragActive ? 'border-primary bg-primary/10' : 'border-input hover:border-primary/50'}`}>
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
                        <p className="text-sm text-muted-foreground">{importedData.length} registros encontrados.</p>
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
                        <TableHead>Potencia</TableHead>
                        <TableHead>Tarea</TableHead>
                        <TableHead>Tiempo (horas)</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {importedData.map((item, index) => (
                        <TableRow key={index}>
                            <TableCell>{item.Potencia}</TableCell>
                            <TableCell>{item.Tarea}</TableCell>
                            <TableCell>{item['Tiempo (horas)']}</TableCell>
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
    </div>
  );
}

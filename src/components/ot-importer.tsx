
'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import * as XLSX from 'xlsx';
import { Button } from './ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { UploadCloud, FileText, CheckCircle } from 'lucide-react';
import type { OT } from '@/app/dashboard/ots/page';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';


interface OtImporterProps {
  onImport: (data: Omit<OT, 'status'>[]) => void;
}

const requiredHeaders = ['OT Nº', 'Cliente', 'Marca', 'Tipo', 'Potencia', 'RPM', 'Tension', 'Falla Aparente', 'Observaciones'];

export function OtImporter({ onImport }: OtImporterProps) {
  const [importedData, setImportedData] = useState<Omit<OT, 'status'>[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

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
        
        const formattedData = json.map(row => ({
          id: String(row['OT Nº']),
          cliente: String(row['Cliente']),
          marca: String(row['Marca']),
          type: String(row['Tipo']),
          power: String(row['Potencia']),
          rpm: String(row['RPM']),
          tension: String(row['Tension']),
          fallaAparente: String(row['Falla Aparente']),
          observaciones: String(row['Observaciones']),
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

  const handleConfirmImport = () => {
    if (importedData.length > 0) {
      onImport(importedData);
    }
  };
  
  const downloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
        { 
            'OT Nº': 'OT-00001', 
            'Cliente': 'Cliente A',
            'Marca': 'WEG',
            'Tipo': 'Motor', 
            'Potencia': '10 HP', 
            'RPM': '1500', 
            'Tension': '380V',
            'Falla Aparente': 'No arranca',
            'Observaciones': 'Carcasa con óxido'
        },
        { 
            'OT Nº': 'OT-00002', 
            'Cliente': 'Cliente B',
            'Marca': 'Grundfos',
            'Tipo': 'Bomba', 
            'Potencia': '5.5 HP', 
            'RPM': '3000', 
            'Tension': '220V',
            'Falla Aparente': 'Pierde agua por el sello',
            'Observaciones': 'Viene sin caja de conexiones'
        },
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Plantilla OTs");
    XLSX.writeFile(wb, "plantilla_ots.xlsx");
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
                    <TableHead>OT Nº</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Tipo</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {importedData.map((ot, index) => (
                    <TableRow key={index}>
                    <TableCell className="font-mono">{ot.id}</TableCell>
                    <TableCell>{ot.cliente}</TableCell>
                    <TableCell>{ot.type}</TableCell>
                    </TableRow>
                ))}
                </TableBody>
            </Table>
          </div>
           <Button onClick={handleConfirmImport} className="w-full">
               <CheckCircle className="mr-2 h-4 w-4" />
               Confirmar e Importar {importedData.length} OTs
            </Button>
        </div>
      )}

    </div>
  );
}

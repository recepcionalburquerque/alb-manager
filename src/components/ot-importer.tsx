'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import * as XLSX from 'xlsx';
import { Button } from './ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { UploadCloud, FileText, CheckCircle } from 'lucide-react';
import type { OT } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

interface OtImporterProps {
  onImport: (data: Omit<OT, 'status'>[]) => void;
}

const BRAND_CATALOG_KEY = 'brand_catalog_data';

const requiredHeaders = ['OT', 'CLIENTE', 'MARCA', 'EQUIPO', 'HP', 'RPM', 'TENSION', 'FALLA', 'OBSERVACION'];
const allPossibleHeaders = [
    'OT', 'FECHA', 'CLIENTE', 'CONTACTO', 'REMITO', 'CODIGO CLIENTE', 'SOLICITO', 'EQUIPO', 'MARCA', 'MODELO', 'HP', 'RPM', 
    'KW', 'TENSION', 'HZ', 'Nº SERIE', 'OBSERVACION', 'FALLA', 'ESTADO DE TRABAJO', 
    'Presup Nº', 'ORDEN', 'Fecha entrega', 'PRECIO FINAL', 'SEÑA'
];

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
            setError(`Faltan las siguientes columnas requeridas en el Excel: ${missingHeaders.join(', ')}`);
            return;
        }
        
        const newBrands: string[] = [];
        const formattedData: Omit<OT, 'status'>[] = json.map(row => {
          const marca = String(row['MARCA'] || '').trim();
          if (marca && !newBrands.includes(marca)) {
              newBrands.push(marca);
          }
          return {
            id: String(row['OT']),
            cliente: String(row['CLIENTE']),
            marca: marca,
            type: String(row['EQUIPO']),
            power: String(row['HP']),
            rpm: String(row['RPM']),
            tension: String(row['TENSION']),
            hz: String(row['HZ'] || '50 Hz'),
            fallaAparente: String(row['FALLA'] || ''),
            observaciones: String(row['OBSERVACION'] || ''),
            modelo: String(row['MODELO'] || ''),
            codCliente: String(row['CODIGO CLIENTE'] || ''),
          }
        });
        
        // Update brand catalog "behind the scenes"
        if (newBrands.length > 0) {
           try {
                const storedBrands = localStorage.getItem(BRAND_CATALOG_KEY);
                const brands: string[] = storedBrands ? JSON.parse(storedBrands) : [];
                let brandsUpdated = false;
                newBrands.forEach(brand => {
                    if (!brands.includes(brand)) {
                        brands.push(brand);
                        brandsUpdated = true;
                    }
                });
                if (brandsUpdated) {
                    localStorage.setItem(BRAND_CATALOG_KEY, JSON.stringify(brands));
                }
            } catch (e) {
                console.error("Failed to update brand catalog from import:", e);
            }
        }
        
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
    const templateData: Record<string, string> = {};
    allPossibleHeaders.forEach(header => {
        // Pre-fill with example data for clarity
        switch(header) {
            case 'OT': templateData[header] = 'OT-00001'; break;
            case 'CLIENTE': templateData[header] = 'Cliente de Ejemplo'; break;
            case 'MARCA': templateData[header] = 'WEG'; break;
            case 'EQUIPO': templateData[header] = 'Motor'; break;
            case 'HP': templateData[header] = '10 HP'; break;
            case 'RPM': templateData[header] = '1500'; break;
            case 'TENSION': templateData[header] = '380V'; break;
            case 'HZ': templateData[header] = '50 Hz'; break;
            case 'FALLA': templateData[header] = 'No arranca'; break;
            case 'OBSERVACION': templateData[header] = 'Revisar rodamientos'; break;
            default: templateData[header] = '';
        }
    });

    const ws = XLSX.utils.json_to_sheet([templateData], { header: allPossibleHeaders });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Plantilla Importacion");
    XLSX.writeFile(wb, "plantilla_importacion_ots.xlsx");
  };

  return (
    <div className="space-y-4">
        <Alert>
            <FileText className="h-4 w-4" />
            <AlertTitle>Formato del Archivo</AlertTitle>
            <AlertDescription className="flex flex-col sm:flex-row justify-between sm:items-center">
                <span>El Excel debe tener las columnas requeridas. Las demás serán ignoradas.</span>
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
                    <TableHead>OT</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Equipo</TableHead>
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

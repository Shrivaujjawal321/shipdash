"use client";

import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Upload,
  FileSpreadsheet,
  FileJson,
  CheckCircle2,
  XCircle,
  Loader2,
  Download,
  AlertCircle,
  X,
} from "lucide-react";
import { toast } from "sonner";

interface BulkUploadResult {
  total: number;
  success: number;
  failed: number;
  results: {
    index: number;
    success: boolean;
    orderId?: string;
    awbNumber?: string;
    externalOrderId: string;
    error?: string;
  }[];
  message: string;
}

export function BulkUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [results, setResults] = useState<BulkUploadResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/shipments/bulk-create", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Upload failed");
      }

      return res.json();
    },
    onSuccess: (data: BulkUploadResult) => {
      setResults(data);
      toast.success(data.message);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["pending-orders"] });
    },
    onError: (error: Error) => {
      toast.error(error.message || "Bulk upload failed");
    },
  });

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);

    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      validateAndSetFile(droppedFile);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      validateAndSetFile(selectedFile);
    }
  };

  const validateAndSetFile = (f: File) => {
    const validTypes = [".csv", ".json"];
    const ext = f.name.toLowerCase().substring(f.name.lastIndexOf("."));

    if (!validTypes.includes(ext)) {
      toast.error("Please upload a CSV or JSON file");
      return;
    }

    if (f.size > 5 * 1024 * 1024) {
      toast.error("File size must be under 5MB");
      return;
    }

    setFile(f);
    setResults(null);
  };

  const handleUpload = () => {
    if (!file) return;
    uploadMutation.mutate(file);
  };

  const handleReset = () => {
    setFile(null);
    setResults(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleExport = () => {
    window.open("/api/shipments/export?format=csv", "_blank");
  };

  const downloadSampleCSV = () => {
    const csvContent = `externalOrderId,customerName,customerPhone,customerEmail,address,city,state,pincode,weight,orderValue,codAmount,courier
ORD-001,Rajesh Kumar,+919876543210,rajesh@email.com,"123 MG Road",Mumbai,Maharashtra,400001,1.5,2500,0,
ORD-002,Priya Sharma,+919876543211,priya@email.com,"456 Station Road",Delhi,Delhi,110001,2.0,3500,3500,delhivery
ORD-003,Amit Patel,+919876543212,amit@email.com,"789 Gandhi Nagar",Bangalore,Karnataka,560001,0.8,1200,0,bluedart`;

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "shipdash-bulk-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      {!results && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Upload className="w-5 h-5 text-orange-500" />
                Bulk Upload Orders
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={downloadSampleCSV} className="gap-1.5">
                  <Download className="w-3.5 h-3.5" />
                  Sample CSV
                </Button>
                <Button variant="outline" size="sm" onClick={handleExport} className="gap-1.5">
                  <Download className="w-3.5 h-3.5" />
                  Export All
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {/* Drop zone */}
            <div
              className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                dragOver
                  ? "border-orange-400 bg-orange-50"
                  : file
                  ? "border-green-300 bg-green-50"
                  : "border-gray-300 hover:border-gray-400"
              }`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.json"
                onChange={handleFileSelect}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />

              {file ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-center gap-3">
                    {file.name.endsWith(".csv") ? (
                      <FileSpreadsheet className="w-10 h-10 text-green-500" />
                    ) : (
                      <FileJson className="w-10 h-10 text-blue-500" />
                    )}
                    <div className="text-left">
                      <p className="font-medium">{file.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {(file.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleReset(); }}
                      className="p-1 hover:bg-gray-200 rounded-full ml-2"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-center gap-4">
                    <FileSpreadsheet className="w-8 h-8 text-gray-400" />
                    <FileJson className="w-8 h-8 text-gray-400" />
                  </div>
                  <div>
                    <p className="font-medium">Drag and drop your file here</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      or click to browse. Supports CSV and JSON files (max 5MB, 100 orders)
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Format info */}
            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
              <p className="text-sm font-medium mb-2 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-orange-500" />
                Required CSV columns:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {["customerName", "address", "city", "state", "pincode", "weight", "orderValue"].map(
                  (col) => (
                    <Badge key={col} variant="secondary" className="text-xs font-mono">
                      {col}
                    </Badge>
                  )
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Optional: externalOrderId, customerPhone, customerEmail, codAmount, courier
              </p>
            </div>

            {/* Upload button */}
            {file && (
              <div className="mt-4 flex items-center gap-3">
                <Button
                  className="flex-1 gap-2 h-11"
                  onClick={handleUpload}
                  disabled={uploadMutation.isPending}
                >
                  {uploadMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      Upload & Create Orders
                    </>
                  )}
                </Button>
                <Button variant="outline" onClick={handleReset}>
                  Cancel
                </Button>
              </div>
            )}

            {uploadMutation.isPending && (
              <div className="mt-4 space-y-2">
                <Progress value={65} />
                <p className="text-sm text-center text-muted-foreground">Processing orders...</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {results && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
                Upload Complete
              </CardTitle>
              <div className="flex items-center gap-2">
                <Badge className="bg-green-100 text-green-800 border-0">
                  {results.success} created
                </Badge>
                {results.failed > 0 && (
                  <Badge className="bg-red-100 text-red-800 border-0">
                    {results.failed} failed
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">{results.message}</p>

            {/* Summary */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold">{results.total}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <p className="text-2xl font-bold text-green-600">{results.success}</p>
                <p className="text-xs text-muted-foreground">Success</p>
              </div>
              <div className="text-center p-3 bg-red-50 rounded-lg">
                <p className="text-2xl font-bold text-red-600">{results.failed}</p>
                <p className="text-xs text-muted-foreground">Failed</p>
              </div>
            </div>

            {/* Detail list */}
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {results.results.map((result, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between p-3 rounded-lg text-sm ${
                    result.success
                      ? "bg-green-50 border border-green-200"
                      : "bg-red-50 border border-red-200"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {result.success ? (
                      <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                    )}
                    <span className="font-medium">{result.externalOrderId}</span>
                  </div>
                  {result.success ? (
                    <span className="text-xs text-muted-foreground">
                      {result.awbNumber ? `AWB: ${result.awbNumber}` : "Order created"}
                    </span>
                  ) : (
                    <span className="text-xs text-red-600">{result.error}</span>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center gap-3">
              <Button variant="outline" onClick={handleReset} className="flex-1">
                Upload More
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

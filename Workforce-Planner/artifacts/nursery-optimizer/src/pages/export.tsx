import { useExportSchedule, getExportScheduleQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Copy, Check, Loader2 } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function Export() {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  
  const { data, isLoading, isError } = useExportSchedule({
    query: { queryKey: getExportScheduleQueryKey() }
  });

  const handleCopy = async () => {
    if (!data?.text) return;
    
    try {
      await navigator.clipboard.writeText(data.text);
      setCopied(true);
      toast({ title: "Copiato", description: "Testo copiato negli appunti." });
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast({ title: "Errore", description: "Impossibile copiare negli appunti.", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Esporta</h1>
        <p className="text-muted-foreground mt-1">Condividi la pianificazione settimanale.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Riepilogo WhatsApp</CardTitle>
          <CardDescription>
            {data?.weekLabel || "Testo formattato pronto per essere inviato via WhatsApp."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : isError ? (
            <div className="p-4 text-sm text-destructive bg-destructive/10 rounded-md border border-destructive/20">
              Impossibile caricare il riepilogo. Assicurati di aver generato e salvato i turni.
            </div>
          ) : (
            <div className="relative">
              <textarea
                readOnly
                className="w-full min-h-[400px] p-4 font-mono text-sm bg-muted/30 border rounded-md resize-y focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={data?.text || "Nessun dato disponibile."}
              />
            </div>
          )}
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button 
            onClick={handleCopy} 
            disabled={!data?.text || isLoading || isError}
            className="w-full sm:w-auto"
          >
            {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
            {copied ? "Copiato!" : "Copia per WhatsApp"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

import { useListWorkers, useCreateWorker, useUpdateWorker, useDeleteWorker, getListWorkersQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Pencil, Search, Loader2 } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

export default function Workers() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: workers = [], isLoading } = useListWorkers({ query: { queryKey: getListWorkersQueryKey() } });
  
  const createMutation = useCreateWorker({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListWorkersQueryKey() });
        setIsAddOpen(false);
        resetForm();
        toast({ title: "Lavoratore aggiunto con successo." });
      },
      onError: () => toast({ title: "Errore", description: "Impossibile aggiungere il lavoratore.", variant: "destructive" })
    }
  });

  const deleteMutation = useDeleteWorker({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListWorkersQueryKey() });
        toast({ title: "Lavoratore rimosso." });
      }
    }
  });

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", maxHoursPerWeek: 40, color: "#10b981" });
  const [search, setSearch] = useState("");

  const resetForm = () => setFormData({ name: "", maxHoursPerWeek: 40, color: "#10b981" });

  const filteredWorkers = workers.filter(w => w.name.toLowerCase().includes(search.toLowerCase()));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ data: formData });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Lavoratori</h1>
          <p className="text-muted-foreground mt-1">Gestisci la forza lavoro del vivaio.</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} className="w-full sm:w-auto shrink-0">
          <Plus className="h-4 w-4 mr-2" />
          Nuovo Lavoratore
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Cerca lavoratore..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 max-w-sm"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {filteredWorkers.map((worker) => (
            <Card key={worker.id} className="overflow-hidden group hover:border-primary/50 transition-colors">
              <div className="h-2 w-full" style={{ backgroundColor: worker.color }} />
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{worker.name}</CardTitle>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => {
                      if(confirm("Sei sicuro di voler eliminare questo lavoratore?")) {
                        deleteMutation.mutate({ id: worker.id });
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <CardDescription>Ore settimanali: {worker.maxHoursPerWeek}h</CardDescription>
              </CardHeader>
            </Card>
          ))}
          {filteredWorkers.length === 0 && !isLoading && (
            <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed rounded-lg">
              Nessun lavoratore trovato.
            </div>
          )}
        </div>
      )}

      <Dialog open={isAddOpen} onOpenChange={(open) => {
        setIsAddOpen(open);
        if (!open) resetForm();
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuovo Lavoratore</DialogTitle>
            <DialogDescription>
              Inserisci i dettagli del nuovo lavoratore.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome completo</Label>
                <Input 
                  id="name" 
                  required
                  value={formData.name} 
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="es. Mario Rossi"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hours">Ore massime settimanali</Label>
                <Input 
                  id="hours" 
                  type="number" 
                  min="1"
                  required
                  value={formData.maxHoursPerWeek} 
                  onChange={(e) => setFormData({ ...formData, maxHoursPerWeek: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="color">Colore identificativo</Label>
                <div className="flex gap-2">
                  <Input 
                    id="color" 
                    type="color" 
                    value={formData.color} 
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="w-16 p-1 h-10"
                  />
                  <Input 
                    value={formData.color} 
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="flex-1"
                    pattern="^#[0-9A-Fa-f]{6}$"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Annulla</Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                Salva
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

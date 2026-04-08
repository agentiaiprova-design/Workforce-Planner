import { useListTasks, useCreateTask, useDeleteTask, getListTasksQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Search, Loader2, Clock } from "lucide-react";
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

export default function Tasks() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: tasks = [], isLoading } = useListTasks({ query: { queryKey: getListTasksQueryKey() } });
  
  const createMutation = useCreateTask({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
        setIsAddOpen(false);
        resetForm();
        toast({ title: "Mansione aggiunta." });
      },
      onError: () => toast({ title: "Errore", variant: "destructive" })
    }
  });

  const deleteMutation = useDeleteTask({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
        toast({ title: "Mansione eliminata." });
      }
    }
  });

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", hoursPerShift: 8, color: "#3b82f6" });
  const [search, setSearch] = useState("");

  const resetForm = () => setFormData({ name: "", hoursPerShift: 8, color: "#3b82f6" });

  const filteredTasks = tasks.filter(t => t.name.toLowerCase().includes(search.toLowerCase()));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ data: formData });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mansioni</h1>
          <p className="text-muted-foreground mt-1">Configura le tipologie di lavoro.</p>
        </div>
        <Button onClick={() => setIsAddOpen(true)} className="w-full sm:w-auto shrink-0">
          <Plus className="h-4 w-4 mr-2" />
          Nuova Mansione
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input 
          placeholder="Cerca mansione..." 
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
          {filteredTasks.map((task) => (
            <Card key={task.id} className="overflow-hidden group hover:border-primary/50 transition-colors">
              <div className="h-2 w-full" style={{ backgroundColor: task.color }} />
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg">{task.name}</CardTitle>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => {
                      if(confirm("Sei sicuro di voler eliminare questa mansione?")) {
                        deleteMutation.mutate({ id: task.id });
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex items-center text-sm text-muted-foreground mt-2">
                  <Clock className="h-4 w-4 mr-1" />
                  <span>{task.hoursPerShift} ore/turno</span>
                </div>
              </CardHeader>
            </Card>
          ))}
          {filteredTasks.length === 0 && !isLoading && (
            <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed rounded-lg">
              Nessuna mansione trovata.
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
            <DialogTitle>Nuova Mansione</DialogTitle>
            <DialogDescription>
              Aggiungi una tipologia di lavoro al vivaio.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate}>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome Mansione</Label>
                <Input 
                  id="name" 
                  required
                  value={formData.name} 
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="es. Irrigazione, Potatura..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hours">Ore per turno</Label>
                <Input 
                  id="hours" 
                  type="number" 
                  step="0.5"
                  min="0.5"
                  required
                  value={formData.hoursPerShift} 
                  onChange={(e) => setFormData({ ...formData, hoursPerShift: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="color">Colore etichetta</Label>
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

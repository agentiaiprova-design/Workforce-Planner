import { useListTasks, useListRequirements, useUpsertRequirement, getListTasksQueryKey, getListRequirementsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Save } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect, useRef } from "react";
import { DAYS_OF_WEEK } from "@/lib/constants";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function Requirements() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: tasks = [], isLoading: tasksLoading } = useListTasks({ query: { queryKey: getListTasksQueryKey() } });
  const { data: requirements = [], isLoading: reqsLoading } = useListRequirements({ query: { queryKey: getListRequirementsQueryKey() } });
  
  const upsertMutation = useUpsertRequirement({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRequirementsQueryKey() });
      }
    }
  });

  const [localValues, setLocalValues] = useState<Record<string, number>>({});
  const initialValuesRef = useRef<Record<string, number>>({});

  useEffect(() => {
    if (requirements.length > 0) {
      const vals: Record<string, number> = {};
      requirements.forEach(r => {
        vals[`${r.taskId}-${r.dayOfWeek}`] = r.workersNeeded;
      });
      setLocalValues(vals);
      initialValuesRef.current = { ...vals };
    }
  }, [requirements]);

  const handleChange = (taskId: number, dayOfWeek: number, value: string) => {
    const numValue = parseInt(value, 10) || 0;
    const key = `${taskId}-${dayOfWeek}`;
    
    setLocalValues(prev => ({
      ...prev,
      [key]: Math.max(0, numValue)
    }));
  };

  const handleSave = () => {
    let hasChanges = false;
    
    tasks.forEach(task => {
      DAYS_OF_WEEK.forEach(day => {
        const key = `${task.id}-${day.value}`;
        const currentVal = localValues[key] || 0;
        const initialVal = initialValuesRef.current[key] || 0;
        
        if (currentVal !== initialVal) {
          hasChanges = true;
          upsertMutation.mutate({
            data: {
              taskId: task.id,
              dayOfWeek: day.value,
              workersNeeded: currentVal
            }
          });
        }
      });
    });

    if (hasChanges) {
      toast({ title: "Modifiche salvate", description: "Il fabbisogno settimanale è stato aggiornato." });
      initialValuesRef.current = { ...localValues };
    } else {
      toast({ title: "Nessuna modifica", description: "Non ci sono cambiamenti da salvare." });
    }
  };

  const isLoading = tasksLoading || reqsLoading;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Fabbisogno Settimanale</h1>
          <p className="text-muted-foreground mt-1">Imposta il numero di lavoratori necessari per ogni mansione e giorno.</p>
        </div>
        <Button onClick={handleSave} disabled={upsertMutation.isPending || isLoading} className="w-full sm:w-auto shrink-0">
          {(upsertMutation.isPending) ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Salva Modifiche
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : tasks.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground border-2 border-dashed rounded-lg bg-card">
          Non hai ancora configurato nessuna mansione. Aggiungi almeno una mansione per definire il fabbisogno.
        </div>
      ) : (
        <div className="rounded-md border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[200px] font-semibold bg-muted/50">Mansione</TableHead>
                  {DAYS_OF_WEEK.map((day) => (
                    <TableHead key={day.value} className="text-center font-semibold bg-muted/50 min-w-[100px]">
                      {day.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {tasks.map((task) => (
                  <TableRow key={task.id}>
                    <TableCell className="font-medium border-r">
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full" style={{ backgroundColor: task.color }} />
                        {task.name}
                      </div>
                    </TableCell>
                    {DAYS_OF_WEEK.map((day) => {
                      const key = `${task.id}-${day.value}`;
                      const val = localValues[key] !== undefined ? localValues[key] : "";
                      return (
                        <TableCell key={day.value} className="p-2 border-r last:border-r-0">
                          <Input
                            type="number"
                            min="0"
                            className="w-full text-center h-9 font-mono"
                            value={val}
                            onChange={(e) => handleChange(task.id, day.value, e.target.value)}
                            onBlur={() => {
                              if (localValues[key] === undefined || localValues[key].toString() === "") {
                                handleChange(task.id, day.value, "0");
                              }
                            }}
                          />
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}

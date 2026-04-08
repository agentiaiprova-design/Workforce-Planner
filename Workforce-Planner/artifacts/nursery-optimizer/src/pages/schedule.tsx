import { 
  useGetSchedule, 
  useListWorkers, 
  useListTasks, 
  useListRequirements,
  useGenerateSchedule,
  useSaveSchedule,
  getGetScheduleQueryKey,
  getListRequirementsQueryKey
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Wand2, Save, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect, useMemo } from "react";
import { DAYS_OF_WEEK } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import type { ScheduleEntry, ScheduleResult } from "@workspace/api-client-react/src/generated/api.schemas";

export default function Schedule() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: schedule, isLoading: schedLoading } = useGetSchedule({ query: { queryKey: getGetScheduleQueryKey() } });
  const { data: workers = [], isLoading: workersLoading } = useListWorkers({});
  const { data: tasks = [], isLoading: tasksLoading } = useListTasks({});
  const { data: requirements = [], isLoading: reqsLoading } = useListRequirements({ query: { queryKey: getListRequirementsQueryKey() } });
  
  const generateMutation = useGenerateSchedule({
    mutation: {
      onSuccess: (data) => {
        setLocalSchedule(data);
        toast({ title: "Turni generati con successo" });
      },
      onError: () => toast({ title: "Errore durante la generazione", variant: "destructive" })
    }
  });

  const saveMutation = useSaveSchedule({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetScheduleQueryKey() });
        toast({ title: "Modifiche salvate", description: "La pianificazione è stata aggiornata." });
      },
      onError: () => toast({ title: "Errore durante il salvataggio", variant: "destructive" })
    }
  });

  const [localSchedule, setLocalSchedule] = useState<ScheduleResult | null>(null);

  useEffect(() => {
    if (schedule && !localSchedule) {
      setLocalSchedule(schedule);
    }
  }, [schedule, localSchedule]);

  const isLoading = schedLoading || workersLoading || tasksLoading || reqsLoading;

  const handleGenerate = () => {
    generateMutation.mutate();
  };

  const handleSave = () => {
    if (localSchedule) {
      saveMutation.mutate({ data: { entries: localSchedule.entries } });
    }
  };

  const handleAssignmentChange = (taskId: number, dayOfWeek: number, index: number, workerIdStr: string) => {
    if (!localSchedule) return;
    
    const workerId = workerIdStr === "unassigned" ? 0 : parseInt(workerIdStr, 10);
    const worker = workers.find(w => w.id === workerId);
    const task = tasks.find(t => t.id === taskId);
    
    if (!task) return;

    const newEntries = [...localSchedule.entries];
    
    const existingEntriesForTaskAndDay = newEntries.filter(e => e.taskId === taskId && e.dayOfWeek === dayOfWeek);
    
    const targetEntry = existingEntriesForTaskAndDay[index];
    
    if (targetEntry) {
      const entryIndex = newEntries.indexOf(targetEntry);
      newEntries[entryIndex] = {
        ...targetEntry,
        workerId: workerId,
        workerName: worker ? worker.name : "Non Assegnato"
      };
    } else {
      newEntries.push({
        workerId: workerId,
        workerName: worker ? worker.name : "Non Assegnato",
        taskId: taskId,
        taskName: task.name,
        dayOfWeek: dayOfWeek
      });
    }

    setLocalSchedule({
      ...localSchedule,
      entries: newEntries
    });
  };

  const getEntriesForCell = (taskId: number, dayOfWeek: number, needed: number) => {
    if (!localSchedule) return Array(needed).fill(null);
    
    const entries = localSchedule.entries.filter(e => e.taskId === taskId && e.dayOfWeek === dayOfWeek);
    const result = [...entries];
    
    while (result.length < needed) {
      result.push(null);
    }
    
    return result;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12 min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const hasRequirements = requirements.length > 0;
  const activeTasks = tasks.filter(t => requirements.some(r => r.taskId === t.id && r.workersNeeded > 0));

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pianificazione Turni</h1>
          <p className="text-muted-foreground mt-1">Genera, visualizza e modifica la pianificazione settimanale.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleGenerate} disabled={generateMutation.isPending || !hasRequirements} variant="secondary" className="shrink-0">
            {generateMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Wand2 className="h-4 w-4 mr-2" />}
            Genera Turni
          </Button>
          <Button onClick={handleSave} disabled={saveMutation.isPending || !localSchedule} className="shrink-0">
            {saveMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Salva Modifiche
          </Button>
        </div>
      </div>

      {!hasRequirements ? (
        <Card className="border-dashed bg-muted/30">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <AlertTriangle className="h-10 w-10 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">Nessun fabbisogno definito</h3>
            <p className="text-muted-foreground mt-2 max-w-md">
              Prima di generare i turni, devi impostare il fabbisogno settimanale per le mansioni.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {localSchedule?.warnings && localSchedule.warnings.length > 0 && (
            <Alert variant="destructive" className="bg-destructive/10 text-destructive border-destructive/20">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Attenzione: Problemi nella pianificazione</AlertTitle>
              <AlertDescription>
                <ul className="list-disc pl-5 mt-2 space-y-1">
                  {localSchedule.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {localSchedule && localSchedule.warnings?.length === 0 && (
             <Alert className="bg-primary/10 text-primary border-primary/20">
             <CheckCircle2 className="h-4 w-4 text-primary" />
             <AlertTitle>Pianificazione ottimale</AlertTitle>
             <AlertDescription>
               Tutti i requisiti sono stati soddisfatti senza superare i limiti orari.
             </AlertDescription>
           </Alert>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 items-start">
            <div className="xl:col-span-3 space-y-4">
              <Card>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs uppercase bg-muted/50 sticky top-0 z-10">
                      <tr>
                        <th className="px-4 py-3 font-semibold min-w-[150px] border-b border-r">Mansione</th>
                        {DAYS_OF_WEEK.map(day => (
                          <th key={day.value} className="px-4 py-3 font-semibold text-center min-w-[180px] border-b border-r last:border-r-0">
                            {day.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {activeTasks.map((task) => (
                        <tr key={task.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3 border-r font-medium align-top bg-card sticky left-0 shadow-[1px_0_0_0_hsl(var(--border))]">
                            <div className="flex items-center gap-2 mb-1">
                              <div className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: task.color }} />
                              <span className="truncate">{task.name}</span>
                            </div>
                            <span className="text-xs text-muted-foreground font-normal">{task.hoursPerShift}h / turno</span>
                          </td>
                          
                          {DAYS_OF_WEEK.map(day => {
                            const req = requirements.find(r => r.taskId === task.id && r.dayOfWeek === day.value);
                            const needed = req ? req.workersNeeded : 0;
                            
                            if (needed === 0) {
                              return <td key={day.value} className="px-4 py-3 border-r last:border-r-0 bg-muted/10 align-middle text-center text-muted-foreground/50">-</td>;
                            }
                            
                            const cellEntries = getEntriesForCell(task.id, day.value, needed);
                            
                            return (
                              <td key={day.value} className="px-2 py-3 border-r last:border-r-0 align-top">
                                <div className="space-y-2">
                                  {cellEntries.map((entry, idx) => (
                                    <Select 
                                      key={`${task.id}-${day.value}-${idx}`}
                                      value={entry?.workerId ? entry.workerId.toString() : "unassigned"}
                                      onValueChange={(val) => handleAssignmentChange(task.id, day.value, idx, val)}
                                    >
                                      <SelectTrigger className={`h-8 text-xs ${!entry?.workerId ? 'border-destructive/50 bg-destructive/5' : ''}`}>
                                        <SelectValue placeholder="Seleziona..." />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="unassigned" className="text-destructive font-medium">Non Assegnato</SelectItem>
                                        {workers.map(w => (
                                          <SelectItem key={w.id} value={w.id.toString()}>
                                            <div className="flex items-center gap-2">
                                              <div className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: w.color }} />
                                              {w.name}
                                            </div>
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  ))}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>

            <div className="xl:col-span-1 space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Ore Lavoratori</CardTitle>
                  <CardDescription>Riepilogo utilizzo forza lavoro</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {localSchedule?.workerHours ? (
                    localSchedule.workerHours.map(wh => {
                      const worker = workers.find(w => w.id === wh.workerId);
                      const isOver = wh.percentage > 100;
                      return (
                        <div key={wh.workerId} className="space-y-1.5">
                          <div className="flex justify-between text-sm">
                            <span className="font-medium flex items-center gap-2">
                              {worker && <div className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: worker.color }} />}
                              {wh.workerName}
                            </span>
                            <span className={`font-mono ${isOver ? 'text-destructive font-bold' : 'text-muted-foreground'}`}>
                              {wh.assignedHours} / {wh.maxHours}h
                            </span>
                          </div>
                          <Progress 
                            value={Math.min(wh.percentage, 100)} 
                            className={`h-2 ${isOver ? '[&>div]:bg-destructive' : '[&>div]:bg-primary'}`} 
                          />
                        </div>
                      )
                    })
                  ) : (
                    <div className="text-sm text-muted-foreground text-center py-4 border border-dashed rounded">
                      Genera i turni per vedere il riepilogo
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

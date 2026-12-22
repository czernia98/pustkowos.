$ErrorActionPreference="Stop"
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$engine=[Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]::new()
$streamType=[Windows.Media.SpeechSynthesis.SpeechSynthesisStream,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]
$readerType=[Windows.Storage.Streams.DataReader,Windows.Storage.Streams,ContentType=WindowsRuntime]
function Wait-SpeechResult($op,$type) {
 $method=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq "AsTask" -and $_.IsGenericMethod -and $_.GetParameters().Length -eq 1 -and $_.GetGenericArguments().Length -eq 1 } | Select-Object -First 1
 $task=$method.MakeGenericMethod($type).Invoke($null,@($op))
 $task.GetAwaiter().GetResult()
}
$sentences=@(
"Idziesz dziś na boisko?",
"Pewnie! Tylko skoczę jeszcze do Żabki.",
"To widzimy się za kwadrans.",
"Pamiętasz, jak tu kiedyś było?",
"No jasne. Całe lato na rowerach!",
"I do domu dopiero po ciemku.",
"Tak, słyszę cię. Jestem koło placu zabaw.",
"Dobra, poczekam tu na ciebie.",
"Podejdź pod Jubilatkę, dobrze?",
"Tak, już odebrałam paczkę.",
"Jeszcze tylko dokręcę koło.",
"Gdzie ja położyłam ten klucz?",
"Ej! Patrz, jak jedziesz!",
"O rany! Zwolnij trochę!",
"Halo! To nie tor wyścigowy!",
"Uważaj, człowieku!",
"No pięknie! Kto ci dał ten rower?!",
"Dzień dobry! Czy ma pan aplikację do zeskanowania?",
"Tak, już pokazuję kod.",
"Może jeszcze Prince Polo? Dzisiaj jest w promocji!",
"Poproszę jeden batonik.",
"Dziękuję za zakupy. Miłego dnia!",
"Dzień dobry, poproszę wodę.",
"Dzień dobry! Co podać?",
"Dziękuję, do widzenia.",
"Pięć złotych za piwo. Dziękuję!",
"Nie, dziękuję.",
"Prince Polo za dwa złote. Proszę bardzo!",
"Siema, chcesz polatać dronem?",
"Elo byku chcesz drona?",
"Siema wariacie obczaj moją zabawkę, chcesz polatać?",
"No i co fajne nie? Chcesz jeszcze ?",
"Dobrze Ci poszło, jak coś to wbijaj po więcej.",
"Uszanowanie, czego pan u mnie szuka?"
)
$clips=@()
for($i=0;$i -lt $sentences.Count;$i++){
 $name=if($i -ge 28 -or $i%2 -eq 0){"Microsoft Adam"}else{"Microsoft Paulina"}
 $engine.Voice=[Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object DisplayName -eq $name
 $stream=Wait-SpeechResult ($engine.SynthesizeTextToStreamAsync($sentences[$i])) $streamType
 $reader=$readerType::new($stream.GetInputStreamAt(0))
 $n=Wait-SpeechResult ($reader.LoadAsync($stream.Size)) ([uint32])
 $bytes=New-Object byte[] $n
 $reader.ReadBytes($bytes)
 $clips+=[Convert]::ToBase64String($bytes)
 $reader.Dispose();$stream.Dispose()
}
$engine.Dispose()
[IO.File]::WriteAllText((Join-Path $pwd "data/voices.js"),"const voiceClips="+($clips|ConvertTo-Json -Compress)+";")

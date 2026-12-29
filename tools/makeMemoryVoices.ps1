# Run from repository root with Windows PowerShell.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$engine=[Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]::new()
$streamType=[Windows.Media.SpeechSynthesis.SpeechSynthesisStream,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]
$readerType=[Windows.Storage.Streams.DataReader,Windows.Storage.Streams,ContentType=WindowsRuntime]
function Wait-MemorySpeech($op,$type) {
 $method=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq "AsTask" -and $_.IsGenericMethod -and $_.GetParameters().Length -eq 1 -and $_.GetGenericArguments().Length -eq 1 } | Select-Object -First 1
 $method.MakeGenericMethod($type).Invoke($null,@($op)).GetAwaiter().GetResult()
}
$lines=Get-Content -Raw -Encoding UTF8 tools/memoryLines.json | ConvertFrom-Json
$audio=@{}
foreach($name in 'Microsoft Paulina','Microsoft Adam'){
 $engine.Voice=[Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object DisplayName -eq $name
 foreach($line in $lines.psobject.Properties){
  $stream=Wait-MemorySpeech ($engine.SynthesizeTextToStreamAsync($line.Value)) $streamType
  $reader=$readerType::new($stream.GetInputStreamAt(0))
  $n=Wait-MemorySpeech ($reader.LoadAsync($stream.Size)) ([uint32])
  $bytes=New-Object byte[] $n
  $reader.ReadBytes($bytes)
  $audio[$line.Name]+= @([Convert]::ToBase64String($bytes))
  $reader.Dispose()
  $stream.Dispose()
 }
}
$engine.Dispose()
$output=@{lines=$lines;audio=$audio} | ConvertTo-Json -Depth 4 -Compress
[IO.File]::WriteAllText((Join-Path $pwd "data/memoryVoices.js"),"const memoryVoices=$output;")

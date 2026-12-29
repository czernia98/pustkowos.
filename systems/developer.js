// Test actions are invoked by the dialog only. Gameplay has no shortcut dispatcher for them.
const developerPanel=document.getElementById('developerPanel');
(()=>{
 const el=id=>document.getElementById(id);
 const close=()=>developerPanel.close();
 const showError=message=>{el('devInfo').textContent=message;return false};
 function move(run){
   return ()=>{
     if(!health||meal)return showError('Poczekaj na koniec animacji postaci.');
     if(run()!==false)close()
   }
 }
 function visit(point,angle,tilt){
   return move(()=>{
     reset();[x,z]=point;yaw=angle;pitch=tilt;hero.heading=yaw
   })
 }
 const landmark=(a,b,u,v,tilt=-.05)=>visit(localMap(a,b),Math.atan2(u-a,b-v),tilt);
 function shop(market){
   const [cx,cz,,,angle]=buildings.find(b=>b[8]===(market?'market':'zabka'));
   const dir=angle*rad-Math.PI;
   return visit(market?[cx-64*Math.sin(dir),cz+64*Math.cos(dir)]:shopWorld(0,-7),dir,market?.07:.04)
 }
 const flight=move(()=>{
   if(bike.mounted||drone.view)return showError('Najpierw zsiądź z roweru lub zakończ lot dronem.');
   if(!fly&&shopFloor(x,z)!==0)return showError('Wyjdź na zewnątrz, aby rozpocząć lot.');
   if(fly&&!valid(x,z,1.72))return showError('Nie można tu wylądować. Przeleć nad wolny teren.');
   fly=!fly;y=1.72;hero.air=0;hero.v=0
 });
 const event=kind=>()=>{
   if(!districtLife.request(kind))return showError('Brak wolnego pojazdu lub odpowiedniego miejsca. Spróbuj za chwilę.');
   close()
 };
 const folders={
   'Teleporty':{
     'Osiedle':{'Punkt startowy':move(()=>reset()),'Blok 49':visit([685,166],-.82,.17),'Kościół':landmark(-318,198,-295,229,.38),'Szkoła':landmark(-233,164,-235,113)},
     'Bloki przy stadionie':{'B400 · od stadionu':visit(...galleryBlocks.view('B400')),'B410 · front':visit(...galleryBlocks.view('B410'))},
     'Sklepy i usługi':{'Żabka':shop(false),'Jubilatka':shop(true),'Rybak':visit(localMap(...fishingWorld(FISH_DOOR,-2.2)),FISH_ANGLE*rad,.04),'Bank':landmark(49,251,57,265),'Przychodnia':landmark(2,284,-3,309)},
     'Sport i rekreacja':{'Stadion':landmark(-139,480,-128,494),'Orlik':visit(orlikPoint(-18.45,-11),-3.613,-.11),'NEMO':landmark(-13,363,-19,397,.09),'Basen':visit(localMap(-22,484),.08,-.14)}
   },
   'Świat':{
     'Pamięć osiedla':{
       'Wskazany mieszkaniec':()=>showError(estateMemory.inspect()),
       'Droga plotek':()=>showError(estateMemory.trace()),
       'Spotkanie Krysi i Jadzi':move(()=>neighbours.preview()||showError('Stań pieszo na wolnej przestrzeni i zakończ dostawę.'))
     },
     'Postacie':{'Pokaż Matkę':move(()=>mother.preview()||showError('Stań pieszo na wolnej przestrzeni.')),
       'Ukryj Matkę':move(mother.hide)},
     'Zwierzęta':{'Kot przy graczu':move(()=>spawnCatNearPlayer()||showError('Brak wolnego miejsca w odległości 2 m.')),
       'Pies przy graczu':move(()=>spawnDog(null)||showError('Brak miejsca za graczem lub osiągnięto limit psów.')),
       'Stado na dachu':move(()=>moveFlock(true)),
       'Stado na placu':move(()=>moveFlock(false))},
     'Kamera i lot':{'Widok całej mapy':move(()=>reset(true)),'Lot':flight},
     'Czas i oświetlenie':{'Następna pora dnia':daylight.jump,'Przywróć 18:20 i 24 min':daylight.reset},
     'Edytor mapy':{'Otwórz edytor':()=>{close();mapEditor.open()}}
   },
   'Zdarzenia':{
     'Pożary':{'Pożar mieszkania':event('flat'),'Pożar samochodu':event('car')},
     'Drogi':{'Awaria auta':event('fault'),'Remont drogi':event('works')},
     'Mieszkańcy i policja':{'Kłótnia sąsiadów':event('row'),'Interwencja policji':event('police')}
   }
 };
 let current;
 function select(button,group,name,actions){
   current?.removeAttribute('aria-current');
   current=button;button.setAttribute('aria-current','page');
   el('devPath').textContent=group;
   el('devHeading').textContent=name;
   const box=el('devActions'),clock=name==='Czas i oświetlenie';
   el('devClock').hidden=!clock;
   const busy=group==='Zdarzenia'&&districtLife.event;
   box.replaceChildren();
   for(const [label,run] of Object.entries(actions)){
     const action=document.createElement('button');
     action.textContent=run===flight?(fly?'Wyląduj':'Włącz lot'):label;
     action.disabled=!!busy;action.onclick=run;
     box.append(action)
   }
   showError(busy?'Trwa zdarzenie. Zaczekaj, aż się zakończy.':
     group==='Teleporty'?'Wybierz miejsce, aby przenieść tam postać.':
     group==='Zdarzenia'?'Kliknij zdarzenie, aby uruchomić je w grze.':
     clock?'Podczas zmiany godziny gra pozostaje wstrzymana.':
     name==='Pamięć osiedla'?'Panel pokaże wskazanego mieszkańca lub najbliższą widoczną osobę w promieniu 20 m. Spotkanie zapisze pomoc Krysi i ponowi przedstawienie Jadzi.':
     name==='Postacie'?'Podgląd modelu w pierwszej osobie. Ukrycie Matki przywraca poprzedni tryb kamery.':
     name==='Edytor mapy'?'Edytuj obiekty i chodniki w świetle dziennym.':
     'W locie poruszaj się klawiszami WASD. E podnosi, Q obniża wysokość.')
 }
 for(const [group,children] of Object.entries(folders)){
   const folder=document.createElement('details'),title=document.createElement('summary');
   title.textContent=group;folder.append(title);folder.open=group==='Teleporty';
   for(const [name,actions] of Object.entries(children)){
     const button=document.createElement('button');button.textContent=name;
     button.onclick=()=>select(button,group,name,actions);
     folder.append(button);current??=button
   }
   el('devFolders').append(folder)
 }
 el('openDeveloper').onclick=()=>{
   if(document.pointerLockElement)document.exitPointerLock();
   sound.pauseRide();optionsPanelEl.close();lowerAim();keys.clear();fight.block=false;
   current.parentElement.open=true;current.click();developerPanel.showModal();
   developerPanel.scrollTop=0;current.focus({preventScroll:true})
 };
 el('devBack').onclick=()=>{close();toggleOptions()};
 el('devClose').onclick=el('devResume').onclick=close;
 developerPanel.onclose=()=>{keys.clear();el('optionsButton').blur()}
})();

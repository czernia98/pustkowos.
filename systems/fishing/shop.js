// B394 shop logic: the seller at the till and buying the tent (the shop geometry lives in world/landmarks/fishing394.js).
const fishSeller={near:false,line:'',until:0};
function atFishingTill(){
 const [u,d]=fishingLocal(x,z);
 return health>0&&!fly&&!bike.mounted&&!drone.view&&Math.abs(u-fishTill.u)<1.17&&d>fishTill.d-2.65&&d<fishTill.d
}
function fishingMessage(line){
 fishSeller.line=line;
 fishSeller.until=townTime+4
}
function greetFishingSeller(){
 fishingMessage('Ekspedient: Uszanowanie, czego pan u mnie szuka?');
 const [x,z]=localMap(...fishingWorld(fishTill.u+.045,fishTill.d+.64));
 sound.shopVoice({x,z,id:0},33)
}
function updateFishingShop(){
 const near=atFishingTill();
 if(near&&!fishSeller.near&&townTime>=fishSeller.until)greetFishingSeller();
 fishSeller.near=near;
 if(fly||bike.mounted||drone.view||!health||!fishingFloor(x,z))return false;
 const info=near?'[1] Namiot '+fishTill.price+' zł   ·   [E] Kup':'Rybak · Kasa na wprost wejścia';
 const count=bag.filter(id=>id==='tent').length;
 showShopHud(near&&townTime<fishSeller.until?fishSeller.line:'',info,'Namiot × '+count);
 return true
}
function buyTent(){
 if(!atFishingTill())return;
 if(checkout.money<fishTill.price)return fishingMessage('Brakuje ci '+(fishTill.price-checkout.money)+' zł.');
 const slot=bag.findIndex((id,i)=>!id&&i!==meal?.slot);
 if(slot<0)return fishingMessage('Zrób najpierw miejsce w plecaku.');
 checkout.money-=fishTill.price;
 bag[slot]='tent';
 refreshBag();
 fishingMessage('Kupiono namiot · −'+fishTill.price+' zł')
}
